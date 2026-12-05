//! html5ever → the spike's small node tree.
//!
//! The parser is a real HTML5 tree builder. `markup5ever_rcdom` is not in the
//! offline registry, so this module owns a tiny arena sink instead: elements,
//! text, comments and PIs are enough for the renderer, and attributes beyond
//! `class` are dropped.

use std::borrow::Cow;
use std::cell::RefCell;

use html5ever::tendril::{StrTendril, TendrilSink};
use html5ever::tree_builder::{ElementFlags, NodeOrText, QuirksMode, TreeSink};
use html5ever::{parse_document, Attribute, ExpandedName, ParseOpts, QualName};

/// A node of the rendered page. The renderer only needs tag, class, direct text
/// and element children; comments, doctypes and other attributes are dropped.
pub struct Node {
    pub tag: String,
    pub class: String,
    pub text: String,
    pub children: Vec<Node>,
}

const SKIP: &[&str] = &[
    "head", "meta", "title", "style", "script", "link", "base", "template", "noscript",
];

enum Kind {
    Document,
    Element { name: &'static QualName, attrs: Vec<Attribute> },
    Text(String),
    Comment,
    Pi,
}

struct NodeData {
    kind: Kind,
    parent: Option<usize>,
    children: Vec<usize>,
}

struct Sink {
    nodes: RefCell<Vec<NodeData>>,
}

impl Sink {
    fn new() -> Sink {
        Sink {
            nodes: RefCell::new(vec![NodeData {
                kind: Kind::Document,
                parent: None,
                children: Vec::new(),
            }]),
        }
    }

    fn alloc(&self, kind: Kind) -> usize {
        let mut nodes = self.nodes.borrow_mut();
        let id = nodes.len();
        nodes.push(NodeData { kind, parent: None, children: Vec::new() });
        id
    }

    fn index_of(&self, parent: usize, child: usize) -> usize {
        self.nodes
            .borrow()
            .get(parent)
            .and_then(|node| node.children.iter().position(|&id| id == child))
            .unwrap_or(usize::MAX)
    }

    fn detach(&self, target: usize) {
        let parent = self.nodes.borrow_mut()[target].parent.take();
        if let Some(parent) = parent {
            self.nodes.borrow_mut()[parent].children.retain(|&id| id != target);
        }
    }

    fn append_node(&self, parent: usize, child: usize) {
        self.detach(child);
        let mut nodes = self.nodes.borrow_mut();
        nodes[child].parent = Some(parent);
        nodes[parent].children.push(child);
    }

    fn append_text(&self, parent: usize, text: &str) {
        if text.is_empty() {
            return;
        }
        let mut nodes = self.nodes.borrow_mut();
        if let Some(&last) = nodes[parent].children.last() {
            if let Kind::Text(existing) = &mut nodes[last].kind {
                existing.push_str(text);
                return;
            }
        }
        let id = nodes.len();
        nodes.push(NodeData { kind: Kind::Text(text.to_string()), parent: Some(parent), children: Vec::new() });
        nodes[parent].children.push(id);
    }

    fn convert(&self, id: usize) -> Option<Node> {
        let nodes = self.nodes.borrow();
        let data = nodes.get(id)?;
        match &data.kind {
            Kind::Document => {
                let children = data.children.iter().filter_map(|&child| self.convert(child)).collect();
                Some(Node { tag: "document".into(), class: String::new(), text: String::new(), children })
            }
            Kind::Element { name, attrs } => {
                let tag = name.local.as_ref().to_string();
                if SKIP.contains(&tag.as_str()) {
                    return None;
                }
                let class = attrs
                    .iter()
                    .find(|attr| attr.name.local.as_ref() == "class")
                    .map(|attr| attr.value.to_string())
                    .unwrap_or_default();
                let mut text = String::new();
                let mut children = Vec::new();
                for &child in &data.children {
                    match &nodes[child].kind {
                        Kind::Text(value) => {
                            let value = value.trim();
                            if !value.is_empty() {
                                if !text.is_empty() {
                                    text.push(' ');
                                }
                                text.push_str(value);
                            }
                        }
                        Kind::Element { .. } => {
                            if let Some(node) = self.convert(child) {
                                children.push(node);
                            }
                        }
                        _ => {}
                    }
                }
                // Mixed content: keep direct text as a preceding text node so the
                // block builder does not lose it when element children exist.
                if !text.is_empty() && !children.is_empty() {
                    children.insert(0, Node { tag: "#text".into(), class: String::new(), text, children: Vec::new() });
                    text = String::new();
                }
                Some(Node { tag, class, text, children })
            }
            Kind::Text(value) => Some(Node {
                tag: "#text".into(),
                class: String::new(),
                text: value.trim().to_string(),
                children: Vec::new(),
            }),
            Kind::Comment | Kind::Pi => None,
        }
    }
}

impl TreeSink for Sink {
    type Handle = usize;
    type Output = Node;
    type ElemName<'a> = ExpandedName<'a>;

