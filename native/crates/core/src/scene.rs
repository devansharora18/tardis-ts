// Scene graph and typed styles.
//
// The JS runtime sends string-keyed patches; this module is the only place
// those keys are parsed. Unknown keys are ignored so a newer runtime can talk
// to an older core without crashing.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NodeKind {
    View,
    Text,
    #[serde(rename = "richText")]
    RichText,
    Image,
    Scroll,
    Fragment,
}

impl NodeKind {
    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "view" => Some(Self::View),
            "text" => Some(Self::Text),
            "richText" => Some(Self::RichText),
            "image" => Some(Self::Image),
            "scroll" => Some(Self::Scroll),
            "fragment" => Some(Self::Fragment),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::View => "view",
            Self::Text => "text",
            Self::RichText => "richText",
            Self::Image => "image",
            Self::Scroll => "scroll",
            Self::Fragment => "fragment",
        }
    }
}

/// One styled span inside a rich text node. Offsets are implicit: runs are
/// concatenated in order, so byte ranges line up with the shaped buffer.
#[derive(Debug, Clone, Deserialize)]
pub struct RichRun {
    pub text: String,
    #[serde(default)]
    pub bold: Option<bool>,
    #[serde(default)]
    pub italic: Option<bool>,
    #[serde(default)]
    pub underline: Option<bool>,
    #[serde(default)]
    pub family: Option<String>,
    #[serde(default)]
    pub size: Option<f32>,
    #[serde(default)]
    pub color: Option<String>,
}

/// Caret and anchor offsets are UTF-16 code units, matching JavaScript
/// strings. Painting converts them to bytes when it walks the shaped buffer.
#[derive(Debug, Clone)]
pub struct RichSelection {
    pub anchor: usize,
    pub caret: usize,
    pub focused: bool,
    pub selection_color: Option<Color>,
    pub caret_color: Option<Color>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Color {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub a: u8,
}

impl Color {
    pub const fn rgb(r: u8, g: u8, b: u8) -> Self {
        Self { r, g, b, a: 255 }
    }

    pub fn parse(value: &str) -> Option<Self> {
        if value == "transparent" {
            return Some(Self {
                r: 0,
                g: 0,
                b: 0,
                a: 0,
            });
        }
        let hex = value.strip_prefix('#')?;
        match hex.len() {
            3 => {
                let r = u8::from_str_radix(&hex[0..1], 16).ok()? * 17;
                let g = u8::from_str_radix(&hex[1..2], 16).ok()? * 17;
                let b = u8::from_str_radix(&hex[2..3], 16).ok()? * 17;
                Some(Self::rgb(r, g, b))
            }
            6 => {
                let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
                let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
                let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
                Some(Self::rgb(r, g, b))
            }
            8 => {
                let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
                let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
                let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
                let a = u8::from_str_radix(&hex[6..8], 16).ok()?;
                Some(Self { r, g, b, a })
            }
            _ => None,
        }
    }

