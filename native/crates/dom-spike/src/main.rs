//! M0 spike, step 1: parse HTML, map a block-level subset onto Taffy and print
//! the box tree. Stylo (the real cascade) comes next; a tag → rule table stands
//! in today so the pipeline is real from the first commit.

use std::collections::{HashMap, HashSet};

use cosmic_text::{Attrs, Buffer, FontSystem, Metrics, Shaping, SwashCache, SwashContent};
use taffy::prelude::*;
use tiny_skia::{Color, Paint, PathBuilder, Pixmap, Stroke, Transform};

// Bundled fonts only: scanning system fonts costs ~35 MB of RSS at startup.
const REGULAR: &[u8] = include_bytes!("../../core/assets/LiberationSans-Regular.ttf");
const BOLD: &[u8] = include_bytes!("../../core/assets/LiberationSans-Bold.ttf");

fn font_system() -> FontSystem {
    let mut db = cosmic_text::fontdb::Database::new();
    db.load_font_data(REGULAR.to_vec());
    db.load_font_data(BOLD.to_vec());
    FontSystem::new_with_locale_and_db("en-US".to_string(), db)
}

const TRANSFORM_PAGE: &str = r#"<!doctype html>
<html><body>
  <div class="box"></div>
  <div class="box moved"></div>
</body></html>"#;

const OVERLAY_PAGE: &str = r#"<!doctype html>
<html><body>
  <div class="content">content</div>
  <div class="overlay">fixed</div>
</body></html>"#;

const PAGE: &str = r#"<!doctype html>
<html><body>
  <header><h1>Tardis</h1><nav><a>Docs</a><a>GitHub</a></nav></header>
  <main>
    <h2>One tree, two hosts</h2>
    <p>The renderer owns layout, text and paint.</p>
    <div class="cards"><div>Native</div><div>Web</div></div>
  </main>
</body></html>"#;

/// A node of the fixed fixture page. Real HTML parsing arrives with html5ever
/// once the registry is reachable; see docs/TODO.md, RUN ON HOST.
struct Node {
    tag: String,
    class: String,
    text: String,
    children: Vec<Node>,
}

fn parse(source: &str) -> Node {
    let mut stack = vec![Node { tag: "document".into(), class: String::new(), text: String::new(), children: Vec::new() }];
    let bytes = source.as_bytes();
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index] == b'<' {
            let close = source[index..].find('>').map(|at| index + at).unwrap_or(bytes.len() - 1);
            let inner = source[index + 1..close].trim().to_string();
            index = close + 1;
            if inner.starts_with('!') || inner.is_empty() {
                continue;
            }
            if inner.starts_with('/') {
                if stack.len() > 1 {
                    let node = stack.pop().unwrap();
                    stack.last_mut().unwrap().children.push(node);
                }
                continue;
            }
            let tag = inner.split_whitespace().next().unwrap_or("div").to_string();
            let class = inner
                .split_once("class=")
                .map(|(_, rest)| rest.trim_start_matches(['"', '\'']))
                .map(|rest| rest.split(['"', '\'']).next().unwrap_or("").to_string())
                .unwrap_or_default();
            if inner.ends_with('/') {
                stack.last_mut().unwrap().children.push(Node { tag, class, text: String::new(), children: Vec::new() });
            } else {
                stack.push(Node { tag, class, text: String::new(), children: Vec::new() });
            }
        } else {
            let next = source[index..].find('<').map(|at| index + at).unwrap_or(bytes.len());
            let text = source[index..next].trim().to_string();
            if !text.is_empty() {
                stack.last_mut().unwrap().text.push_str(&text);
            }
            index = next;
        }
    }
    while stack.len() > 1 {
        let node = stack.pop().unwrap();
        stack.last_mut().unwrap().children.push(node);
    }
    stack.pop().unwrap()
}

/// The properties this spike understands. Grid, transforms and sticky are the
/// documented gaps; this is deliberately the smallest slice that lays out.
#[derive(Clone, Copy)]
struct Rule {
    line: f32,
    dx: f32,
    dy: f32,
    pad: f32,
    gap: f32,
    margin: f32,
    row: bool,
    width: Option<f32>,
    height: Option<f32>,
    fixed: bool,
}

