//! Native runtime for compiled TSX apps. It owns a Blitz document, a small
//! reactive state store and a VDOM-like element tree. There is no JavaScript
//! engine in this path.

use std::any::Any;
use std::cell::{Cell, RefCell};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::rc::Rc;

use blitz_dom::{ns, BaseDocument, LocalName, NodeId, QualName};
use blitz_spike::{document, encode_png, paint_cpu};

pub(crate) mod window;

pub struct Context {
    states: Vec<Box<dyn Any>>,
    next: usize,
    effect_deps: Vec<Option<Vec<String>>>,
    effect_cleanups: Vec<Option<Box<dyn FnOnce()>>>,
    effects: RefCell<Vec<Box<dyn FnOnce()>>>,
    pending_cleanups: RefCell<Vec<Box<dyn FnOnce()>>>,
    next_effect: usize,
    keyed_states: RefCell<HashMap<String, Box<dyn Any>>>,
    seen_states: RefCell<HashSet<String>>,
    keyed_effect_deps: RefCell<HashMap<String, Vec<String>>>,
    keyed_cleanups: RefCell<HashMap<String, Box<dyn FnOnce()>>>,
    seen_effects: RefCell<HashSet<String>>,
    dirty: Rc<Cell<bool>>,
}

impl Default for Context {
    fn default() -> Self {
        Self::new()
    }
}

impl Context {
    pub fn new() -> Self {
        Self {
            states: Vec::new(),
            next: 0,
            effect_deps: Vec::new(),
            effect_cleanups: Vec::new(),
            effects: RefCell::new(Vec::new()),
            pending_cleanups: RefCell::new(Vec::new()),
            next_effect: 0,
            keyed_states: RefCell::new(HashMap::new()),
            seen_states: RefCell::new(HashSet::new()),
            keyed_effect_deps: RefCell::new(HashMap::new()),
            keyed_cleanups: RefCell::new(HashMap::new()),
            seen_effects: RefCell::new(HashSet::new()),
            dirty: Rc::new(Cell::new(false)),
        }
    }

    pub fn begin_render(&mut self) {
        self.next = 0;
        self.next_effect = 0;
        self.seen_states.get_mut().clear();
        self.seen_effects.get_mut().clear();
        self.dirty.set(false);
    }

    pub(crate) fn finish_render(&mut self) {
        let seen_states = self.seen_states.borrow();
        self.keyed_states
            .get_mut()
            .retain(|key, _| seen_states.contains(key));
        let seen_effects = self.seen_effects.borrow();
        self.keyed_effect_deps
            .get_mut()
            .retain(|key, _| seen_effects.contains(key));
        let mut cleanups = self.keyed_cleanups.borrow_mut();
        let pending: Vec<String> = cleanups
            .keys()
            .filter(|key| !seen_effects.contains(*key))
            .cloned()
            .collect();
        for key in pending {
            if let Some(cleanup) = cleanups.remove(&key) {
                self.pending_cleanups.borrow_mut().push(cleanup);
            }
        }
    }