    pub fn with_opacity(self, opacity: f32) -> Self {
        Self {
            a: ((self.a as f32) * opacity.clamp(0.0, 1.0)) as u8,
            ..self
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum FlexDirection {
    #[default]
    Column,
    Row,
    ColumnReverse,
    RowReverse,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum JustifyContent {
    #[default]
    Start,
    End,
    Center,
    SpaceBetween,
    SpaceAround,
    SpaceEvenly,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum AlignItems {
    #[default]
    Stretch,
    Start,
    End,
    Center,
    Baseline,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum FlexWrap {
    #[default]
    NoWrap,
    Wrap,
    WrapReverse,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum Position {
    #[default]
    Relative,
    Absolute,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum WhiteSpace {
    #[default]
    Normal,
    NoWrap,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum TextOverflow {
    #[default]
    Clip,
    Ellipsis,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum TextAlign {
    #[default]
    Left,
    Center,
    Right,
}

#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Edges {
    pub top: f32,
    pub right: f32,
    pub bottom: f32,
    pub left: f32,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Style {
    pub display: bool,
    pub width: Option<f32>,
    pub height: Option<f32>,
    pub min_width: Option<f32>,
    pub max_width: Option<f32>,
    pub min_height: Option<f32>,
    pub max_height: Option<f32>,
    pub padding: Edges,
    pub margin: Edges,
    pub flex_direction: FlexDirection,
    pub justify_content: JustifyContent,
    pub align_items: AlignItems,
    pub align_self: Option<AlignItems>,
    pub gap: f32,
    pub flex_grow: f32,
    pub flex_shrink: f32,
    pub flex_basis: Option<f32>,
    pub flex_wrap: FlexWrap,
    pub position: Position,
    pub inset: Edges,
    pub background: Option<Color>,
    pub border_radius: f32,
    pub border_width: f32,
    pub border_color: Option<Color>,
    pub opacity: f32,
    pub pointer_events: bool,
    pub overflow_hidden: bool,
    pub font_size: Option<f32>,
    pub font_weight: Option<u16>,
    pub font_style: Option<String>,
    pub font_family: Option<String>,
    pub color: Option<Color>,
    pub line_height: Option<f32>,
    pub text_align: TextAlign,
    pub text_overflow: TextOverflow,
    pub white_space: WhiteSpace,
}

impl Default for Style {
    fn default() -> Self {
        Self {
            display: true,
            width: None,
            height: None,
            min_width: None,
            max_width: None,
            min_height: None,
            max_height: None,
            padding: Edges::default(),
            margin: Edges::default(),
            flex_direction: FlexDirection::Column,
            justify_content: JustifyContent::Start,
            align_items: AlignItems::Stretch,
            align_self: None,
            gap: 0.0,
            flex_grow: 0.0,
            flex_shrink: 1.0,
            flex_basis: None,
            flex_wrap: FlexWrap::NoWrap,
            position: Position::Relative,
            inset: Edges::default(),
            background: None,
            border_radius: 0.0,
            border_width: 0.0,
            border_color: None,
            opacity: 1.0,
            pointer_events: true,
            overflow_hidden: false,
            font_size: None,
            font_weight: None,
            font_style: None,
            font_family: None,
            color: None,
            line_height: None,
            text_align: TextAlign::Left,
            text_overflow: TextOverflow::Clip,
            white_space: WhiteSpace::Normal,
        }
    }
}

impl Style {
    pub fn set(&mut self, key: &str, value: &Value) -> Result<(), String> {
        let number = || value.as_f64().map(|v| v as f32);
        let string = || value.as_str();
        let clear = value.is_null();

        match key {
            "width" => self.width = number(),
            "height" => self.height = number(),
            "minWidth" => self.min_width = number(),
            "maxWidth" => self.max_width = number(),
            "minHeight" => self.min_height = number(),
            "maxHeight" => self.max_height = number(),
            "padding" => {
                if clear {
                    self.padding = Edges::default();
                } else {
                    let v = number().ok_or_else(|| "padding must be a number".to_string())?;
                    let v = v.max(0.0);
                    self.padding = Edges {
                        top: v,
                        right: v,
                        bottom: v,
                        left: v,
                    };
                }
            }
            "paddingTop" => set_edge(&mut self.padding.top, value, clear, false)?,
            "paddingRight" => set_edge(&mut self.padding.right, value, clear, false)?,
            "paddingBottom" => set_edge(&mut self.padding.bottom, value, clear, false)?,
            "paddingLeft" => set_edge(&mut self.padding.left, value, clear, false)?,
            "margin" => {
                if clear {
                    self.margin = Edges::default();
                } else {
                    let v = number().ok_or_else(|| "margin must be a number".to_string())?;
                    self.margin = Edges {
                        top: v,
                        right: v,
                        bottom: v,
                        left: v,
                    };
                }
            }
            "marginTop" => set_signed_edge(&mut self.margin.top, value, clear)?,
            "marginRight" => set_signed_edge(&mut self.margin.right, value, clear)?,
            "marginBottom" => set_signed_edge(&mut self.margin.bottom, value, clear)?,
            "marginLeft" => set_signed_edge(&mut self.margin.left, value, clear)?,
            "flexDirection" => {
                self.flex_direction = match string() {
                    Some("row") => FlexDirection::Row,
                    Some("row-reverse") => FlexDirection::RowReverse,
                    Some("column-reverse") => FlexDirection::ColumnReverse,
                    Some("column") | None => FlexDirection::Column,
                    Some(other) => return Err(format!("unknown flexDirection: {other}")),
                }
            }
            "justifyContent" => {
                self.justify_content = match string() {
                    Some("flex-start") | Some("start") | None => JustifyContent::Start,
                    Some("flex-end") | Some("end") => JustifyContent::End,
                    Some("center") => JustifyContent::Center,
                    Some("space-between") => JustifyContent::SpaceBetween,
                    Some("space-around") => JustifyContent::SpaceAround,
                    Some("space-evenly") => JustifyContent::SpaceEvenly,
                    Some(other) => return Err(format!("unknown justifyContent: {other}")),
                }
            }
            "alignItems" => {
                self.align_items = match string() {
                    Some("stretch") | None => AlignItems::Stretch,
                    Some("flex-start") | Some("start") => AlignItems::Start,
                    Some("flex-end") | Some("end") => AlignItems::End,
                    Some("center") => AlignItems::Center,
                    Some("baseline") => AlignItems::Baseline,
                    Some(other) => return Err(format!("unknown alignItems: {other}")),
                }
            }
            "alignSelf" => {
                self.align_self = Some(match string() {
                    Some("stretch") | None => AlignItems::Stretch,
                    Some("flex-start") | Some("start") => AlignItems::Start,
                    Some("flex-end") | Some("end") => AlignItems::End,
                    Some("center") => AlignItems::Center,
                    Some("baseline") => AlignItems::Baseline,
                    Some(other) => return Err(format!("unknown alignSelf: {other}")),
                })
            }
            "gap" => self.gap = number().unwrap_or(0.0).max(0.0),
            "flexGrow" => self.flex_grow = number().unwrap_or(0.0).max(0.0),
            "flexShrink" => self.flex_shrink = number().unwrap_or(1.0).max(0.0),
            "flexBasis" => self.flex_basis = number().filter(|value| *value >= 0.0),
            "flexWrap" => {
                self.flex_wrap = match string() {
                    Some("wrap") => FlexWrap::Wrap,
                    Some("wrap-reverse") => FlexWrap::WrapReverse,
                    Some("nowrap") | None => FlexWrap::NoWrap,
                    Some(other) => return Err(format!("unknown flexWrap: {other}")),
                }
            }
            "backgroundColor" => {
                self.background = if clear {
                    None
                } else {
                    Some(
                        Color::parse(string().ok_or("backgroundColor must be a string")?)
                            .ok_or_else(|| "invalid backgroundColor".to_string())?,
                    )
                }
            }
            "color" => {
                self.color = if clear {
                    None
                } else {
                    Some(
                        Color::parse(string().ok_or("color must be a string")?)
                            .ok_or_else(|| "invalid color".to_string())?,
                    )
                }
            }
            "borderRadius" => self.border_radius = number().unwrap_or(0.0).max(0.0),
            "borderWidth" => self.border_width = number().unwrap_or(0.0).max(0.0),
            "borderColor" => {
                self.border_color = if clear {
                    None
                } else {
                    Some(
                        Color::parse(string().ok_or("borderColor must be a string")?)
                            .ok_or_else(|| "invalid borderColor".to_string())?,
                    )
                }
            }
            "opacity" => self.opacity = number().unwrap_or(1.0).clamp(0.0, 1.0),
            "pointerEvents" => {
                self.pointer_events = string().map(|value| value != "none").unwrap_or(true)
            }
            "overflow" => {
                self.overflow_hidden =
                    matches!(string(), Some("hidden") | Some("scroll") | Some("auto"))
            }
            "fontSize" => self.font_size = number().filter(|v| *v > 0.0),
            "fontWeight" => self.font_weight = number().map(|v| v as u16),
            "fontStyle" => self.font_style = string().map(|value| value.to_string()),
            "fontFamily" => self.font_family = string().map(str::to_string),
            "lineHeight" => self.line_height = number().filter(|v| *v > 0.0),
            "textAlign" => {
                self.text_align = match string() {
                    Some("center") => TextAlign::Center,
                    Some("right") => TextAlign::Right,
                    Some("left") | None => TextAlign::Left,
                    Some(other) => return Err(format!("unknown textAlign: {other}")),
                }
            }
            "whiteSpace" => {
                self.white_space = match string() {
                    Some("nowrap") => WhiteSpace::NoWrap,
                    Some("normal") | None => WhiteSpace::Normal,
                    Some(other) => return Err(format!("unknown whiteSpace: {other}")),
                }
            }
            "textOverflow" => {
                self.text_overflow = match string() {
                    Some("ellipsis") => TextOverflow::Ellipsis,
                    Some("clip") | None => TextOverflow::Clip,
                    Some(other) => return Err(format!("unknown textOverflow: {other}")),
                }
            }
            "display" => self.display = !matches!(string(), Some("none")),
            "position" => {
                self.position = match string() {
                    Some("absolute") => Position::Absolute,
                    Some("relative") | None => Position::Relative,
                    Some(other) => return Err(format!("unknown position: {other}")),
                }
            }
            "top" => set_signed_edge(&mut self.inset.top, value, clear)?,
            "right" => set_signed_edge(&mut self.inset.right, value, clear)?,
            "bottom" => set_signed_edge(&mut self.inset.bottom, value, clear)?,
            "left" => set_signed_edge(&mut self.inset.left, value, clear)?,
            _ => {}
        }
        Ok(())
    }
}

fn set_edge(target: &mut f32, value: &Value, clear: bool, signed: bool) -> Result<(), String> {
    if clear {
        *target = 0.0;
        return Ok(());
    }
    let n = value
        .as_f64()
        .map(|v| v as f32)
        .ok_or_else(|| "edge must be a number".to_string())?;
    *target = if signed { n } else { n.max(0.0) };
    Ok(())
}

fn set_signed_edge(target: &mut f32, value: &Value, clear: bool) -> Result<(), String> {
    set_edge(target, value, clear, true)
}

#[derive(Debug, Clone)]
pub struct RawImage {
    pub width: u32,
    pub height: u32,
    pub pixels: Vec<u8>,
}

#[derive(Debug, Clone)]
pub struct Node {
    pub id: u32,
    pub kind: NodeKind,
    /// Source tag (`button`, `h1`, `div`, ...) for semantics and accessibility.
    pub tag: String,
    pub parent: Option<u32>,
    pub children: Vec<u32>,
    pub style: Style,
    pub text: String,
    pub runs: Vec<RichRun>,
    pub selection: Option<RichSelection>,
    pub src: Option<String>,
    pub raw: Option<RawImage>,
    pub scroll: (f32, f32),
    /// Accessibility attributes from the JS runtime. Stored for a future
    /// accesskit tree; the v0 renderer does not read them.
    pub a11y: serde_json::Map<String, Value>,
}

impl Node {
    pub fn new(id: u32, kind: NodeKind) -> Self {
        Self {
            id,
            kind,
            tag: String::new(),
            parent: None,
            children: Vec::new(),
            style: Style::default(),
            text: String::new(),
            runs: Vec::new(),
            selection: None,
            src: None,
            raw: None,
            scroll: (0.0, 0.0),
            a11y: serde_json::Map::new(),
        }
    }
}

#[derive(Debug, Clone)]
pub struct Scene {
    pub nodes: HashMap<u32, Node>,
    pub root: u32,
    /// Scene node that owns keyboard focus, if any.
    pub focused: Option<u32>,
}

/// Text properties after walking the ancestor chain. Layout measures and paint
/// shapes from the same resolved values, so a caret placed after a span matches
/// the glyphs drawn inside it.
#[derive(Debug, Clone)]
pub struct ResolvedText {
    pub size: f32,
    pub line_height: f32,
    pub weight: u16,
    pub italic: bool,
    pub family: Option<String>,
    pub color: Color,
    pub align: TextAlign,
    pub overflow: TextOverflow,
    pub white_space: WhiteSpace,
}

impl Default for Scene {
    fn default() -> Self {
        Self::new()
    }
}

impl Scene {
    pub fn new() -> Self {
        let root = Node::new(0, NodeKind::Fragment);
        let mut nodes = HashMap::new();
        nodes.insert(0, root);
        Self {
            nodes,
            root: 0,
            focused: None,
        }
    }

    pub fn node(&self, id: u32) -> Option<&Node> {
        self.nodes.get(&id)
    }

    pub fn resolved_text(&self, id: u32) -> ResolvedText {
        let mut chain = Vec::new();
        let mut current = Some(id);
        while let Some(id) = current {
            chain.push(id);
            current = self.nodes.get(&id).and_then(|node| node.parent);
        }
        chain.reverse();

        let mut style = ResolvedText {
            size: 16.0,
            line_height: 16.0 * 1.14,
            weight: 400,
            italic: false,
            family: None,
            color: Color::rgb(0xed, 0xed, 0xed),
            align: TextAlign::Left,
            overflow: TextOverflow::Clip,
            white_space: WhiteSpace::Normal,
        };
        for id in chain {
            let Some(node) = self.nodes.get(&id) else {
                continue;
            };
            if let Some(size) = node.style.font_size {
                style.size = size;
                style.line_height = node.style.line_height.unwrap_or(size * 1.14);
            }
            if let Some(line_height) = node.style.line_height {
                style.line_height = line_height;
            }
            if let Some(weight) = node.style.font_weight {
                style.weight = weight;
            }
            if node.style.font_style.as_deref() == Some("italic") {
                style.italic = true;
            }
            if let Some(family) = &node.style.font_family {
                style.family = Some(family.clone());
            }
            if let Some(color) = node.style.color {
                style.color = color;
            }
            style.overflow = node.style.text_overflow;
            style.white_space = node.style.white_space;
            style.align = node.style.text_align;
        }
        style
    }

    pub fn node_mut(&mut self, id: u32) -> Option<&mut Node> {
        self.nodes.get_mut(&id)
    }

    pub fn descendants(&self, id: u32) -> Vec<u32> {
        let mut out = Vec::new();
        let mut stack = vec![id];
        while let Some(current) = stack.pop() {
            if let Some(node) = self.nodes.get(&current) {
                for child in &node.children {
                    out.push(*child);
                    stack.push(*child);
                }
            }
        }
        out
    }
}