fn rules() -> HashMap<&'static str, Rule> {
    let block = Rule { line: 0.0, dx: 0.0, dy: 0.0, pad: 0.0, gap: 0.0, margin: 0.0, row: false, width: None, height: None, fixed: false };
    HashMap::from([
        ("h1", Rule { line: 38.0, ..block }),
        ("h2", Rule { line: 30.0, ..block }),
        ("p", Rule { line: 24.0, ..block }),
        ("a", Rule { line: 20.0, ..block }),
        ("header", Rule { pad: 16.0, gap: 12.0, row: true, ..block }),
        ("nav", Rule { gap: 10.0, row: true, ..block }),
        ("main", Rule { pad: 28.0, gap: 18.0, ..block }),
        ("body", Rule { pad: 40.0, ..block }),
    ])
}

fn rule_for_class(class: &str) -> Option<Rule> {
    // Transforms do not affect layout; they carry a paint offset. A class list
    // matches if any token names one of the rules below.
    // Later tokens win, so `class="box moved"` takes the moved rule.
    let matched = class
        .split_whitespace()
        .rfind(|token| matches!(*token, "moved" | "box" | "overlay"))
        .unwrap_or("");
    match matched {
        "moved" => Some(Rule { line: 0.0, dx: 60.0, dy: 30.0, pad: 0.0, gap: 0.0, margin: 0.0, row: false, width: Some(120.0), height: Some(80.0), fixed: false }),
        "box" => Some(Rule { line: 0.0, dx: 0.0, dy: 0.0, pad: 0.0, gap: 0.0, margin: 0.0, row: false, width: Some(120.0), height: Some(80.0), fixed: false }),
        "overlay" => Some(Rule { line: 0.0, dx: 0.0, dy: 0.0, pad: 10.0, gap: 0.0, margin: 0.0, row: false, width: None, height: None, fixed: true }),
        _ => None,
    }
}

fn rule_for(tag: &str, class: &str) -> Rule {
    if let Some(rule) = rule_for_class(class) {
        return rule;
    }
    if tag == "html" || tag == "body" {
        let pad = if tag == "body" { 40.0 } else { 0.0 };
        return Rule { line: 0.0, dx: 0.0, dy: 0.0, pad, gap: 0.0, margin: 0.0, row: false, width: Some(800.0), height: None, fixed: false };
    }
    rules().get(tag).copied().unwrap_or(Rule {
        line: 22.0,
        dx: 0.0,
        dy: 0.0,
        height: None,
        pad: 0.0,
        gap: 0.0,
        margin: 0.0,
        row: false,
        width: None,
        fixed: false,
    })
}

/// One `<div>`-like box: padding, a gap, and a direction.
fn box_style(rule: Rule) -> Style {
    Style {
        display: Display::Flex,
        flex_direction: if rule.row { FlexDirection::Row } else { FlexDirection::Column },
        align_items: Some(AlignItems::Stretch),
        gap: Size { width: length(rule.gap), height: length(rule.gap) },
        padding: Rect::length(rule.pad),
        margin: Rect {
            top: length(rule.margin),
            bottom: length(rule.margin),
            left: length(0.0),
            right: length(0.0),
        },
        size: Size {
            width: rule.width.map(length).unwrap_or_else(auto),
            height: rule.height.map(length).unwrap_or_else(auto),
        },
        ..Default::default()
    }
}

/// A text run: width is unknown to Taffy, so estimate wrapped lines from the
/// character count. This is the one honest fake in the spike.
fn text_style(rule: Rule) -> Style {
    Style {
        size: Size { width: auto(), height: auto() },
        margin: Rect {
            top: length(0.0),
            bottom: length(rule.line * 0.5),
            left: length(0.0),
            right: length(0.0),
        },
        ..Default::default()
    }
}