    pub fn use_state_keyed<T: Clone + 'static>(&self, key: String, initial: T) -> Signal<T> {
        self.seen_states.borrow_mut().insert(key.clone());
        let mut states = self.keyed_states.borrow_mut();
        if let Some(slot) = states.get(&key) {
            if let Some(signal) = slot.downcast_ref::<Signal<T>>() {
                return signal.clone();
            }
            panic!("keyed state type changed for {key}");
        }
        let signal = Signal::new(initial, self.dirty.clone());
        states.insert(key, Box::new(signal.clone()));
        signal
    }

    pub fn use_effect_keyed(
        &self,
        key: String,
        deps: Vec<String>,
        callback: impl FnOnce() + 'static,
        cleanup: Option<Box<dyn FnOnce()>>,
    ) {
        self.seen_effects.borrow_mut().insert(key.clone());
        let mut keyed_deps = self.keyed_effect_deps.borrow_mut();
        if keyed_deps.get(&key) != Some(&deps) {
            keyed_deps.insert(key.clone(), deps);
            if let Some(cleanup) = self.keyed_cleanups.borrow_mut().remove(&key) {
                self.pending_cleanups.borrow_mut().push(cleanup);
            }
            if let Some(cleanup) = cleanup {
                self.keyed_cleanups.borrow_mut().insert(key, cleanup);
            }
            self.effects.borrow_mut().push(Box::new(callback));
        }
    }

    pub fn use_effect(
        &mut self,
        deps: Vec<String>,
        callback: impl FnOnce() + 'static,
        cleanup: Option<Box<dyn FnOnce()>>,
    ) {
        let index = self.next_effect;
        self.next_effect += 1;
        if self.effect_deps.len() <= index {
            self.effect_deps.resize_with(index + 1, || None);
        }
        if self.effect_cleanups.len() <= index {
            self.effect_cleanups.resize_with(index + 1, || None);
        }
        if self.effect_deps[index].as_ref() != Some(&deps) {
            self.effect_deps[index] = Some(deps);
            if let Some(cleanup) = self.effect_cleanups[index].take() {
                self.pending_cleanups.borrow_mut().push(cleanup);
            }
            self.effect_cleanups[index] = cleanup;
            self.effects.borrow_mut().push(Box::new(callback));
        }
    }

    pub fn run_effects(&mut self) -> bool {
        let cleanups = std::mem::take(self.pending_cleanups.get_mut());
        for cleanup in cleanups {
            cleanup();
        }
        let effects = std::mem::take(self.effects.get_mut());
        for effect in effects {
            effect();
        }
        self.dirty.get()
    }

    pub(crate) fn dirty(&self) -> bool {
        self.dirty.get()
    }

    pub fn use_state<T: Clone + 'static>(&mut self, initial: T) -> Signal<T> {
        let index = self.next;
        self.next += 1;
        if let Some(slot) = self.states.get(index) {
            if let Some(signal) = slot.downcast_ref::<Signal<T>>() {
                return signal.clone();
            }
            panic!("state type changed at slot {index}");
        }
        let signal = Signal::new(initial, self.dirty.clone());
        self.states.push(Box::new(signal.clone()));
        signal
    }
}

pub struct Signal<T> {
    value: Rc<RefCell<T>>,
    dirty: Rc<Cell<bool>>,
}

impl<T> Clone for Signal<T> {
    fn clone(&self) -> Self {
        Self {
            value: self.value.clone(),
            dirty: self.dirty.clone(),
        }
    }
}

impl<T> Signal<T> {
    fn new(value: T, dirty: Rc<Cell<bool>>) -> Self {
        Self {
            value: Rc::new(RefCell::new(value)),
            dirty,
        }
    }

    pub fn set(&self, value: T) {
        *self.value.borrow_mut() = value;
        self.dirty.set(true);
    }
}

impl<T: Clone> Signal<T> {
    pub fn get(&self) -> T {
        self.value.borrow().clone()
    }
}

#[derive(Clone)]
pub enum Child {
    Text(String),
    Element(Element),
}

pub(crate) enum Handler {
    Click(Rc<dyn Fn()>),
    Input(Rc<dyn Fn(String)>),
}

#[derive(Clone)]
pub struct Element {
    pub(crate) tag: String,
    pub(crate) attrs: Vec<(String, String)>,
    pub(crate) style: Option<String>,
    pub(crate) key: Option<String>,
    pub(crate) children: Vec<Child>,
    pub(crate) on_click: Option<Rc<dyn Fn()>>,
    pub(crate) on_input: Option<Rc<dyn Fn(String)>>,
}

impl Element {
    pub fn new(tag: impl Into<String>) -> Self {
        Self {
            tag: tag.into(),
            attrs: Vec::new(),
            style: None,
            key: None,
            children: Vec::new(),
            on_click: None,
            on_input: None,
        }
    }

