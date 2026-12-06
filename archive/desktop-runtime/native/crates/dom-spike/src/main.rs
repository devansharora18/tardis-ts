//! M0 spike, step 1: parse HTML, map a block-level subset onto Taffy and print
//! the box tree. Stylo (the real cascade) comes next; a tag → rule table stands
//! in today so the pipeline is real from the first commit.

use std::borrow::Cow;
use std::collections::{HashMap, HashSet};
use std::num::NonZeroU32;
use std::sync::Arc;

use parley::fontique::{Blob, Collection, CollectionOptions, GenericFamily, SourceCache};
use parley::{FontContext, FontFamily, Layout, LayoutContext, LineHeight, PositionedLayoutItem, StyleProperty};
use raw_window_handle::{DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, WindowHandle};
use swash::scale::image::{Content, Image};
use swash::scale::{Render, ScaleContext, Source};
use swash::FontRef;
use taffy::prelude::*;
use tiny_skia::{Color, FillRule, Paint, PathBuilder, Pixmap, Stroke, Transform};
use winit::dpi::LogicalSize;
use winit::event::{Event, WindowEvent};
use winit::event_loop::ControlFlow;
use winit::window::WindowBuilder;

mod html;
use html::{parse, Node};

// Bundled fonts only: scanning system fonts costs ~35 MB of RSS at startup.
const REGULAR: &[u8] = include_bytes!("../../../assets/LiberationSans-Regular.ttf");
const BOLD: &[u8] = include_bytes!("../../../assets/LiberationSans-Bold.ttf");

// Chrome fixture facts were captured at 1280x800; keep the spike on the same
// viewport so grid column positions compare without rescaling.
const VIEWPORT_W: f32 = 1280.0;
const VIEWPORT_H: f32 = 800.0;
const PIN_INSET: f32 = 16.0;

struct TextEngine {
    fonts: FontContext,
    layouts: LayoutContext<[u8; 4]>,
}

impl TextEngine {
    fn new() -> TextEngine {
        let mut collection = Collection::new(CollectionOptions { system_fonts: false, ..Default::default() });
        let families = collection.register_fonts(Blob::from(REGULAR.to_vec()), None);
        collection.register_fonts(Blob::from(BOLD.to_vec()), None);
        if let Some((family, _)) = families.first() {
            collection.set_generic_families(GenericFamily::SansSerif, std::iter::once(*family));
        }
        TextEngine {
            fonts: FontContext { collection, source_cache: SourceCache::default() },
            layouts: LayoutContext::new(),
        }
    }

    fn layout(&mut self, text: &str, size: f32, width: Option<f32>) -> Layout<[u8; 4]> {
        let mut builder = self.layouts.ranged_builder(&mut self.fonts, text, 1.0, true);
        builder.push_default(StyleProperty::FontSize(size));
        builder.push_default(StyleProperty::FontFamily(FontFamily::Source(Cow::Borrowed("Liberation Sans"))));
        builder.push_default(StyleProperty::LineHeight(LineHeight::FontSizeRelative(1.4)));
        let mut layout = builder.build(text);
        layout.break_all_lines(width);
        layout
    }

    fn measure(&mut self, text: &str, size: f32) -> Size<f32> {
        let layout = self.layout(text, size, None);
        Size { width: layout.width(), height: layout.height() }
    }
}

const TRANSFORM_PAGE: &str = r#"<!doctype html>
<html><body class="pad">
  <div class="box"></div>
  <div class="box moved"></div>
</body></html>"#;

const OVERLAY_PAGE: &str = r#"<!doctype html>
<html><body class="flush">
  <div class="content">content</div>
  <div class="overlay">fixed</div>
</body></html>"#;

const GRID_PAGE: &str = r#"<!doctype html>
<html><body class="flush">
  <div class="grid"><div class="cell12">A</div><div class="cell12">B</div><div class="cell12">C</div><div class="cell12">D</div><div class="cell12">E</div><div class="cell12">F</div></div>
</body></html>"#;

const GRID_SPAN_PAGE: &str = r#"<!doctype html>
<html><body class="flush">
  <div class="grid10"><div class="cell">1</div><div class="wide">spans two</div><div class="cell">3</div><div class="cell">4</div></div>
</body></html>"#;

const STICKY_PAGE: &str = r#"<!doctype html>
<html><body class="flush">
  <div class="bar">sticky header</div>
  <p class="tall">one</p>
  <p class="tall">two</p>
  <p class="tall">three</p>
</body></html>"#;

const STICKY_TRANSFORM_PAGE: &str = r#"<!doctype html>
<html><body class="flush">
  <div class="scroller"><div class="bar">sticky in transform</div><p class="short">one</p><p class="short">two</p></div>
</body></html>"#;

const NESTED_PAGE: &str = r#"<!doctype html>
<html><body class="pad">
  <div class="outer"><div class="inner"></div></div>
</body></html>"#;

const ROTATE_PAGE: &str = r#"<!doctype html>
<html><body class="pad">
  <div class="tile">click me</div>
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

struct Page {
    name: &'static str,
    source: &'static str,
    window_scroll: f32,
    scroller_scroll: f32,
}