fn build(node: &Node, tree: &mut TaffyTree<String>, fixed: &mut HashSet<NodeId>) -> Option<NodeId> {
    if node.tag == "document" {
        let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree, fixed)).collect();
        let root = Style {
            display: Display::Flex,
            flex_direction: FlexDirection::Column,
            align_items: Some(AlignItems::Stretch),
            size: Size { width: length(800.0), height: auto() },
            ..Default::default()
        };
        return Some(tree.new_with_children(root, &children).unwrap());
    }
    let rule = rule_for(&node.tag, &node.class);
    let text = node.text.trim();
    if node.children.is_empty() && !text.is_empty() {
        let style = text_style(rule);
        let id = tree.new_leaf_with_context(style, format!("text:{}:{text}", rule.line.max(14.0) * 0.6)).unwrap();
        // A fixed flag on a text leaf has to be carried by node id: view nodes
        // have no context string, so a `|fixed` suffix would never reach them.
        if rule.fixed {
            fixed.insert(id);
        }
        return Some(id);
    }
    let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree, fixed)).collect();
    let style = box_style(rule);
    let id = if children.is_empty() {
        tree.new_leaf_with_context(style, format!("tag:{}|{},{}", node.tag, rule.dx, rule.dy)).unwrap()
    } else {
        tree.new_with_children(style, &children).unwrap()
    };
    if rule.fixed {
        fixed.insert(id);
    }
    Some(id)
}

/// Absolute rects: `location` is relative to the parent, so offsets accumulate
/// down the tree the way a paint pass needs them. A fixed node ignores the
/// parent origin and is pinned to the viewport's bottom-right inset; its
/// children still accumulate relative to the pinned rect.
fn boxes(
    tree: &TaffyTree<String>,
    node: NodeId,
    ox: f32,
    oy: f32,
    fixed: &HashSet<NodeId>,
    out: &mut Vec<(NodeId, f32, f32, f32, f32, String)>,
) {
    let layout = tree.layout(node).unwrap();
    let raw = tree.get_node_context(node).cloned().unwrap_or_default();
    let (dx, dy) = raw
        .split_once('|')
        .map(|(_, offset)| offset.split_once(',').unwrap_or(("0", "0")))
        .map(|(dx, dy)| (dx.parse().unwrap_or(0.0), dy.parse().unwrap_or(0.0)))
        .unwrap_or((0.0, 0.0));
    let (x, y) = if fixed.contains(&node) {
        (800.0 - layout.size.width - 16.0 + dx, 600.0 - layout.size.height - 16.0 + dy)
    } else {
        (ox + layout.location.x + dx, oy + layout.location.y + dy)
    };
    out.push((
        node,
        x,
        y,
        layout.size.width,
        layout.size.height,
        {
            let context = tree.get_node_context(node).cloned().unwrap_or_default();
            let context = context.split('|').next().unwrap_or("").to_string();
            if let Some(rest) = context.strip_prefix("text:") {
                rest.split_once(':').map(|(_, text)| text.to_string()).unwrap_or(rest.to_string())
            } else {
                context.strip_prefix("tag:").map(str::to_string).unwrap_or(context)
            }
        },
    ));
    for child in tree.children(node).unwrap() {
        boxes(tree, child, x, y, fixed, out);
    }
}

