//! M0 spike, step 1: parse HTML, map a block-level subset onto Taffy and print
//! the box tree. Stylo (the real cascade) comes next; a tag → rule table stands
//! in today so the pipeline is real from the first commit.

use std::collections::HashMap;

use taffy::prelude::*;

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
    text: String,
    children: Vec<Node>,
}

fn parse(source: &str) -> Node {
    let mut stack = vec![Node { tag: "document".into(), text: String::new(), children: Vec::new() }];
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
            if inner.ends_with('/') {
                stack.last_mut().unwrap().children.push(Node { tag, text: String::new(), children: Vec::new() });
            } else {
                stack.push(Node { tag, text: String::new(), children: Vec::new() });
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
    pad: f32,
    gap: f32,
    margin: f32,
    row: bool,
    width: Option<f32>,
}

fn rules() -> HashMap<&'static str, Rule> {
    let block = Rule { line: 0.0, pad: 0.0, gap: 0.0, margin: 0.0, row: false, width: None };
    HashMap::from([
        ("h1", Rule { line: 38.0, ..block }),
        ("h2", Rule { line: 30.0, ..block }),
        ("p", Rule { line: 24.0, ..block }),
        ("a", Rule { line: 20.0, ..block }),
        ("header", Rule { pad: 16.0, gap: 12.0, row: true, ..block }),
        ("nav", Rule { gap: 10.0, row: true, ..block }),
        ("main", Rule { pad: 28.0, gap: 18.0, ..block }),
    ])
}

fn rule_for(tag: &str) -> Rule {
    rules().get(tag).copied().unwrap_or(Rule {
        line: 22.0,
        pad: 0.0,
        gap: 0.0,
        margin: 0.0,
        row: false,
        width: None,
    })
}

/// One `<div>`-like box: padding, a gap, and a direction.
fn box_style(rule: Rule) -> Style {
    Style {
        display: Display::Flex,
        flex_direction: if rule.row { FlexDirection::Row } else { FlexDirection::Column },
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
            height: auto(),
        },
        ..Default::default()
    }
}

/// A text run: width is unknown to Taffy, so estimate wrapped lines from the
/// character count. This is the one honest fake in the spike.
fn text_style(rule: Rule, text: &str) -> Style {
    let chars = text.chars().count().max(1) as f32;
    let width = (chars * 8.0).clamp(40.0, 640.0);
    let lines = (chars * 8.0 / width).ceil().max(1.0);
    Style {
        size: Size { width: length(width), height: length(lines * rule.line) },
        margin: Rect {
            top: length(0.0),
            bottom: length(rule.line * 0.5),
            left: length(0.0),
            right: length(0.0),
        },
        ..Default::default()
    }
}

fn build(node: &Node, tree: &mut TaffyTree<String>) -> Option<NodeId> {
    if node.tag == "document" {
        let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree)).collect();
        let root = Style {
            size: Size { width: length(800.0), height: auto() },
            ..Default::default()
        };
        return Some(tree.new_with_children(root, &children).unwrap());
    }
    let text = node.text.trim();
    if node.children.is_empty() && !text.is_empty() {
        let style = text_style(rule_for(&node.tag), text);
        return Some(tree.new_leaf_with_context(style, text.to_string()).unwrap());
    }
    let children: Vec<NodeId> = node.children.iter().filter_map(|c| build(c, tree)).collect();
    let style = box_style(rule_for(&node.tag));
    Some(if children.is_empty() {
        tree.new_leaf_with_context(style, node.tag.clone()).unwrap()
    } else {
        tree.new_with_children(style, &children).unwrap()
    })
}

fn walk(tree: &TaffyTree<String>, node: NodeId, depth: usize, out: &mut Vec<String>) {
    let layout = tree.layout(node).unwrap();
    let label = tree.get_node_context(node).cloned().unwrap_or_else(|| "document".into());
    out.push(format!(
        "{:indent$}- {label}  {:.0}x{:.0} @ {:.0},{:.0}",
        "",
        layout.size.width,
        layout.size.height,
        layout.location.x,
        layout.location.y,
        indent = depth * 2
    ));
    for child in tree.children(node).unwrap() {
        walk(tree, child, depth + 1, out);
    }
}

fn main() {
    let page = parse(PAGE);
    let mut tree: TaffyTree<String> = TaffyTree::new();
    let root = build(&page, &mut tree).expect("page produced no boxes");
    tree.compute_layout(root, Size { width: length(800.0), height: length(600.0) })
        .expect("layout failed");
    let mut lines = Vec::new();
    walk(&tree, root, 0, &mut lines);
    println!("{}", lines.join("\n"));
}
