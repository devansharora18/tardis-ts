// Patch decoding and application.
//
// A patch is applied to a clone first. If any op is invalid the original scene
// is untouched and the core reports the failure, matching protocol invariant 4.

use serde::Deserialize;
use serde_json::Value;

use crate::scene::{Color, Node, NodeKind, RichRun, RichSelection, Scene, Style};

#[derive(Debug, Deserialize)]
pub struct Patch {
    pub v: u8,
    pub frame: u64,
    pub ops: Vec<Op>,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Op {
    Create {
        id: u32,
        kind: String,
        #[serde(default)]
        tag: String,
        parent: u32,
        index: u32,
    },
    Destroy {
        id: u32,
    },
    Insert {
        id: u32,
        parent: u32,
        index: u32,
    },
    Style {
        id: u32,
        props: serde_json::Map<String, Value>,
    },
    A11y {
        id: u32,
        props: serde_json::Map<String, Value>,
    },
    Text {
        id: u32,
        value: String,
    },
    Runs {
        id: u32,
        runs: Vec<RichRun>,
    },
    Selection {
        id: u32,
        #[serde(default)]
        anchor: Option<usize>,
        #[serde(default)]
        caret: Option<usize>,
        #[serde(default)]
        focused: bool,
        #[serde(default)]
        selection_color: Option<String>,
        #[serde(default)]
        caret_color: Option<String>,
    },
    Image {
        id: u32,
        src: String,
        #[serde(default)]
        fit: Option<String>,
    },
    Scroll {
        id: u32,
        x: f32,
        y: f32,
    },
    Focus {
        id: Option<u32>,
    },
}

#[derive(Debug, Default, Clone)]
pub struct ChangeSet {
    /// A create/destroy/insert happened; the layout tree must be rebuilt.
    pub structural: bool,
    /// Nodes whose style changed.
    pub styled: Vec<u32>,
    /// Text nodes whose content changed.
    pub texted: Vec<u32>,
}

enum Prepared {
    Style(u32, Style),
    A11y(u32, serde_json::Map<String, Value>),
    Text(u32, String),
    Runs(u32, Vec<RichRun>),
    Selection(u32, Option<RichSelection>),
    Image(u32, String),
    Scroll(u32, f32, f32),
    Focus(Option<u32>),
}

pub fn apply_patch(scene: &mut Scene, patch: Patch) -> Result<ChangeSet, String> {
    if patch.v != 0 {
        return Err(format!("unsupported patch version {}", patch.v));
    }

    let structural = patch.ops.iter().any(|op| {
        matches!(
            op,
            Op::Create { .. } | Op::Destroy { .. } | Op::Insert { .. }
        )
    });

    if structural {
        // Structural patches keep the atomic clone path. They are rare after
        // mount; the common update path never clones the scene.
        let mut next = scene.clone();
        for op in patch.ops {
            apply_op(&mut next, op)?;
        }
        *scene = next;
        return Ok(ChangeSet {
            structural: true,
            ..Default::default()
        });
    }

    // Validate and parse everything first. If any op is invalid the scene is
    // untouched, matching the protocol's atomic-frame invariant.
    let mut prepared = Vec::with_capacity(patch.ops.len());
    for op in patch.ops {
        match op {
            Op::Style { id, props } => {
                let node = scene
                    .nodes
                    .get(&id)
                    .ok_or_else(|| format!("style: id {id} does not exist"))?;
                let mut style = node.style.clone();
                for (key, value) in &props {
                    style.set(key, value)?;
                }
                prepared.push(Prepared::Style(id, style));
            }
            Op::A11y { id, props } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("a11y: id {id} does not exist"));
                }
                prepared.push(Prepared::A11y(id, props));
            }
            Op::Text { id, value } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("text: id {id} does not exist"));
                }
                prepared.push(Prepared::Text(id, value));
            }
            Op::Runs { id, runs } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("runs: id {id} does not exist"));
                }
                prepared.push(Prepared::Runs(id, runs));
            }
            Op::Selection {
                id,
                anchor,
                caret,
                focused,
                selection_color,
                caret_color,
            } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("selection: id {id} does not exist"));
                }
                let selection = match (anchor, caret) {
                    (Some(anchor), Some(caret)) => Some(RichSelection {
                        anchor,
                        caret,
                        focused,
                        selection_color: selection_color.as_deref().and_then(Color::parse),
                        caret_color: caret_color.as_deref().and_then(Color::parse),
                    }),
                    _ => None,
                };
                prepared.push(Prepared::Selection(id, selection));
            }
            Op::Image { id, src, .. } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("image: id {id} does not exist"));
                }
                prepared.push(Prepared::Image(id, src));
            }
            Op::Scroll { id, x, y } => {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("scroll: id {id} does not exist"));
                }
                prepared.push(Prepared::Scroll(id, x, y));
            }
            Op::Focus { id } => {
                if let Some(id) = id {
                    if !scene.nodes.contains_key(&id) {
                        return Err(format!("focus: id {id} does not exist"));
                    }
                }
                prepared.push(Prepared::Focus(id));
            }
            Op::Create { id, .. } | Op::Destroy { id } | Op::Insert { id, .. } => {
                return Err(format!("structural op {id} in a non-structural patch"));
            }
        }
    }

    let mut changes = ChangeSet::default();
    for op in prepared {
        match op {
            Prepared::Style(id, style) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.style = style;
                    changes.styled.push(id);
                }
            }
            Prepared::A11y(id, props) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    for (key, value) in props {
                        if value.is_null() {
                            node.a11y.remove(&key);
                        } else {
                            node.a11y.insert(key, value);
                        }
                    }
                }
            }
            Prepared::Text(id, value) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.text = value;
                    changes.texted.push(id);
                }
            }
            Prepared::Runs(id, runs) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.runs = runs;
                    changes.texted.push(id);
                }
            }
            Prepared::Selection(id, selection) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.selection = selection;
                }
            }
            Prepared::Image(id, src) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.src = Some(src);
                }
            }
            Prepared::Scroll(id, x, y) => {
                if let Some(node) = scene.nodes.get_mut(&id) {
                    node.scroll = (x, y);
                }
            }
            Prepared::Focus(id) => {
                scene.focused = id;
            }
        }
    }
    Ok(changes)
}