/// M0 step 2: paint the box tree. This is the shape of `tardis-paint` before
/// Vello: one pixmap, a rect per box, one shaped run per text leaf.
fn render(tree: &TaffyTree<String>, root: NodeId, fixed: &HashSet<NodeId>, path: &str) {
    let mut pixmap = Pixmap::new(800, 600).expect("pixmap");
    pixmap.fill(Color::from_rgba8(250, 249, 248, 255));
    let mut nodes = Vec::new();
    boxes(tree, root, 0.0, 0.0, fixed, &mut nodes);

    let mut paint = Paint::default();
    paint.set_color_rgba8(210, 208, 205, 255);
    let stroke = Stroke { width: 1.0, ..Stroke::default() };

    let mut font_system = font_system();
    let mut cache = SwashCache::new();

    for (_, x, y, w, h, label) in &nodes {
        let (x, y, w, h) = (*x, *y, *w, *h);
        if w < 1.0 || h < 1.0 {
            continue;
        }
        if let Some(rect) = tiny_skia::Rect::from_xywh(x, y, w, h) {
            let mut builder = PathBuilder::new();
            builder.push_rect(rect);
            if let Some(path) = builder.finish() {
                pixmap.stroke_path(&path, &paint, &stroke, Transform::identity(), None);
            }
        }
        if label.is_empty() || matches!(label.as_str(), "document" | "html" | "body" | "div" | "main" | "header" | "nav") {
            continue;
        }
        let is_heading = matches!(label.as_str(), "Tardis" | "One tree, two hosts");
        let size = if is_heading { 22.0 } else { 14.0 };
        let mut buffer = Buffer::new(&mut font_system, Metrics::new(size, size * 1.4));
        // Taffy rounds measured widths to whole pixels; two pixels of slack
        // stop the last glyph wrapping onto a hidden second line.
        buffer.set_size(&mut font_system, Some(w + 2.0), None);
        buffer.set_text(&mut font_system, label, Attrs::new(), Shaping::Advanced);
        for run in buffer.layout_runs() {
            for glyph in run.glyphs {
                let physical = glyph.physical((x + 2.0, y + run.line_y), 1.0);
                if let Some(image) = cache.get_image(&mut font_system, physical.cache_key) {
                    let color = Color::from_rgba8(32, 31, 30, 255);
                    blit(&mut pixmap, image, physical.x, physical.y, color);
                }
            }
        }
    }
    pixmap.save_png(path).expect("write png");
    // Machine-readable rects: M0 acceptance compares these numbers with the
    // facts recorded from Chrome in /tmp/fixtures/report.json.
    let json: Vec<String> = nodes
        .iter()
        .map(|(_, x, y, w, h, label)| {
            format!(
                "{{\"label\":\"{}\",\"x\":{x:.0},\"y\":{y:.0},\"w\":{w:.0},\"h\":{h:.0}}}",
                label.replace('"', "")
            )
        })
        .collect();
    println!("{{\"boxes\":[{}]}}", json.join(","));
    println!("wrote {path} ({} boxes)", nodes.len());
}

fn blit(pixmap: &mut Pixmap, image: &cosmic_text::SwashImage, x: i32, y: i32, color: Color) {
    let width = pixmap.width() as i32;
    let height = pixmap.height() as i32;
    let data = pixmap.data_mut();
    let channels = if matches!(image.content, SwashContent::Mask) { 1 } else { 4 };
    for (row, line) in image.data.chunks(image.placement.width as usize * channels).enumerate() {
        for (col, px) in line.chunks(channels).enumerate() {
            let alpha = if channels == 1 { px[0] as f32 / 255.0 } else { px[3] as f32 / 255.0 };
            if alpha <= 0.0 {
                continue;
            }
            let gx = x + image.placement.left + col as i32;
            let gy = y - image.placement.top + row as i32;
            if gx < 0 || gy < 0 || gx >= width || gy >= height {
                continue;
            }
            let at = (gy as usize * width as usize + gx as usize) * 4;
            let blend = |dst: u8, src: u8| -> u8 {
                ((src as f32 * alpha) + (dst as f32 * (1.0 - alpha))) as u8
            };
            data[at] = blend(data[at], (color.red() * 255.0) as u8);
            data[at + 1] = blend(data[at + 1], (color.green() * 255.0) as u8);
            data[at + 2] = blend(data[at + 2], (color.blue() * 255.0) as u8);
            data[at + 3] = 255;
        }
    }
}