    pub fn style(mut self, style: impl Into<String>) -> Self {
        self.style = Some(style.into());
        self
    }

    pub fn attr(mut self, name: impl Into<String>, value: impl Into<String>) -> Self {
        self.attrs.push((name.into(), value.into()));
        self
    }

    pub fn key(mut self, key: impl Into<String>) -> Self {
        self.key = Some(key.into());
        self
    }

    pub fn text(mut self, text: impl Into<String>) -> Self {
        self.children.push(Child::Text(text.into()));
        self
    }

    pub fn child(mut self, child: Element) -> Self {
        self.children.push(Child::Element(child));
        self
    }

    pub fn extend(mut self, children: impl IntoIterator<Item = Element>) -> Self {
        self.children
            .extend(children.into_iter().map(Child::Element));
        self
    }

    pub fn child_if(mut self, condition: bool, make: impl FnOnce() -> Element) -> Self {
        if condition {
            self.children.push(Child::Element(make()));
        }
        self
    }

    pub fn child_if_else(
        mut self,
        condition: bool,
        then: impl FnOnce() -> Element,
        else_: impl FnOnce() -> Element,
    ) -> Self {
        self.children
            .push(Child::Element(if condition { then() } else { else_() }));
        self
    }

    pub fn on_click(mut self, handler: impl Fn() + 'static) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }

    pub fn on_input(mut self, handler: impl Fn(String) + 'static) -> Self {
        self.on_input = Some(Rc::new(handler));
        self
    }

    fn same_visual(&self, other: &Element) -> bool {
        if self.on_click.is_some()
            || self.on_input.is_some()
            || other.on_click.is_some()
            || other.on_input.is_some()
        {
            return false;
        }
        self.tag == other.tag
            && self.key == other.key
            && self.attrs == other.attrs
            && self.style == other.style
            && self.children.len() == other.children.len()
            && self
                .children
                .iter()
                .zip(&other.children)
                .all(|(left, right)| match (left, right) {
                    (Child::Text(left), Child::Text(right)) => left == right,
                    (Child::Element(left), Child::Element(right)) => left.same_visual(right),
                    _ => false,
                })
    }
}

pub(crate) fn body_node(doc: &BaseDocument) -> Option<NodeId> {
    doc.tree()
        .iter()
        .find(|(_, node)| {
            node.element_data().is_some_and(|element| {
                let local: &str = element.name.local.as_ref();
                local == "body"
            })
        })
        .map(|(id, _)| id)
}

fn set_attr(doc: &mut BaseDocument, node: NodeId, name: &str, value: &str) {
    let name = QualName::new(None, ns!(), LocalName::from(name));
    doc.mutate().set_attribute(node, name, value);
}

fn create_node(
    doc: &mut BaseDocument,
    element: Element,
    handlers: &mut HashMap<NodeId, Handler>,
) -> NodeId {
    let tag = element.tag;
    let name = QualName::new(None, ns!(html), LocalName::from(tag.as_str()));
    let node = doc.mutate().create_element(name, Vec::new());
    if let Some(style) = element.style {
        set_attr(doc, node, "style", &style);
    }
    for (name, value) in element.attrs {
        set_attr(doc, node, &name, &value);
    }
    if let Some(handler) = element.on_click {
        handlers.insert(node, Handler::Click(handler));
    }
    if let Some(handler) = element.on_input {
        handlers.insert(node, Handler::Input(handler));
    }
    for child in element.children {
        match child {
            Child::Text(text) => {
                let text_node = doc.mutate().create_text_node(&text);
                doc.mutate().append_children(node, &[text_node]);
            }
            Child::Element(child) => {
                let child_node = create_node(doc, child, handlers);
                doc.mutate().append_children(node, &[child_node]);
            }
        }
    }
    node
}

pub(crate) fn render(
    doc: &mut BaseDocument,
    body: NodeId,
    tree: Element,
    handlers: &mut HashMap<NodeId, Handler>,
) -> NodeId {
    handlers.clear();
    doc.mutate().remove_and_drop_all_children(body);
    let root = create_node(doc, tree, handlers);
    doc.mutate().append_children(body, &[root]);
    root
}

fn create_child(
    doc: &mut BaseDocument,
    child: &Child,
    handlers: &mut HashMap<NodeId, Handler>,
) -> NodeId {
    match child {
        Child::Text(text) => doc.mutate().create_text_node(text),
        Child::Element(element) => create_node(doc, element.clone(), handlers),
    }
}

fn remove_handlers(doc: &BaseDocument, node: NodeId, handlers: &mut HashMap<NodeId, Handler>) {
    handlers.remove(&node);
    if let Some(current) = doc.get_node(node) {
        for child in current.children.clone() {
            remove_handlers(doc, child, handlers);
        }
    }
}

fn replace_child(
    doc: &mut BaseDocument,
    old: NodeId,
    child: &Child,
    handlers: &mut HashMap<NodeId, Handler>,
) -> NodeId {
    let Some(parent) = doc.get_node(old).and_then(|node| node.parent) else {
        return old;
    };
    let next = doc.get_node(parent).and_then(|node| {
        let index = node.children.iter().position(|id| *id == old)?;
        node.children.get(index + 1).copied()
    });
    let new = create_child(doc, child, handlers);
    if let Some(next) = next {
        doc.mutate().insert_nodes_before(next, &[new]);
    } else {
        doc.mutate().append_children(parent, &[new]);
    }
    remove_handlers(doc, old, handlers);
    doc.mutate().remove_node(old);
    new
}

fn patch_keyed_children(
    doc: &mut BaseDocument,
    old: &Element,
    new: &Element,
    node: NodeId,
    old_children: &[NodeId],
    handlers: &mut HashMap<NodeId, Handler>,
) -> bool {
    if old.children.is_empty() || new.children.is_empty() {
        return false;
    }
    let mut old_keys: Vec<(&str, &Element, NodeId)> = Vec::with_capacity(old.children.len());
    for (child, node_id) in old.children.iter().zip(old_children) {
        let Child::Element(element) = child else {
            return false;
        };
        let Some(key) = element.key.as_deref() else {
            return false;
        };
        old_keys.push((key, element, *node_id));
    }
    let mut new_keys: Vec<(&str, &Element)> = Vec::with_capacity(new.children.len());
    for child in &new.children {
        let Child::Element(element) = child else {
            return false;
        };
        let Some(key) = element.key.as_deref() else {
            return false;
        };
        new_keys.push((key, element));
    }

    let same_order = old_keys.len() == new_keys.len()
        && old_keys
            .iter()
            .zip(&new_keys)
            .all(|((old_key, _, _), (new_key, _))| old_key == new_key);
    if same_order {
        for ((_, old_element, node_id), (_, new_element)) in old_keys.iter().zip(&new_keys) {
            if old_element.tag == new_element.tag {
                patch_element(doc, old_element, new_element, *node_id, handlers);
            } else {
                replace_child(
                    doc,
                    *node_id,
                    &Child::Element((*new_element).clone()),
                    handlers,
                );
            }
        }
        return true;
    }

    let mut old_by_key: HashMap<&str, (&Element, NodeId)> = HashMap::new();
    for (key, element, node_id) in old_keys {
        if old_by_key.insert(key, (element, node_id)).is_some() {
            return false;
        }
    }
    let mut desired = Vec::with_capacity(new_keys.len());
    let mut created = Vec::new();
    let mut used = HashSet::new();
    for (key, element) in new_keys {
        if let Some((old_element, old_id)) = old_by_key.get(key).copied() {
            if old_element.tag == element.tag && used.insert(key) {
                patch_element(doc, old_element, element, old_id, handlers);
                desired.push(old_id);
                continue;
            }
        }
        let id = create_node(doc, element.clone(), handlers);
        created.push(id);
        desired.push(id);
    }

    for (key, (_, node_id)) in &old_by_key {
        if !used.contains(key) {
            remove_handlers(doc, *node_id, handlers);
            doc.mutate().remove_node(*node_id);
        }
    }
    if !created.is_empty() {
        doc.mutate().append_children(node, &created);
    }
    let mut current = doc
        .get_node(node)
        .map(|node| node.children.clone())
        .unwrap_or_default();
    for (index, desired_id) in desired.iter().enumerate() {
        if current.get(index) == Some(desired_id) {
            continue;
        }
        let Some(position) = current.iter().position(|id| id == desired_id) else {
            doc.mutate().append_children(node, &[*desired_id]);
            current.push(*desired_id);
            continue;
        };
        current.remove(position);
        if index < current.len() {
            let anchor = current[index];
            doc.mutate().insert_nodes_before(anchor, &[*desired_id]);
            current.insert(index, *desired_id);
        } else {
            doc.mutate().append_children(node, &[*desired_id]);
            current.push(*desired_id);
        }
    }
    true
}

fn patch_element(
    doc: &mut BaseDocument,
    old: &Element,
    new: &Element,
    node: NodeId,
    handlers: &mut HashMap<NodeId, Handler>,
) {
    for (name, _) in &old.attrs {
        if !new.attrs.iter().any(|(candidate, _)| candidate == name) {
            let name = QualName::new(None, ns!(), LocalName::from(name.as_str()));
            doc.mutate().clear_attribute(node, name);
        }
    }
    for (name, value) in &new.attrs {
        let unchanged = old
            .attrs
            .iter()
            .any(|(old_name, old_value)| old_name == name && old_value == value);
        if !unchanged {
            set_attr(doc, node, name, value);
        }
    }
    if old.style != new.style {
        match &new.style {
            Some(style) => set_attr(doc, node, "style", style),
            None => {
                let name = QualName::new(None, ns!(), LocalName::from("style"));
                doc.mutate().clear_attribute(node, name);
            }
        }
    }

    handlers.remove(&node);
    if let Some(handler) = &new.on_click {
        handlers.insert(node, Handler::Click(handler.clone()));
    }
    if let Some(handler) = &new.on_input {
        handlers.insert(node, Handler::Input(handler.clone()));
    }

    let old_children = doc
        .get_node(node)
        .map(|node| node.children.clone())
        .unwrap_or_default();
    if patch_keyed_children(doc, old, new, node, &old_children, handlers) {
        return;
    }
    let common = old_children.len().min(new.children.len());
    for index in 0..common {
        match (&old.children[index], &new.children[index]) {
            (Child::Text(old_text), Child::Text(text)) if old_text != text => {
                doc.mutate().set_node_text(old_children[index], text);
            }
            (Child::Text(_), Child::Text(_)) => {}
            (Child::Element(old_element), Child::Element(new_element))
                if old_element.tag == new_element.tag && old_element.same_visual(new_element) => {}
            (Child::Element(old_element), Child::Element(new_element))
                if old_element.tag == new_element.tag =>
            {
                patch_element(doc, old_element, new_element, old_children[index], handlers);
            }
            _ => {
                replace_child(doc, old_children[index], &new.children[index], handlers);
            }
        }
    }
    for index in common..old_children.len() {
        remove_handlers(doc, old_children[index], handlers);
        doc.mutate().remove_node(old_children[index]);
    }
    for index in common..new.children.len() {
        let child = create_child(doc, &new.children[index], handlers);
        doc.mutate().append_children(node, &[child]);
    }
}

pub(crate) fn patch_tree(
    doc: &mut BaseDocument,
    body: NodeId,
    old: &Element,
    new: &Element,
    root: NodeId,
    handlers: &mut HashMap<NodeId, Handler>,
) -> NodeId {
    if old.tag != new.tag {
        let replacement = create_node(doc, new.clone(), handlers);
        doc.mutate().append_children(body, &[replacement]);
        remove_handlers(doc, root, handlers);
        doc.mutate().remove_node(root);
        return replacement;
    }
    patch_element(doc, old, new, root, handlers);
    root
}

fn collect_text(doc: &BaseDocument, node: NodeId, output: &mut Vec<String>) {
    let Some(current) = doc.get_node(node) else {
        return;
    };
    if let Some(text) = current.text_data() {
        output.push(text.content.clone());
    }
    for child in current.children.iter().copied() {
        collect_text(doc, child, output);
    }
}

fn text_of(doc: &BaseDocument, node: NodeId) -> String {
    let mut output = Vec::new();
    collect_text(doc, node, &mut output);
    output.join(" ")
}

fn input_text(handlers: &HashMap<NodeId, Handler>, value: &str) -> bool {
    for handler in handlers.values() {
        if let Handler::Input(callback) = handler {
            callback(value.to_string());
            return true;
        }
    }
    false
}

fn click_text(doc: &BaseDocument, handlers: &HashMap<NodeId, Handler>, needle: &str) -> bool {
    for (node, handler) in handlers {
        if let Handler::Click(callback) = handler {
            if text_of(doc, *node).contains(needle) {
                callback();
                return true;
            }
        }
    }
    false
}

struct Options {
    dump_text: bool,
    click_text: Vec<String>,
    input_text: Option<String>,
    screenshot: Option<String>,
    window: bool,
    width: u32,
    height: u32,
}

fn options() -> Options {
    let mut parsed = Options {
        dump_text: false,
        click_text: Vec::new(),
        input_text: None,
        screenshot: None,
        window: true,
        width: 1280,
        height: 800,
    };
    let args: Vec<String> = std::env::args().skip(1).collect();
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--dump-text" => parsed.dump_text = true,
            "--click-text" => {
                index += 1;
                if let Some(text) = args.get(index) {
                    parsed.click_text.push(text.clone());
                }
            }
            "--input-text" => {
                index += 1;
                parsed.input_text = args.get(index).cloned();
            }
            "--screenshot" => {
                index += 1;
                parsed.screenshot = args.get(index).cloned();
            }
            "--width" => {
                index += 1;
                parsed.width = args
                    .get(index)
                    .and_then(|value| value.parse().ok())
                    .unwrap_or(1280);
            }
            "--height" => {
                index += 1;
                parsed.height = args
                    .get(index)
                    .and_then(|value| value.parse().ok())
                    .unwrap_or(800);
            }
            "--window" => parsed.window = true,
            _ => {}
        }
        index += 1;
    }
    if parsed.dump_text
        || parsed.screenshot.is_some()
        || !parsed.click_text.is_empty()
        || parsed.input_text.is_some()
    {
        parsed.window = false;
    }
    parsed
}