fn apply_op(scene: &mut Scene, op: Op) -> Result<(), String> {
    match op {
        Op::Create {
            id,
            kind,
            tag,
            parent,
            index,
        } => {
            if scene.nodes.contains_key(&id) {
                return Err(format!("create: id {id} already exists"));
            }
            if id == 0 {
                return Err("create: id 0 is reserved for the root".to_string());
            }
            let node_kind =
                NodeKind::parse(&kind).ok_or_else(|| format!("create: unknown kind {kind}"))?;
            let parent_node = scene
                .nodes
                .get(&parent)
                .ok_or_else(|| format!("create: parent {parent} does not exist"))?;
            let at = (index as usize).min(parent_node.children.len());
            scene
                .nodes
                .get_mut(&parent)
                .expect("parent checked above")
                .children
                .insert(at, id);
            let mut node = Node::new(id, node_kind);
            node.tag = tag;
            node.parent = Some(parent);
            scene.nodes.insert(id, node);
        }
        Op::Destroy { id } => {
            if id == 0 {
                return Err("destroy: the root cannot be destroyed".to_string());
            }
            if !scene.nodes.contains_key(&id) {
                return Err(format!("destroy: id {id} does not exist"));
            }
            let parent = scene.nodes.get(&id).and_then(|node| node.parent);
            if let Some(parent_id) = parent {
                if let Some(parent_node) = scene.nodes.get_mut(&parent_id) {
                    parent_node.children.retain(|child| *child != id);
                }
            }
            let mut removed = scene.descendants(id);
            removed.push(id);
            for node_id in removed {
                scene.nodes.remove(&node_id);
            }
        }
        Op::Insert { id, parent, index } => {
            if id == 0 {
                return Err("insert: the root cannot be moved".to_string());
            }
            if !scene.nodes.contains_key(&id) {
                return Err(format!("insert: id {id} does not exist"));
            }
            if !scene.nodes.contains_key(&parent) {
                return Err(format!("insert: parent {parent} does not exist"));
            }
            if scene.descendants(id).contains(&parent) {
                return Err("insert: cannot move a node into its own subtree".to_string());
            }
            let old_parent = scene.nodes.get(&id).and_then(|node| node.parent);
            if let Some(old) = old_parent {
                if let Some(node) = scene.nodes.get_mut(&old) {
                    node.children.retain(|child| *child != id);
                }
            }
            let at = {
                let parent_node = scene.nodes.get(&parent).expect("parent checked above");
                (index as usize).min(parent_node.children.len())
            };
            scene
                .nodes
                .get_mut(&parent)
                .expect("parent checked above")
                .children
                .insert(at, id);
            if let Some(node) = scene.nodes.get_mut(&id) {
                node.parent = Some(parent);
            }
        }
        Op::Style { id, props } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("style: id {id} does not exist"))?;
            let mut style = node.style.clone();
            for (key, value) in props {
                style.set(&key, &value)?;
            }
            node.style = style;
        }
        Op::A11y { id, props } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("a11y: id {id} does not exist"))?;
            for (key, value) in props {
                if value.is_null() {
                    node.a11y.remove(&key);
                } else {
                    node.a11y.insert(key, value);
                }
            }
        }
        Op::Text { id, value } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("text: id {id} does not exist"))?;
            node.text = value;
        }
        Op::Runs { id, runs } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("runs: id {id} does not exist"))?;
            node.runs = runs;
        }
        Op::Selection {
            id,
            anchor,
            caret,
            focused,
            selection_color,
            caret_color,
        } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("selection: id {id} does not exist"))?;
            node.selection = match (anchor, caret) {
                (Some(anchor), Some(caret)) => Some(RichSelection {
                    anchor,
                    caret,
                    focused,
                    selection_color: selection_color.as_deref().and_then(Color::parse),
                    caret_color: caret_color.as_deref().and_then(Color::parse),
                }),
                _ => None,
            };
        }
        Op::Image { id, src, .. } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("image: id {id} does not exist"))?;
            node.src = Some(src);
        }
        Op::Scroll { id, x, y } => {
            let node = scene
                .nodes
                .get_mut(&id)
                .ok_or_else(|| format!("scroll: id {id} does not exist"))?;
            node.scroll = (x, y);
        }
        Op::Focus { id } => {
            if let Some(id) = id {
                if !scene.nodes.contains_key(&id) {
                    return Err(format!("focus: id {id} does not exist"));
                }
            }
            scene.focused = id;
        }
    }
    Ok(())
}