fn pages() -> [Page; 9] {
    [
        Page { name: "page", source: PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "transform", source: TRANSFORM_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "overlay", source: OVERLAY_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "grid", source: GRID_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "grid-span", source: GRID_SPAN_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "sticky", source: STICKY_PAGE, window_scroll: 200.0, scroller_scroll: 0.0 },
        Page { name: "sticky-transform", source: STICKY_TRANSFORM_PAGE, window_scroll: 0.0, scroller_scroll: 120.0 },
        Page { name: "nested", source: NESTED_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
        Page { name: "rotate", source: ROTATE_PAGE, window_scroll: 0.0, scroller_scroll: 0.0 },
    ]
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
    sticky: bool,
    sticky_top: f32,
    scroll: bool,
    grid_columns: usize,
    grid_auto_rows: Option<f32>,
    grid_span: usize,
    place_center: bool,
    align_start: bool,
    scale: f32,
    rotate: f32,
    origin: Option<(f32, f32)>,
    boxed: bool,
    bg: Option<[u8; 3]>,
    fg: Option<[u8; 3]>,
}

impl Default for Rule {
    fn default() -> Self {
        Rule {
            line: 0.0,
            dx: 0.0,
            dy: 0.0,
            pad: 0.0,
            gap: 0.0,
            margin: 0.0,
            row: false,
            width: None,
            height: None,
            fixed: false,
            sticky: false,
            sticky_top: 0.0,
            scroll: false,
            grid_columns: 0,
            grid_auto_rows: None,
            grid_span: 0,
            place_center: false,
            align_start: false,
            scale: 1.0,
            rotate: 0.0,
            origin: None,
            boxed: false,
            bg: None,
            fg: None,
        }
    }
}

fn rules() -> HashMap<&'static str, Rule> {
    HashMap::from([
        ("h1", Rule { line: 38.0, ..Rule::default() }),
        ("h2", Rule { line: 30.0, ..Rule::default() }),
        ("p", Rule { line: 24.0, ..Rule::default() }),
        ("a", Rule { line: 20.0, ..Rule::default() }),
        ("header", Rule { pad: 16.0, gap: 12.0, row: true, ..Rule::default() }),
        ("nav", Rule { gap: 10.0, row: true, ..Rule::default() }),
        ("main", Rule { pad: 28.0, gap: 18.0, ..Rule::default() }),
        ("body", Rule { pad: 40.0, width: Some(VIEWPORT_W), ..Rule::default() }),
    ])
}

fn class_rule(token: &str) -> Option<Rule> {
    let dark = Some([26, 26, 25]);
    let white = Some([255, 255, 255]);
    match token {
        "pad" => Some(Rule { pad: 40.0, width: Some(VIEWPORT_W), ..Rule::default() }),
        "flush" => Some(Rule { width: Some(VIEWPORT_W), ..Rule::default() }),
        "box" => Some(Rule { width: Some(120.0), height: Some(80.0), ..Rule::default() }),
        "moved" => Some(Rule { dx: 60.0, dy: 30.0, width: Some(120.0), height: Some(80.0), ..Rule::default() }),
        "overlay" => Some(Rule { line: 24.0, pad: 10.0, fixed: true, align_start: true, boxed: true, bg: dark, fg: white, ..Rule::default() }),
        "grid" => Some(Rule { grid_columns: 3, gap: 12.0, pad: 16.0, ..Rule::default() }),
        "grid10" => Some(Rule { grid_columns: 3, grid_auto_rows: Some(60.0), gap: 10.0, pad: 16.0, ..Rule::default() }),
        "cell" => Some(Rule { line: 24.0, boxed: true, bg: Some([238, 238, 238]), ..Rule::default() }),
        "cell12" => Some(Rule { line: 24.0, pad: 12.0, boxed: true, bg: Some([238, 238, 238]), ..Rule::default() }),
        "wide" => Some(Rule { line: 24.0, grid_span: 2, boxed: true, bg: Some([219, 234, 254]), ..Rule::default() }),
        "bar" => Some(Rule { line: 24.0, pad: 10.0, sticky: true, sticky_top: 0.0, boxed: true, bg: dark, fg: white, ..Rule::default() }),
        "scroller" => Some(Rule { width: Some(VIEWPORT_W), height: Some(200.0), scroll: true, ..Rule::default() }),
        "tall" => Some(Rule { line: 24.0, height: Some(240.0), pad: 16.0, boxed: true, ..Rule::default() }),
        "short" => Some(Rule { line: 24.0, height: Some(180.0), boxed: true, ..Rule::default() }),
        "outer" => Some(Rule { scale: 1.5, origin: Some((0.0, 0.0)), ..Rule::default() }),
        "inner" => Some(Rule { width: Some(100.0), height: Some(50.0), dx: 20.0, bg: Some([167, 139, 250]), ..Rule::default() }),
        "tile" => Some(Rule { line: 24.0, width: Some(140.0), height: Some(60.0), rotate: 20.0, place_center: true, boxed: true, bg: Some([167, 139, 250]), ..Rule::default() }),
        _ => None,
    }
}