pub(crate) fn settle(
    app: fn(&mut Context) -> Element,
    context: &mut Context,
    doc: &mut BaseDocument,
    body: NodeId,
    tree: &mut Element,
    root: &mut NodeId,
    handlers: &mut HashMap<NodeId, Handler>,
) {
    for _ in 0..8 {
        if !context.run_effects() {
            break;
        }
        context.begin_render();
        let next = app(context);
        context.finish_render();
        *root = patch_tree(doc, body, tree, &next, *root, handlers);
        *tree = next;
    }
}

pub fn run(app: fn(&mut Context) -> Element) {
    let options = options();
    if options.window {
        window::open(app, options.width, options.height);
        return;
    }
    let mut doc = document(
        "<style>html,body{margin:0;background:#ffffff}</style>",
        options.width,
        options.height,
    );
    let body = body_node(&doc).expect("document body");
    let mut context = Context::new();
    let mut handlers = HashMap::new();

    context.begin_render();
    let mut tree = app(&mut context);
    context.finish_render();
    let mut root = render(&mut doc, body, tree.clone(), &mut handlers);
    settle(
        app,
        &mut context,
        &mut doc,
        body,
        &mut tree,
        &mut root,
        &mut handlers,
    );

    for needle in &options.click_text {
        if click_text(&doc, &handlers, needle) && context.dirty.get() {
            context.begin_render();
            let next = app(&mut context);
            context.finish_render();
            root = patch_tree(&mut doc, body, &tree, &next, root, &mut handlers);
            tree = next;
            settle(
                app,
                &mut context,
                &mut doc,
                body,
                &mut tree,
                &mut root,
                &mut handlers,
            );
        }
    }
    if let Some(value) = &options.input_text {
        if input_text(&handlers, value) && context.dirty.get() {
            context.begin_render();
            let next = app(&mut context);
            context.finish_render();
            root = patch_tree(&mut doc, body, &tree, &next, root, &mut handlers);
            tree = next;
            settle(
                app,
                &mut context,
                &mut doc,
                body,
                &mut tree,
                &mut root,
                &mut handlers,
            );
        }
    }

    if options.dump_text || options.screenshot.is_none() {
        println!("{}", text_of(&doc, body));
    }

    if let Some(path) = options.screenshot {
        doc.resolve(0.0);
        let pixmap = paint_cpu(&mut doc, options.width as u16, options.height as u16);
        let png = encode_png(&pixmap).expect("png");
        fs::write(path, png).expect("write screenshot");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn effects_run_once_per_dependency_change() {
        let mut context = Context::new();
        context.begin_render();
        let signal = context.use_state(0i64);
        let update = signal.clone();
        context.use_effect(vec![], move || update.set(1), None);
        assert!(context.run_effects());
        assert_eq!(signal.get(), 1);

        context.begin_render();
        let _ = context.use_state(0i64);
        context.use_effect(vec![], || {}, None);
        assert!(!context.run_effects());
    }

    #[test]
    fn removing_a_keyed_row_drops_descendant_handlers() {
        let mut doc = document("<style></style>", 400, 200);
        let body = body_node(&doc).expect("body");
        let mut handlers = HashMap::new();
        let old = Element::new("div").child(Element::new("button").key("a").on_click(|| {}));
        let root = render(&mut doc, body, old.clone(), &mut handlers);
        let button = doc.get_node(root).unwrap().children[0];
        assert!(handlers.contains_key(&button));

        let new = Element::new("div").child(Element::new("span").key("b"));
        patch_tree(&mut doc, body, &old, &new, root, &mut handlers);
        assert!(!handlers.contains_key(&button));
    }

    #[test]
    fn keyed_children_keep_dom_identity_when_reordered() {
        let mut doc = document("<style></style>", 400, 200);
        let body = body_node(&doc).expect("body");
        let mut handlers = HashMap::new();
        let alpha = Element::new("span").key("a").text("A");
        let beta = Element::new("span").key("b").text("B");
        let old = Element::new("div").child(alpha.clone()).child(beta.clone());
        let root = render(&mut doc, body, old.clone(), &mut handlers);
        let children = doc.get_node(root).unwrap().children.clone();
        let alpha_id = children[0];
        let beta_id = children[1];

        let new = Element::new("div").child(beta).child(alpha);
        let root = patch_tree(&mut doc, body, &old, &new, root, &mut handlers);
        let children = doc.get_node(root).unwrap().children.clone();
        assert_eq!(children, vec![beta_id, alpha_id]);
        assert_eq!(text_of(&doc, children[0]), "B");
        assert_eq!(text_of(&doc, children[1]), "A");
    }

    #[test]
    fn child_if_only_builds_the_visible_branch() {
        let mut built = false;
        let element = Element::new("div").child_if(false, || {
            built = true;
            Element::new("span")
        });
        assert!(!built);
        assert!(element.children.is_empty());

        let chosen = std::cell::Cell::new(0);
        let element = Element::new("div").child_if_else(
            true,
            || {
                chosen.set(1);
                Element::new("span")
            },
            || {
                chosen.set(2);
                Element::new("i")
            },
        );
        assert_eq!(chosen.get(), 1);
        assert_eq!(element.children.len(), 1);
    }

    #[test]
    fn keyed_effect_runs_once_per_key_and_prunes() {
        let mut context = Context::new();
        context.begin_render();
        let signal = context.use_state_keyed("row:a".into(), 0i64);
        let update = signal.clone();
        context.use_effect_keyed("effect:a".into(), vec![], move || update.set(1), None);
        context.finish_render();
        assert!(context.run_effects());
        assert_eq!(signal.get(), 1);

        context.begin_render();
        let same = context.use_state_keyed("row:a".into(), 0i64);
        let update = same.clone();
        context.use_effect_keyed("effect:a".into(), vec![], move || update.set(2), None);
        context.finish_render();
        assert!(!context.run_effects());

        context.begin_render();
        context.finish_render();
        assert!(!context.keyed_effect_deps.borrow().contains_key("effect:a"));
    }

    #[test]
    fn effect_cleanup_runs_before_rerun_and_on_unmount() {
        let mut context = Context::new();
        let runs = Rc::new(Cell::new(0));
        let cleans = Rc::new(Cell::new(0));

        let run = runs.clone();
        let clean = cleans.clone();
        context.begin_render();
        context.use_effect(
            vec!["a".into()],
            move || run.set(run.get() + 1),
            Some(Box::new(move || clean.set(clean.get() + 1))),
        );
        context.finish_render();
        context.run_effects();
        assert_eq!(runs.get(), 1);
        assert_eq!(cleans.get(), 0);

        let run = runs.clone();
        let clean = cleans.clone();
        context.begin_render();
        context.use_effect(
            vec!["a".into()],
            move || run.set(run.get() + 1),
            Some(Box::new(move || clean.set(clean.get() + 1))),
        );
        context.finish_render();
        context.run_effects();
        assert_eq!(runs.get(), 1);
        assert_eq!(cleans.get(), 0);

        let run = runs.clone();
        let clean = cleans.clone();
        context.begin_render();
        context.use_effect(
            vec!["b".into()],
            move || run.set(run.get() + 1),
            Some(Box::new(move || clean.set(clean.get() + 1))),
        );
        context.finish_render();
        context.run_effects();
        assert_eq!(runs.get(), 2);
        assert_eq!(cleans.get(), 1);
    }

    #[test]
    fn keyed_effect_cleanup_runs_on_unmount() {
        let mut context = Context::new();
        let cleans = Rc::new(Cell::new(0));
        let clean = cleans.clone();
        context.begin_render();
        context.use_effect_keyed(
            "row:a".into(),
            vec![],
            || {},
            Some(Box::new(move || clean.set(clean.get() + 1))),
        );
        context.finish_render();
        context.run_effects();
        assert_eq!(cleans.get(), 0);

        context.begin_render();
        context.finish_render();
        context.run_effects();
        assert_eq!(cleans.get(), 1);
    }

    #[test]
    fn keyed_state_persists_and_prunes() {
        let mut context = Context::new();
        context.begin_render();
        let first = context.use_state_keyed("row:a".into(), 0i64);
        first.set(3);
        context.finish_render();

        context.begin_render();
        let same = context.use_state_keyed("row:a".into(), 99i64);
        assert_eq!(same.get(), 3);
        context.finish_render();

        context.begin_render();
        let _other = context.use_state_keyed("row:b".into(), 0i64);
        context.finish_render();
        assert!(!context.keyed_states.borrow().contains_key("row:a"));
    }

    #[test]
    fn state_slots_persist_and_mark_dirty() {
        let mut context = Context::new();
        context.begin_render();
        let signal = context.use_state(1i64);
        signal.set(2);
        assert!(context.dirty());

        context.begin_render();
        let same = context.use_state(99i64);
        assert_eq!(same.get(), 2);
        assert!(!context.dirty());
    }
}
