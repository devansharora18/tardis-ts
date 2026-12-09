// Text shaping and measurement. Both bundled fonts are loaded explicitly so a
// machine without system fonts still produces identical output.

use cosmic_text::{Attrs, Buffer, Family, FontSystem, Metrics, Shaping, Style, SwashCache, Weight};

use crate::scene::{ResolvedText, RichRun};

const REGULAR: &[u8] = include_bytes!("../assets/LiberationSans-Regular.ttf");
const BOLD: &[u8] = include_bytes!("../assets/LiberationSans-Bold.ttf");
const MONO_REGULAR: &[u8] = include_bytes!("../assets/JetBrainsMono-Regular.ttf");
const MONO_BOLD: &[u8] = include_bytes!("../assets/JetBrainsMono-Bold.ttf");
const SERIF: &[u8] = include_bytes!("../assets/LiberationSerif-Regular.ttf");
const SERIF_BOLD: &[u8] = include_bytes!("../assets/LiberationSerif-Bold.ttf");
const REGULAR_ITALIC: &[u8] = include_bytes!("../assets/LiberationSans-Italic.ttf");
const BOLD_ITALIC: &[u8] = include_bytes!("../assets/LiberationSans-BoldItalic.ttf");
const MONO_ITALIC: &[u8] = include_bytes!("../assets/JetBrainsMono-Italic.otf");
const MONO_BOLD_ITALIC: &[u8] = include_bytes!("../assets/JetBrainsMono-BoldItalic.otf");
const SERIF_ITALIC: &[u8] = include_bytes!("../assets/LiberationSerif-Italic.ttf");
const SERIF_BOLD_ITALIC: &[u8] = include_bytes!("../assets/LiberationSerif-BoldItalic.ttf");
const FAMILY: &str = "Liberation Sans";
const MONO_FAMILY: &str = "JetBrains Mono";
const SERIF_FAMILY: &str = "Liberation Serif";

#[derive(Clone, Copy)]
pub struct TextFace<'a> {
    pub weight: u16,
    pub family: Option<&'a str>,
    pub italic: bool,
}

pub struct TextEngine {
    pub font_system: FontSystem,
    pub swash_cache: SwashCache,
}

impl TextEngine {
    pub fn new() -> Self {
        let mut font_system = FontSystem::new();
        font_system.db_mut().load_font_data(REGULAR.to_vec());
        font_system.db_mut().load_font_data(BOLD.to_vec());
        font_system.db_mut().load_font_data(MONO_REGULAR.to_vec());
        font_system.db_mut().load_font_data(MONO_BOLD.to_vec());
        font_system.db_mut().load_font_data(SERIF.to_vec());
        font_system.db_mut().load_font_data(SERIF_BOLD.to_vec());
        font_system.db_mut().load_font_data(REGULAR_ITALIC.to_vec());
        font_system.db_mut().load_font_data(BOLD_ITALIC.to_vec());
        font_system.db_mut().load_font_data(MONO_ITALIC.to_vec());
        font_system
            .db_mut()
            .load_font_data(MONO_BOLD_ITALIC.to_vec());
        font_system.db_mut().load_font_data(SERIF_ITALIC.to_vec());
        font_system
            .db_mut()
            .load_font_data(SERIF_BOLD_ITALIC.to_vec());
        Self {
            font_system,
            swash_cache: SwashCache::new(),
        }
    }

    pub fn measure(
        &mut self,
        text: &str,
        style: &ResolvedText,
        max_width: Option<f32>,
    ) -> (f32, f32) {
        let size = style.size;
        let line_height = style.line_height;
        let weight = style.weight;
        let family = style.family.as_deref();
        let italic = style.italic;
        let mut buffer = Buffer::new(&mut self.font_system, Metrics::new(size, line_height));
        let limit = match style.white_space {
            crate::scene::WhiteSpace::NoWrap => None,
            crate::scene::WhiteSpace::Normal => max_width.filter(|width| *width > 0.0),
        };
        buffer.set_size(&mut self.font_system, limit, None);
        buffer.set_text(
            &mut self.font_system,
            text,
            attrs(weight, family, italic),
            Shaping::Advanced,
        );

        let mut width: f32 = 0.0;
        let mut height: f32 = line_height;
        for run in buffer.layout_runs() {
            width = width.max(run.line_w);
            height = height.max(run.line_top + run.line_height);
        }
        (width, height)
    }

    /// Measure a paragraph made of inline runs. Shaping happens once for the
    /// whole run list, so wrapping and line breaks behave like a single text
    /// node even when the styles change mid-line.
    pub fn measure_runs(
        &mut self,
        runs: &[RichRun],
        style: &ResolvedText,
        max_width: Option<f32>,
    ) -> (f32, f32) {
        let limit = match style.white_space {
            crate::scene::WhiteSpace::NoWrap => None,
            crate::scene::WhiteSpace::Normal => max_width.filter(|width| *width > 0.0),
        };
        let width = limit.unwrap_or(f32::MAX / 4.0);
        let buffer = self.buffer_runs(runs, style, width, 1.0);
        let mut measured_width: f32 = 0.0;
        let mut measured_height: f32 = style.line_height;
        for run in buffer.layout_runs() {
            measured_width = measured_width.max(run.line_w);
            measured_height = measured_height.max(run.line_top + run.line_height);
        }
        (measured_width, measured_height)
    }