fn rule_for_class(class: &str) -> Option<Rule> {
    // Transforms do not affect layout; they carry a paint offset. A class list
    // matches if any token names one of the rules below.
    // Later tokens win, so `class="box moved"` takes the moved rule.
    let mut matched = None;
    for token in class.split_whitespace() {
        if let Some(rule) = class_rule(token) {
            matched = Some(rule);
        }
    }
    matched
}

fn rule_for(tag: &str, class: &str) -> Rule {
    if let Some(rule) = rule_for_class(class) {
        return rule;
    }
    if tag == "html" || tag == "body" {
        let pad = if tag == "body" { 40.0 } else { 0.0 };
        return Rule { pad, width: Some(VIEWPORT_W), ..Rule::default() };
    }
    rules().get(tag).copied().unwrap_or(Rule { line: 22.0, ..Rule::default() })
}

/// One `<div>`-like box: padding, a gap, and a direction.
fn box_style(rule: Rule) -> Style {
    Style {
        display: if rule.grid_columns > 0 { Display::Grid } else { Display::Flex },
        flex_direction: if rule.row { FlexDirection::Row } else { FlexDirection::Column },
        align_items: Some(if rule.place_center { AlignItems::Center } else { AlignItems::Stretch }),
        justify_items: if rule.place_center { Some(AlignItems::Center) } else { None },
        align_self: if rule.align_start { Some(AlignSelf::Start) } else { None },
        flex_shrink: 0.0,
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
        grid_template_columns: if rule.grid_columns > 0 { vec![fr(1.0); rule.grid_columns] } else { Vec::new() },
        grid_auto_rows: rule.grid_auto_rows.map(|height| vec![length(height)]).unwrap_or_default(),
        grid_column: if rule.grid_span > 1 {
            span(rule.grid_span as u16)
        } else {
            Line { start: GridPlacement::Auto, end: GridPlacement::Auto }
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

fn inline_text_style() -> Style {
    Style {
        size: Size { width: auto(), height: auto() },
        ..Default::default()
    }
}

fn text_context(rule: Rule, text: &str) -> String {
    let font = rule.line.max(14.0) * 0.6;
    let fg = rule.fg.unwrap_or([32, 31, 30]);
    format!("text:{}:{},{},{}:{}", font, fg[0], fg[1], fg[2], text)
}

fn element_context(tag: &str, rule: Rule, class: &str) -> String {
    format!("tag:{}|{},{}|{}", tag, rule.dx, rule.dy, class)
}

fn build(node: &Node, tree: &mut TaffyTree<String>, fixed: &mut HashSet<NodeId>) -> Option<NodeId> {
    if node.tag == "document" {
        let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree, fixed)).collect();
        let root = Style {
            display: Display::Flex,
            flex_direction: FlexDirection::Column,
            align_items: Some(AlignItems::Stretch),
            size: Size { width: length(VIEWPORT_W), height: auto() },
            ..Default::default()
        };
        return Some(tree.new_with_children(root, &children).unwrap());
    }
    let rule = rule_for(&node.tag, &node.class);
    let text = node.text.trim();
    if node.children.is_empty() && !text.is_empty() {
        if rule.boxed {
            // A classed element keeps its box (padding, width, grid cell) and
            // carries the text as a child, the way a div does in the browser.
            let child = tree.new_leaf_with_context(inline_text_style(), text_context(rule, text)).unwrap();
            let id = tree.new_with_children(box_style(rule), &[child]).unwrap();
            tree.set_node_context(id, Some(element_context(&node.tag, rule, &node.class))).unwrap();
            if rule.fixed {
                fixed.insert(id);
            }
            return Some(id);
        }
        let id = tree.new_leaf_with_context(text_style(rule), text_context(rule, text)).unwrap();
        if rule.fixed {
            fixed.insert(id);
        }
        return Some(id);
    }
    let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree, fixed)).collect();
    let style = box_style(rule);
    let id = if children.is_empty() {
        tree.new_leaf_with_context(style, element_context(&node.tag, rule, &node.class)).unwrap()
    } else {
        let id = tree.new_with_children(style, &children).unwrap();
        tree.set_node_context(id, Some(element_context(&node.tag, rule, &node.class))).unwrap();
        id
    };
    if rule.fixed {
        fixed.insert(id);
    }
    Some(id)
}

#[derive(Clone, Copy)]
struct Matrix {
    a: f32,
    b: f32,
    c: f32,
    d: f32,
    e: f32,
    f: f32,
}

impl Matrix {
    const IDENTITY: Matrix = Matrix { a: 1.0, b: 0.0, c: 0.0, d: 1.0, e: 0.0, f: 0.0 };

    fn translate(x: f32, y: f32) -> Matrix {
        Matrix { e: x, f: y, ..Matrix::IDENTITY }
    }

    fn scale(scale: f32) -> Matrix {
        Matrix { a: scale, d: scale, ..Matrix::IDENTITY }
    }

    fn rotate(radians: f32) -> Matrix {
        let (sin, cos) = radians.sin_cos();
        Matrix { a: cos, b: sin, c: -sin, d: cos, e: 0.0, f: 0.0 }
    }