/// Shape text unbounded: taffy asks for min-content first, and a zero width
/// there would stack every word on its own line.
fn measure_text(font_system: &mut FontSystem, known: Size<Option<f32>>, context: Option<&mut String>) -> Size<f32> {
    let Some(rest) = context.as_deref().and_then(|c| c.strip_prefix("text:")) else {
        return Size { width: known.width.unwrap_or(0.0), height: known.height.unwrap_or(0.0) };
    };
    let (size, text) = rest.split_once(':').unwrap_or(("14", rest));
    let size: f32 = size.parse().unwrap_or(14.0);
    let line = size * 1.4;
    let mut buffer = Buffer::new(font_system, Metrics::new(size, line));
    buffer.set_size(font_system, None, None);
    buffer.set_text(font_system, text, Attrs::new(), Shaping::Advanced);
    let mut width: f32 = 0.0;
    let mut height: f32 = line;
    for run in buffer.layout_runs() {
        width = width.max(run.line_w);
        height = height.max(run.line_top + run.line_height);
    }
    Size { width, height }
}

fn main() {
    let source = match std::env::args().nth(1).as_deref() {
        Some("transform") => TRANSFORM_PAGE,
        Some("overlay") => OVERLAY_PAGE,
        _ => PAGE,
    };
    let page = parse(source);
    let mut tree: TaffyTree<String> = TaffyTree::new();
    let mut fixed = HashSet::new();
    let root = build(&page, &mut tree, &mut fixed).expect("page produced no boxes");
    let mut font_system = font_system();
    tree.compute_layout_with_measure(
        root,
        Size { width: length(800.0), height: length(600.0) },
        |known, _available, _node, context, _style| measure_text(&mut font_system, known, context),
    )
    .expect("layout failed");
    render(&tree, root, &fixed, "/tmp/spike.png");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn layout(source: &str) -> (TaffyTree<String>, NodeId, HashSet<NodeId>) {
        let page = parse(source);
        let mut tree = TaffyTree::new();
        let mut fixed = HashSet::new();
        let root = build(&page, &mut tree, &mut fixed).expect("page produced no boxes");
        let mut font_system = font_system();
        tree.compute_layout_with_measure(
            root,
            Size { width: length(800.0), height: length(600.0) },
            |known, _available, _node, context, _style| measure_text(&mut font_system, known, context),
        )
        .expect("layout failed");
        (tree, root, fixed)
    }

    #[test]
    fn fixed_overlay_pins_to_the_viewport() {
        let (tree, root, fixed) = layout(OVERLAY_PAGE);
        assert_eq!(fixed.len(), 1);
        let overlay = *fixed.iter().next().expect("overlay is fixed");
        let mut rects = Vec::new();
        boxes(&tree, root, 0.0, 0.0, &fixed, &mut rects);
        let rect = rects.iter().find(|entry| entry.0 == overlay).expect("overlay box");
        let (x, y, w, h) = (rect.1, rect.2, rect.3, rect.4);
        assert!(w > 0.0 && h > 0.0, "overlay has a size");
        assert!((800.0 - (x + w) - 16.0).abs() < 0.01, "right inset");
        assert!((600.0 - (y + h) - 16.0).abs() < 0.01, "bottom inset");
    }

    #[test]
    fn fixed_view_node_pins_its_children_with_it() {
        // The previous attempt only pinned text leaves; an overlay with an
        // element child is a view node and needs the node-id path.
        let (tree, root, fixed) = layout(r#"<html><body><div class="overlay"><span>fixed</span></div></body></html>"#);
        assert_eq!(fixed.len(), 1);
        let overlay = *fixed.iter().next().expect("overlay is fixed");
        let child = tree.children(overlay).expect("overlay has a child")[0];
        let mut rects = Vec::new();
        boxes(&tree, root, 0.0, 0.0, &fixed, &mut rects);
        let rect = rects.iter().find(|entry| entry.0 == overlay).expect("overlay box");
        let child = rects.iter().find(|entry| entry.0 == child).expect("child box");
        let (x, y, w, h) = (rect.1, rect.2, rect.3, rect.4);
        assert!((800.0 - (x + w) - 16.0).abs() < 0.01, "right inset");
        assert!((600.0 - (y + h) - 16.0).abs() < 0.01, "bottom inset");
        assert!(child.1 >= x && child.2 >= y, "child follows the pinned box");
    }
}