    /// Build a shaped buffer for a rich text node. `scale` converts logical
    /// sizes to physical pixels for painting.
    pub fn buffer_runs(
        &mut self,
        runs: &[RichRun],
        style: &ResolvedText,
        width: f32,
        scale: f32,
    ) -> Buffer {
        let size = style.size * scale;
        let line_height = style.line_height * scale;
        let mut buffer = Buffer::new(&mut self.font_system, Metrics::new(size, line_height));
        buffer.set_size(&mut self.font_system, Some(width.max(1.0)), None);
        let default_attrs = attrs(style.weight, style.family.as_deref(), style.italic);
        let spans: Vec<(&str, Attrs)> = runs
            .iter()
            .map(|run| (run.text.as_str(), run_attrs(run, style, scale)))
            .collect();
        buffer.set_rich_text(
            &mut self.font_system,
            spans,
            default_attrs,
            Shaping::Advanced,
        );
        buffer
    }

    /// Truncate the first line to `max_width`, appending an ellipsis.
    pub fn ellipsize(
        &mut self,
        text: &str,
        size: f32,
        weight: u16,
        family: Option<&str>,
        italic: bool,
        max_width: f32,
    ) -> String {
        let line = text.lines().next().unwrap_or("");
        if max_width <= 0.0 {
            return String::new();
        }
        if self.line_width(line, size, weight, family, italic) <= max_width {
            return line.to_string();
        }
        let chars: Vec<char> = line.chars().collect();
        let mut low = 0usize;
        let mut high = chars.len();
        while low < high {
            let mid = (low + high).div_ceil(2);
            let mut candidate: String = chars[..mid].iter().collect();
            candidate.push('\u{2026}');
            if self.line_width(&candidate, size, weight, family, italic) <= max_width {
                low = mid;
            } else {
                high = mid - 1;
            }
        }
        let mut result: String = chars[..low].iter().collect();
        result.push('\u{2026}');
        result
    }

    fn line_width(
        &mut self,
        text: &str,
        size: f32,
        weight: u16,
        family: Option<&str>,
        italic: bool,
    ) -> f32 {
        let mut buffer = Buffer::new(&mut self.font_system, Metrics::new(size, size * 1.4));
        buffer.set_size(&mut self.font_system, Some(f32::MAX / 4.0), None);
        buffer.set_text(
            &mut self.font_system,
            text,
            attrs(weight, family, italic),
            Shaping::Advanced,
        );
        buffer
            .layout_runs()
            .map(|run| run.line_w)
            .fold(0.0, f32::max)
    }

    pub fn buffer(
        &mut self,
        text: &str,
        size: f32,
        line_height: f32,
        face: TextFace<'_>,
        width: f32,
    ) -> Buffer {
        let mut buffer = Buffer::new(&mut self.font_system, Metrics::new(size, line_height));
        buffer.set_size(&mut self.font_system, Some(width.max(1.0)), None);
        buffer.set_text(
            &mut self.font_system,
            text,
            attrs(face.weight, face.family, face.italic),
            Shaping::Advanced,
        );
        buffer
    }
}

impl Default for TextEngine {
    fn default() -> Self {
        Self::new()
    }
}

fn attrs(weight: u16, family: Option<&str>, italic: bool) -> Attrs<'static> {
    Attrs::new()
        .family(Family::Name(family_name(family)))
        .weight(if weight >= 600 {
            Weight::BOLD
        } else {
            Weight::NORMAL
        })
        .style(if italic { Style::Italic } else { Style::Normal })
}

fn family_name(family: Option<&str>) -> &'static str {
    match family {
        Some("monospace") | Some("JetBrains Mono") | Some("Courier New") => MONO_FAMILY,
        Some("serif") | Some("Liberation Serif") | Some("Georgia") | Some("Times New Roman") => {
            SERIF_FAMILY
        }
        _ => FAMILY,
    }
}

fn run_attrs(run: &RichRun, base: &ResolvedText, scale: f32) -> Attrs<'static> {
    let base_size = (base.size * scale).max(1.0);
    let size = (run.size.unwrap_or(base.size) * scale).max(1.0);
    let line_height = (base.line_height * scale * (size / base_size)).max(1.0);
    let weight = if run.bold.unwrap_or(base.weight >= 600) {
        Weight::BOLD
    } else {
        Weight::NORMAL
    };
    let italic = run.italic.unwrap_or(base.italic);
    Attrs::new()
        .family(Family::Name(family_name(
            run.family.as_deref().or(base.family.as_deref()),
        )))
        .weight(weight)
        .style(if italic { Style::Italic } else { Style::Normal })
        .metrics(Metrics::new(size, line_height))
}