    /// `self * other`: apply `other` first, then `self`.
    fn mul(self, other: Matrix) -> Matrix {
        Matrix {
            a: self.a * other.a + self.c * other.b,
            b: self.b * other.a + self.d * other.b,
            c: self.a * other.c + self.c * other.d,
            d: self.b * other.c + self.d * other.d,
            e: self.a * other.e + self.c * other.f + self.e,
            f: self.b * other.e + self.d * other.f + self.f,
        }
    }

    fn apply(self, x: f32, y: f32) -> (f32, f32) {
        (self.a * x + self.c * y + self.e, self.b * x + self.d * y + self.f)
    }

    fn inverse(self) -> Matrix {
        let det = self.a * self.d - self.b * self.c;
        let inv = 1.0 / det;
        Matrix {
            a: self.d * inv,
            b: -self.b * inv,
            c: -self.c * inv,
            d: self.a * inv,
            e: (self.c * self.f - self.d * self.e) * inv,
            f: (self.b * self.e - self.a * self.f) * inv,
        }
    }

    fn scale_factor(self) -> f32 {
        (self.a * self.a + self.b * self.b).sqrt()
    }
}

fn own_matrix(rule: Rule, width: f32, height: f32) -> Matrix {
    let (ox, oy) = rule.origin.unwrap_or((width * 0.5, height * 0.5));
    let mut transform = Matrix::translate(rule.dx, rule.dy);
    if rule.rotate != 0.0 {
        transform = transform.mul(Matrix::rotate(rule.rotate.to_radians()));
    }
    if (rule.scale - 1.0).abs() > f32::EPSILON {
        transform = transform.mul(Matrix::scale(rule.scale));
    }
    Matrix::translate(ox, oy).mul(transform).mul(Matrix::translate(-ox, -oy))
}

fn bounds(matrix: Matrix, width: f32, height: f32) -> [f32; 4] {
    let corners = [(0.0, 0.0), (width, 0.0), (width, height), (0.0, height)];
    let mut min_x = f32::MAX;
    let mut min_y = f32::MAX;
    let mut max_x = f32::MIN;
    let mut max_y = f32::MIN;
    for (x, y) in corners {
        let (x, y) = matrix.apply(x, y);
        min_x = min_x.min(x);
        min_y = min_y.min(y);
        max_x = max_x.max(x);
        max_y = max_y.max(y);
    }
    [min_x, min_y, max_x - min_x, max_y - min_y]
}

struct BoxInfo {
    node: NodeId,
    x: f32,
    y: f32,
    w: f32,
    h: f32,
    local_w: f32,
    local_h: f32,
    matrix: Matrix,
    clip: Option<[f32; 4]>,
    text: Option<String>,
    class: String,
    font: f32,
    fg: [u8; 3],
    bg: Option<[u8; 3]>,
}

fn parse_context(raw: &str) -> (Option<String>, String, String, f32, f32, f32, [u8; 3]) {
    if let Some(rest) = raw.strip_prefix("text:") {
        let mut parts = rest.splitn(2, ':');
        let font = parts.next().unwrap_or("14").parse().unwrap_or(14.0);
        let rest = parts.next().unwrap_or("");
        let mut parts = rest.splitn(2, ':');
        let fg = parts
            .next()
            .and_then(|color| {
                let mut channels = color.split(',').map(|v| v.parse::<u8>().ok());
                Some([channels.next()??, channels.next()??, channels.next()??])
            })
            .unwrap_or([32, 31, 30]);
        let text = parts.next().unwrap_or("").to_string();
        return (Some(text), String::new(), String::new(), 0.0, 0.0, font, fg);
    }
    let mut parts = raw.splitn(3, '|');
    let tag = parts.next().unwrap_or("").strip_prefix("tag:").unwrap_or("").to_string();
    let (dx, dy) = parts
        .next()
        .map(|offset| offset.split_once(',').unwrap_or(("0", "0")))
        .map(|(dx, dy)| (dx.parse().unwrap_or(0.0), dy.parse().unwrap_or(0.0)))
        .unwrap_or((0.0, 0.0));
    let class = parts.next().unwrap_or("").to_string();
    (None, tag, class, dx, dy, 0.0, [32, 31, 30])
}

#[derive(Clone, Copy, Default)]
struct Scroll {
    window: f32,
    scroller: f32,
}

fn clipped(rect: [f32; 4], clip: Option<[f32; 4]>) -> [f32; 4] {
    let Some(clip) = clip else {
        return rect;
    };
    let left = rect[0].max(clip[0]);
    let top = rect[1].max(clip[1]);
    let right = (rect[0] + rect[2]).min(clip[0] + clip[2]);
    let bottom = (rect[1] + rect[3]).min(clip[1] + clip[3]);
    [left, top, (right - left).max(0.0), (bottom - top).max(0.0)]
}