    fn finish(self) -> Node {
        self.convert(0).unwrap_or_else(|| Node {
            tag: "document".into(),
            class: String::new(),
            text: String::new(),
            children: Vec::new(),
        })
    }

    fn parse_error(&self, _msg: Cow<'static, str>) {}

    fn get_document(&self) -> usize {
        0
    }

    fn elem_name<'a>(&'a self, target: &'a usize) -> ExpandedName<'a> {
        match &self.nodes.borrow()[*target].kind {
            Kind::Element { name, .. } => name.expanded(),
            _ => panic!("elem_name on a non-element"),
        }
    }

    fn create_element(&self, name: QualName, attrs: Vec<Attribute>, _flags: ElementFlags) -> usize {
        // `ElemName<'a>` borrows the stored name, and the arena is behind a
        // RefCell. Leaking the QualName makes the borrow lifetime-checkable;
        // one page is parsed per process.
        let name = Box::leak(Box::new(name));
        self.alloc(Kind::Element { name, attrs })
    }

    fn create_comment(&self, _text: StrTendril) -> usize {
        self.alloc(Kind::Comment)
    }

    fn create_pi(&self, _target: StrTendril, _data: StrTendril) -> usize {
        self.alloc(Kind::Pi)
    }

    fn append(&self, parent: &usize, child: NodeOrText<usize>) {
        match child {
            NodeOrText::AppendNode(node) => self.append_node(*parent, node),
            NodeOrText::AppendText(text) => self.append_text(*parent, &text),
        }
    }

    fn append_based_on_parent_node(&self, element: &usize, prev_element: &usize, child: NodeOrText<usize>) {
        if self.nodes.borrow()[*element].parent.is_some() {
            self.append_before_sibling(element, child);
        } else {
            self.append(prev_element, child);
        }
    }

    fn append_doctype_to_document(&self, _name: StrTendril, _public_id: StrTendril, _system_id: StrTendril) {}

    fn get_template_contents(&self, target: &usize) -> usize {
        *target
    }

    fn same_node(&self, x: &usize, y: &usize) -> bool {
        x == y
    }

    fn set_quirks_mode(&self, _mode: QuirksMode) {}

    fn append_before_sibling(&self, sibling: &usize, new_node: NodeOrText<usize>) {
        let parent = self.nodes.borrow()[*sibling].parent;
        let Some(parent) = parent else {
            return;
        };
        let index = self.index_of(parent, *sibling);
        if index == usize::MAX {
            return;
        }
        match new_node {
            NodeOrText::AppendNode(node) => {
                self.detach(node);
                let mut nodes = self.nodes.borrow_mut();
                nodes[node].parent = Some(parent);
                nodes[parent].children.insert(index, node);
            }
            NodeOrText::AppendText(text) => {
                let text = text.to_string();
                let mut nodes = self.nodes.borrow_mut();
                if index > 0 {
                    let previous = nodes[parent].children[index - 1];
                    if let Kind::Text(existing) = &mut nodes[previous].kind {
                        existing.push_str(&text);
                        return;
                    }
                }
                let id = nodes.len();
                nodes.push(NodeData { kind: Kind::Text(text), parent: Some(parent), children: Vec::new() });
                nodes[parent].children.insert(index, id);
            }
        }
    }

    fn add_attrs_if_missing(&self, target: &usize, attrs: Vec<Attribute>) {
        let mut nodes = self.nodes.borrow_mut();
        let Kind::Element { attrs: existing, .. } = &mut nodes[*target].kind else {
            return;
        };
        for attr in attrs {
            if !existing.iter().any(|current| current.name == attr.name) {
                existing.push(attr);
            }
        }
    }

    fn remove_from_parent(&self, target: &usize) {
        self.detach(*target);
    }

    fn reparent_children(&self, node: &usize, new_parent: &usize) {
        let children = std::mem::take(&mut self.nodes.borrow_mut()[*node].children);
        for child in children {
            self.append_node(*new_parent, child);
        }
    }
}

/// Parse a document and reduce it to the rendered subset.
pub fn parse(source: &str) -> Node {
    let mut bytes = source.as_bytes();
    parse_document(Sink::new(), ParseOpts::default())
        .from_utf8()
        .read_from(&mut bytes)
        .expect("html5ever parse")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_class_and_text_into_the_spike_shape() {
        let node = parse(r#"<div class="a b">hello</div>"#);
        let html = node.children.iter().find(|child| child.tag == "html").expect("html");
        let body = html.children.iter().find(|child| child.tag == "body").expect("body");
        let div = body.children.iter().find(|child| child.tag == "div").expect("div");
        assert_eq!(div.class, "a b");
        assert_eq!(div.text, "hello");
        assert!(div.children.is_empty());
    }

    #[test]
    fn drops_head_and_style_text() {
        let node = parse("<html><head><style>body{color:red}</style></head><body><p>hi</p></body></html>");
        let html = node.children.iter().find(|child| child.tag == "html").expect("html");
        assert!(html.children.iter().all(|child| child.tag != "head"));
        assert!(html.children.iter().all(|child| !child.text.contains("color")));
    }
}