pub fn caret_x(run: &cosmic_text::LayoutRun<'_>, local: usize) -> f32 {
    for glyph in run.glyphs {
        if local >= glyph.start && local <= glyph.end {
            if local >= glyph.end {
                return glyph.x + glyph.w;
            }
            return glyph.x;
        }
    }
    run.glyphs
        .last()
        .map(|glyph| glyph.x + glyph.w)
        .unwrap_or(0.0)
}

/// Concatenated text for offset mapping and hit testing.
pub fn rich_text(runs: &[RichRun]) -> String {
    let mut text = String::new();
    for run in runs {
        text.push_str(&run.text);
    }
    text
}

/// JS strings index UTF-16 code units; cosmic-text indexes UTF-8 bytes.
pub fn utf16_to_byte(text: &str, offset: usize) -> usize {
    let mut utf16 = 0;
    for (byte, ch) in text.char_indices() {
        if utf16 >= offset {
            return byte;
        }
        utf16 += ch.len_utf16();
        if utf16 > offset {
            return byte + ch.len_utf8();
        }
    }
    text.len()
}

pub fn byte_to_utf16(text: &str, byte: usize) -> usize {
    let mut utf16 = 0;
    for (index, ch) in text.char_indices() {
        if index >= byte {
            return utf16;
        }
        utf16 += ch.len_utf16();
    }
    utf16
}

/// Visual caret position for a byte offset, including wrapped lines. A
/// `LayoutRun` is one visual line, but its `line_i` is the original paragraph
/// line, so the glyph range decides which wrapped line owns the offset.
pub fn caret_point(
    buffer: &cosmic_text::Buffer,
    text: &str,
    byte: usize,
) -> Option<(f32, f32, f32)> {
    let lines = line_ranges(text);
    let mut fallback = None;
    for run in buffer.layout_runs() {
        let (start, end) = *lines.get(run.line_i)?;
        if byte < start || byte > end {
            continue;
        }
        let local = byte.saturating_sub(start);
        if run.glyphs.is_empty() {
            fallback = Some((0.0, run.line_top, run.line_height));
            continue;
        }
        let first = run.glyphs.first().map(|glyph| glyph.start).unwrap_or(0);
        let last = run.glyphs.last().map(|glyph| glyph.end).unwrap_or(0);
        if local >= first && local <= last {
            return Some((caret_x(&run, local), run.line_top, run.line_height));
        }
        fallback.get_or_insert((0.0, run.line_top, run.line_height));
    }
    fallback
}

/// Byte ranges for `\n`-separated lines.
pub fn line_ranges(text: &str) -> Vec<(usize, usize)> {
    let mut out = Vec::new();
    let mut start = 0;
    for (index, ch) in text.char_indices() {
        if ch == '\n' {
            out.push((start, index));
            start = index + 1;
        }
    }
    out.push((start, text.len()));
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scene::{Color, ResolvedText, RichRun, TextAlign, TextOverflow, WhiteSpace};

    fn base() -> ResolvedText {
        ResolvedText {
            size: 16.0,
            line_height: 24.0,
            weight: 400,
            italic: false,
            family: Some("Georgia".into()),
            color: Color::rgb(0x26, 0x26, 0x26),
            align: TextAlign::Left,
            overflow: TextOverflow::Clip,
            white_space: WhiteSpace::Normal,
        }
    }

    #[test]
    fn utf16_offsets_match_javascript_strings() {
        assert_eq!(utf16_to_byte("a😀b", 3), 5);
        assert_eq!(utf16_to_byte("a😀b", 1), 1);
        assert_eq!(byte_to_utf16("a😀b", 5), 3);
        assert_eq!(byte_to_utf16("a😀b", 1), 1);
    }

    #[test]
    fn line_ranges_split_on_newlines() {
        assert_eq!(line_ranges("one\ntwo\n"), vec![(0, 3), (4, 7), (8, 8)]);
    }

    #[test]
    fn rich_runs_measure_and_wrap_as_one_paragraph() {
        let mut engine = TextEngine::new();
        let runs = vec![
            RichRun {
                text: "Revenue closed at ".into(),
                bold: Some(true),
                italic: Some(false),
                underline: Some(false),
                family: None,
                size: None,
                color: None,
            },
            RichRun {
                text: "$24,196 for the quarter. Gross margin held at 38%.".into(),
                bold: Some(false),
                italic: Some(true),
                underline: Some(false),
                family: None,
                size: Some(18.0),
                color: Some("#185abd".into()),
            },
        ];
        let (width, height) = engine.measure_runs(&runs, &base(), Some(180.0));
        assert!(width > 0.0);
        assert!(height > 24.0, "the run should wrap to more than one line");
    }
}