/// Absolute rects: `location` is relative to the parent, so transforms
/// accumulate down the tree the way a paint pass needs them. A fixed node
/// ignores its ancestors and is pinned to the viewport; a sticky node is
/// clamped to the nearest scrollport after the scroll offset is applied.
#[allow(clippy::too_many_arguments)]
fn boxes(
    tree: &TaffyTree<String>,
    node: NodeId,
    parent: Matrix,
    fixed: &HashSet<NodeId>,
    scroll: Scroll,
    scrollport_top: Option<f32>,
    clip: Option<[f32; 4]>,
    out: &mut Vec<BoxInfo>,
) {
    let layout = tree.layout(node).unwrap();
    let raw = tree.get_node_context(node).cloned().unwrap_or_default();
    let (text, tag, class, _dx, _dy, font, fg) = parse_context(&raw);
    let rule = rule_for(&tag, &class);
    let own = own_matrix(rule, layout.size.width, layout.size.height);
    let mut world = parent.mul(Matrix::translate(layout.location.x, layout.location.y)).mul(own);
    if fixed.contains(&node) {
        let size = bounds(own, layout.size.width, layout.size.height);
        let pin = Matrix::translate(VIEWPORT_W - size[2] - PIN_INSET, VIEWPORT_H - size[3] - PIN_INSET);
        world = pin.mul(own);
    }
    if rule.sticky {
        if let Some(top) = scrollport_top {
            let rect = bounds(world, layout.size.width, layout.size.height);
            let target = (top + rule.sticky_top).max(rect[1]);
            world.f += target - rect[1];
        }
    }
    let rect = bounds(world, layout.size.width, layout.size.height);
    if rect[2] > 0.0 && rect[3] > 0.0 {
        out.push(BoxInfo {
            node,
            x: rect[0],
            y: rect[1],
            w: rect[2],
            h: rect[3],
            local_w: layout.size.width,
            local_h: layout.size.height,
            matrix: world,
            clip,
            text,
            class,
            font,
            fg,
            bg: rule.bg,
        });
    }
    let child_parent = if rule.scroll {
        world.mul(Matrix::translate(0.0, -scroll.scroller))
    } else {
        world
    };
    let child_scrollport = if rule.scroll { Some(rect[1]) } else { scrollport_top };
    let child_clip = if rule.scroll {
        let inside = clipped(rect, clip);
        Some(inside)
    } else {
        clip
    };
    for child in tree.children(node).unwrap() {
        boxes(tree, child, child_parent, fixed, scroll, child_scrollport, child_clip, out);
    }
}

fn quad_path(matrix: Matrix, width: f32, height: f32) -> Option<tiny_skia::Path> {
    let points = [(0.0, 0.0), (width, 0.0), (width, height), (0.0, height)];
    let mut builder = PathBuilder::new();
    for (index, (x, y)) in points.into_iter().enumerate() {
        let (x, y) = matrix.apply(x, y);
        if index == 0 {
            builder.move_to(x, y);
        } else {
            builder.line_to(x, y);
        }
    }
    builder.close();
    builder.finish()
}

/// Paint order is back to front, so the last element whose inverse-transformed
/// point falls inside its local rect is the hit. Anonymous text nodes are not
/// elements; `elementFromPoint` would return their parent.
fn hit_test(tree: &TaffyTree<String>, root: NodeId, fixed: &HashSet<NodeId>, scroll: Scroll, x: f32, y: f32) -> Option<NodeId> {
    let mut nodes = Vec::new();
    boxes(tree, root, Matrix::translate(0.0, -scroll.window), fixed, scroll, Some(0.0), None, &mut nodes);
    for info in nodes.iter().rev() {
        if info.text.is_some() {
            continue;
        }
        if let Some(clip) = info.clip {
            if x < clip[0] || y < clip[1] || x > clip[0] + clip[2] || y > clip[1] + clip[3] {
                continue;
            }
        }
        let (lx, ly) = info.matrix.inverse().apply(x, y);
        if lx >= 0.0 && ly >= 0.0 && lx <= info.local_w && ly <= info.local_h {
            return Some(info.node);
        }
    }
    None
}

fn node_class(tree: &TaffyTree<String>, node: NodeId) -> String {
    tree.get_node_context(node)
        .map(|context| parse_context(context).2)
        .unwrap_or_default()
}

/// M0 step 2: paint the box tree. This is the shape of `tardis-paint` before
/// Vello: one pixmap, a rect per box, one shaped run per text leaf.
fn paint(tree: &TaffyTree<String>, root: NodeId, fixed: &HashSet<NodeId>, scroll: Scroll) -> (Pixmap, Vec<BoxInfo>) {
    let mut pixmap = Pixmap::new(VIEWPORT_W as u32, VIEWPORT_H as u32).expect("pixmap");
    pixmap.fill(Color::from_rgba8(250, 249, 248, 255));
    let mut nodes = Vec::new();
    boxes(tree, root, Matrix::translate(0.0, -scroll.window), fixed, scroll, Some(0.0), None, &mut nodes);

    let mut border = Paint { anti_alias: true, ..Paint::default() };
    border.set_color_rgba8(210, 208, 205, 255);
    let stroke = Stroke { width: 1.0, ..Stroke::default() };

    let mut text_engine = TextEngine::new();
    let mut scale_context = ScaleContext::new();
    let glyph_render = Render::new(&[Source::Outline]);

    for info in &nodes {
        if info.w < 1.0 || info.h < 1.0 {
            continue;
        }
        let draw = info.clip.map_or(
            [info.x, info.y, info.w, info.h],
            |clip| clipped([info.x, info.y, info.w, info.h], Some(clip)),
        );
        if draw[2] < 1.0 || draw[3] < 1.0 {
            continue;
        }
        let path = if info.clip.is_some() {
            quad_path(Matrix::translate(draw[0], draw[1]), draw[2], draw[3])
        } else {
            quad_path(info.matrix, info.local_w, info.local_h)
        };
        if let Some(path) = path {
            if let Some(bg) = info.bg {
                let mut fill = Paint::default();
                fill.set_color_rgba8(bg[0], bg[1], bg[2], 255);
                pixmap.fill_path(&path, &fill, FillRule::Winding, Transform::identity(), None);
            }
            if info.text.is_none() {
                pixmap.stroke_path(&path, &border, &stroke, Transform::identity(), None);
            }
        }
        let Some(text) = &info.text else {
            continue;
        };
        let scale = info.matrix.scale_factor().max(0.01);
        let size = info.font.max(1.0) * scale;
        // Taffy rounds measured widths to whole pixels; two pixels of slack
        // stop the last glyph wrapping onto a hidden second line.
        let layout = text_engine.layout(text, size, Some(info.local_w * scale + 2.0));
        let clip = info.clip.unwrap_or([info.x, info.y, info.w, info.h]);
        for line in layout.lines() {
            for item in line.items() {
                let PositionedLayoutItem::GlyphRun(run) = item else {
                    continue;
                };
                let font = run.run().font();
                let Some(font_ref) = FontRef::from_index(font.data.as_ref(), font.index as usize) else {
                    continue;
                };
                let mut scaler = scale_context.builder(font_ref).size(run.run().font_size()).build();
                for glyph in run.positioned_glyphs() {
                    let (x, y) = info.matrix.apply(glyph.x + 2.0, glyph.y);
                    let (x, y) = (x as i32, y as i32);
                    if x < clip[0] as i32
                        || y < clip[1] as i32
                        || x > (clip[0] + clip[2]) as i32
                        || y > (clip[1] + clip[3]) as i32
                    {
                        continue;
                    }
                    if let Some(image) = glyph_render.render(&mut scaler, glyph.id as u16) {
                        let color = Color::from_rgba8(info.fg[0], info.fg[1], info.fg[2], 255);
                        blit(&mut pixmap, &image, x, y, color);
                    }
                }
            }
        }
    }
    (pixmap, nodes)
}

fn render(tree: &TaffyTree<String>, root: NodeId, fixed: &HashSet<NodeId>, scroll: Scroll, path: &str) {
    let (pixmap, nodes) = paint(tree, root, fixed, scroll);
    pixmap.save_png(path).expect("write png");
    // Machine-readable rects: M0 acceptance compares these numbers with the
    // facts recorded from Chrome in /tmp/fixtures/report.json.
    let json: Vec<String> = nodes
        .iter()
        .map(|info| {
            let label = info.text.clone().or_else(|| info.class.split_whitespace().last().map(str::to_string)).unwrap_or_default();
            format!(
                "{{\"label\":\"{}\",\"x\":{:.0},\"y\":{:.0},\"w\":{:.0},\"h\":{:.0}}}",
                label.replace('"', ""),
                info.x,
                info.y,
                info.w,
                info.h
            )
        })
        .collect();
    println!("{{\"boxes\":[{}]}}", json.join(","));
    println!("wrote {path} ({} boxes)", nodes.len());
}

fn blit(pixmap: &mut Pixmap, image: &Image, x: i32, y: i32, color: Color) {
    let width = pixmap.width() as i32;
    let height = pixmap.height() as i32;
    let data = pixmap.data_mut();
    let channels = if matches!(image.content, Content::Mask) { 1 } else { 4 };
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
fn measure_text(text_engine: &mut TextEngine, known: Size<Option<f32>>, context: Option<&mut String>) -> Size<f32> {
    let Some(rest) = context.as_deref().and_then(|c| c.strip_prefix("text:")) else {
        return Size { width: known.width.unwrap_or(0.0), height: known.height.unwrap_or(0.0) };
    };
    let mut parts = rest.splitn(2, ':');
    let size: f32 = parts.next().unwrap_or("14").parse().unwrap_or(14.0);
    let rest = parts.next().unwrap_or("");
    let text = rest.split_once(':').map(|(_, text)| text).unwrap_or(rest);
    text_engine.measure(text, size)
}

fn layout(source: &str) -> (TaffyTree<String>, NodeId, HashSet<NodeId>) {
    let page = parse(source);
    let mut tree = TaffyTree::new();
    let mut fixed = HashSet::new();
    let root = build(&page, &mut tree, &mut fixed).expect("page produced no boxes");
    let mut text_engine = TextEngine::new();
    tree.compute_layout_with_measure(
        root,
        Size { width: length(VIEWPORT_W), height: length(VIEWPORT_H) },
        |known, _available, _node, context, _style| measure_text(&mut text_engine, known, context),
    )
    .expect("layout failed");
    (tree, root, fixed)
}

fn run(page: &Page, path: &str) {
    let (tree, root, fixed) = layout(page.source);
    let scroll = Scroll { window: page.window_scroll, scroller: page.scroller_scroll };
    render(&tree, root, &fixed, scroll, path);
    if page.name == "rotate" {
        let mut rects = Vec::new();
        boxes(&tree, root, Matrix::translate(0.0, -scroll.window), &fixed, scroll, Some(0.0), None, &mut rects);
        if let Some(tile) = rects.iter().find(|info| info.class.split_whitespace().any(|token| token == "tile")) {
            let (x, y) = (tile.x + tile.w * 0.5, tile.y + tile.h * 0.5);
            let hit = hit_test(&tree, root, &fixed, scroll, x, y)
                .map(|node| node_class(&tree, node))
                .unwrap_or_default();
            println!("{{\"tileHit\":\"{hit}\"}}");
        }
    }
}

struct SharedWindow(Arc<winit::window::Window>);

impl HasDisplayHandle for SharedWindow {
    fn display_handle(&self) -> Result<DisplayHandle<'_>, HandleError> {
        self.0.display_handle()
    }
}

impl HasWindowHandle for SharedWindow {
    fn window_handle(&self) -> Result<WindowHandle<'_>, HandleError> {
        self.0.window_handle()
    }
}

fn present<D, W>(surface: &mut softbuffer::Surface<D, W>, pixmap: &Pixmap) -> Result<(), String>
where
    D: HasDisplayHandle,
    W: HasWindowHandle,
{
    let width = NonZeroU32::new(pixmap.width()).ok_or("zero-width window")?;
    let height = NonZeroU32::new(pixmap.height()).ok_or("zero-height window")?;
    surface.resize(width, height).map_err(|err| format!("surface resize: {err}"))?;
    let mut buffer = surface.buffer_mut().map_err(|err| format!("surface buffer: {err}"))?;
    for (dst, px) in buffer.iter_mut().zip(pixmap.data().chunks_exact(4)) {
        *dst = ((px[0] as u32) << 16) | ((px[1] as u32) << 8) | px[2] as u32;
    }
    buffer.present().map_err(|err| format!("present: {err}"))
}

/// Real winit window for the M0 spike. The same pixmap that `-- all` writes to
/// disk is copied into a softbuffer surface; no GPU or webview is involved.
fn open_window(page: &Page) -> Result<(), String> {
    let event_loop = winit::event_loop::EventLoop::new().map_err(|err| format!("event loop: {err}"))?;
    let window = Arc::new(
        WindowBuilder::new()
            .with_title(format!("Tardis M0 - {}", page.name))
            .with_inner_size(LogicalSize::new(VIEWPORT_W, VIEWPORT_H))
            .build(&event_loop)
            .map_err(|err| format!("window: {err}"))?,
    );
    let context = softbuffer::Context::new(SharedWindow(window.clone()))
        .map_err(|err| format!("softbuffer context: {err}"))?;
    let mut surface = softbuffer::Surface::new(&context, SharedWindow(window.clone()))
        .map_err(|err| format!("softbuffer surface: {err}"))?;
    let (tree, root, fixed) = layout(page.source);
    let scroll = Scroll { window: page.window_scroll, scroller: page.scroller_scroll };
    let (pixmap, _) = paint(&tree, root, &fixed, scroll);
    present(&mut surface, &pixmap)?;
    window.request_redraw();
    event_loop
        .run(move |event, elwt| {
            elwt.set_control_flow(ControlFlow::Wait);
            if let Event::WindowEvent { event, .. } = event {
                match event {
                    WindowEvent::CloseRequested => elwt.exit(),
                    WindowEvent::RedrawRequested => {
                        if let Err(err) = present(&mut surface, &pixmap) {
                            eprintln!("dom-spike: {err}");
                            elwt.exit();
                        }
                    }
                    _ => {}
                }
            }
        })
        .map_err(|err| format!("event loop: {err}"))
}

fn main() {
    let mut args = std::env::args().skip(1);
    let arg = args.next().unwrap_or_default();
    let pages = pages();
    if arg == "all" {
        for page in &pages {
            run(page, &format!("/tmp/spike-{}.png", page.name));
        }
        return;
    }
    if arg == "--window" {
        let name = args.next().unwrap_or_default();
        let page = pages.iter().find(|page| page.name == name).unwrap_or(&pages[0]);
        if let Err(err) = open_window(page) {
            eprintln!("dom-spike: {err}");
            std::process::exit(1);
        }
        return;
    }
    let page = pages.iter().find(|page| page.name == arg).unwrap_or(&pages[0]);
    run(page, "/tmp/spike.png");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn find<'a>(rects: &'a [BoxInfo], class: &str) -> &'a BoxInfo {
        rects
            .iter()
            .find(|info| info.class.split_whitespace().any(|token| token == class))
            .expect("class box")
    }

    fn find_all<'a>(rects: &'a [BoxInfo], class: &str) -> Vec<&'a BoxInfo> {
        rects
            .iter()
            .filter(|info| info.class.split_whitespace().any(|token| token == class))
            .collect()
    }

    fn close(actual: f32, expected: f32) -> bool {
        (actual - expected).abs() < 0.5
    }

    fn all_boxes(source: &str) -> (TaffyTree<String>, HashSet<NodeId>, Vec<BoxInfo>) {
        all_boxes_scrolled(source, Scroll::default())
    }

    fn all_boxes_scrolled(source: &str, scroll: Scroll) -> (TaffyTree<String>, HashSet<NodeId>, Vec<BoxInfo>) {
        let (tree, root, fixed) = layout(source);
        let mut rects = Vec::new();
        boxes(&tree, root, Matrix::translate(0.0, -scroll.window), &fixed, scroll, Some(0.0), None, &mut rects);
        (tree, fixed, rects)
    }

    #[test]
    fn fixed_overlay_pins_to_the_viewport() {
        let (_, _, rects) = all_boxes(OVERLAY_PAGE);
        let overlay = find(&rects, "overlay");
        assert!(overlay.w > 0.0 && overlay.h > 0.0, "overlay has a size");
        assert!((VIEWPORT_W - (overlay.x + overlay.w) - PIN_INSET).abs() < 0.01, "right inset");
        assert!((VIEWPORT_H - (overlay.y + overlay.h) - PIN_INSET).abs() < 0.01, "bottom inset");
    }

    #[test]
    fn fixed_view_node_pins_its_children_with_it() {
        let (tree, fixed, rects) = all_boxes(
            r#"<html><body class="flush"><div class="overlay"><span>fixed</span></div></body></html>"#,
        );
        let overlay = find(&rects, "overlay");
        let child = tree.children(overlay.node).expect("overlay has a child")[0];
        let child = rects.iter().find(|info| info.node == child).expect("child box");
        assert!((VIEWPORT_W - (overlay.x + overlay.w) - PIN_INSET).abs() < 0.01, "right inset");
        assert!((VIEWPORT_H - (overlay.y + overlay.h) - PIN_INSET).abs() < 0.01, "bottom inset");
        assert!(child.x >= overlay.x && child.y >= overlay.y, "child follows the pinned box");
        assert_eq!(fixed.len(), 1);
    }

    #[test]
    fn transform_translate_matches_chrome() {
        let (_, _, rects) = all_boxes(TRANSFORM_PAGE);
        let moved = find(&rects, "moved");
        assert!(close(moved.x, 100.0) && close(moved.y, 150.0), "moved {:?}", (moved.x, moved.y));
    }

    #[test]
    fn grid_basic_matches_chrome() {
        let (_, _, rects) = all_boxes(GRID_PAGE);
        let cells = find_all(&rects, "cell12");
        assert_eq!(cells.len(), 6);
        let expected = [[16.0, 16.0], [436.0, 16.0], [856.0, 16.0], [16.0, 72.0], [436.0, 72.0], [856.0, 72.0]];
        for (cell, [x, y]) in cells.iter().zip(expected) {
            assert!(close(cell.x, x) && close(cell.y, y), "cell {:?}", (cell.x, cell.y));
        }
    }

    #[test]
    fn grid_span_matches_chrome() {
        let (_, _, rects) = all_boxes(GRID_SPAN_PAGE);
        let wide = find(&rects, "wide");
        assert!(close(wide.x, 435.0) && close(wide.y, 16.0) && close(wide.w, 829.0) && close(wide.h, 60.0));
        let cells: Vec<(f32, f32)> = find_all(&rects, "cell").iter().map(|cell| (cell.x, cell.y)).collect();
        assert_eq!(cells, vec![(16.0, 16.0), (16.0, 86.0), (435.0, 86.0)]);
    }

    #[test]
    fn sticky_top_pins_the_bar_at_window_scroll() {
        let scroll = Scroll { window: 200.0, scroller: 0.0 };
        let (_, _, rects) = all_boxes_scrolled(STICKY_PAGE, scroll);
        assert!(close(find(&rects, "bar").y, 0.0));
        assert!(rects.iter().any(|info| info.y < 0.0), "content scrolled behind the bar");
    }

    #[test]
    fn sticky_inside_a_scroller_pins_to_its_top() {
        let scroll = Scroll { window: 0.0, scroller: 120.0 };
        let (_, _, rects) = all_boxes_scrolled(STICKY_TRANSFORM_PAGE, scroll);
        assert!(close(find(&rects, "bar").y, 0.0));
        assert!(rects.iter().any(|info| info.y < 0.0), "scroller content moved up");
    }

    #[test]
    fn nested_scale_matches_chrome() {
        let (_, _, rects) = all_boxes(NESTED_PAGE);
        let outer = find(&rects, "outer");
        let inner = find(&rects, "inner");
        assert!(close(outer.x, 40.0) && close(outer.y, 40.0) && close(outer.w, 1800.0) && close(outer.h, 75.0));
        assert!(close(inner.x, 70.0) && close(inner.y, 40.0) && close(inner.w, 150.0) && close(inner.h, 75.0));
    }

    #[test]
    fn rotated_tile_centre_hits_the_tile() {
        let (tree, root, fixed) = layout(ROTATE_PAGE);
        let mut rects = Vec::new();
        boxes(&tree, root, Matrix::IDENTITY, &fixed, Scroll::default(), Some(0.0), None, &mut rects);
        let tile = find(&rects, "tile");
        let (x, y) = (tile.x + tile.w * 0.5, tile.y + tile.h * 0.5);
        let hit = hit_test(&tree, root, &fixed, Scroll::default(), x, y).expect("tile hit");
        assert!(node_class(&tree, hit).split_whitespace().any(|token| token == "tile"));
    }
}
