//! Shared full-stack renderer: Blitz DOM (html5ever + Stylo + Taffy + Parley)
//! and Vello. The `blitz-spike` bin owns fixtures/windows; this library is the
//! seam for the Node addon.

use anyrender::ImageRenderer;
use anyrender_vello_cpu::VelloCpuScenePainter;
use blitz_dom::{BaseDocument, DocumentConfig, NodeId, Point};
use blitz_html::HtmlDocument;
use blitz_traits::shell::{ColorScheme, Viewport};
use parley::fontique::{Blob, Collection, CollectionOptions, GenericFamily, SourceCache};
use parley::FontContext;
use taffy::style::{CoreStyle, Position};

#[cfg(feature = "node")]
use napi::bindgen_prelude::Buffer;
#[cfg(feature = "node")]
use napi_derive::napi;

const REGULAR: &[u8] = include_bytes!("../../../assets/LiberationSans-Regular.ttf");
const BOLD: &[u8] = include_bytes!("../../../assets/LiberationSans-Bold.ttf");

#[derive(Clone, Copy, Debug, Default)]
pub struct Scroll {
    pub window: f64,
    pub scroller: f64,
}

fn font_context() -> FontContext {
    let mut collection = Collection::new(CollectionOptions { system_fonts: false, ..Default::default() });
    let families = collection.register_fonts(Blob::from(REGULAR.to_vec()), None);
    collection.register_fonts(Blob::from(BOLD.to_vec()), None);
    if let Some((family, _)) = families.first() {
        collection.set_generic_families(GenericFamily::SansSerif, std::iter::once(*family));
    }
    FontContext { collection, source_cache: SourceCache::default() }
}

pub fn document(source: &str, width: u32, height: u32) -> BaseDocument {
    let mut doc = HtmlDocument::from_html(
        source,
        DocumentConfig {
            viewport: Some(Viewport::new(width, height, 1.0, ColorScheme::Light)),
            font_ctx: Some(font_context()),
            ..Default::default()
        },
    )
    .into_inner();
    doc.resolve(0.0);
    doc
}

pub fn find_class(doc: &BaseDocument, class: &str) -> Option<NodeId> {
    doc.tree()
        .iter()
        .find(|(_, node)| {
            node.element_data().is_some_and(|el| {
                el.classes.iter().any(|token| {
                    let token: &str = token.as_ref();
                    token == class
                })
            })
        })
        .map(|(id, _)| id)
}

pub fn apply_scroll(doc: &mut BaseDocument, scroll: Scroll) {
    if scroll.window > 0.0 {
        doc.set_viewport_scroll(Point { x: 0.0, y: scroll.window });
    }
    if scroll.scroller > 0.0 {
        if let Some(id) = find_class(doc, "scroller") {
            if let Some(node) = doc.get_node_mut(id) {
                node.scroll_offset_mut().y = scroll.scroller;
            }
        }
    }
    doc.resolve(0.0);
    apply_sticky(doc);
}

/// Blitz paints sticky boxes in flow; it has no sticky scroll pass yet. Clamp
/// each sticky box to its top inset (the fixture scrollports both start at 0)
/// by shifting both layout copies before paint.
pub fn apply_sticky(doc: &mut BaseDocument) {
    let ids: Vec<NodeId> = doc
        .tree()
        .iter()
        .filter(|(_, node)| {
            node.element_data().is_some()
                && node.try_stylo_element_data().and_then(|data| data.computed_styles()).is_some()
                && node.layout_style().position() == Position::Sticky
        })
        .map(|(id, _)| id)
        .collect();
    for id in ids {
        let inset = doc
            .get_node(id)
            .unwrap()
            .layout_style()
            .inset()
            .top
            .resolve_to_option(0.0, |_, _| 0.0)
            .unwrap_or(0.0) as f64;
        let Some(rect) = doc.get_client_bounding_rect(id) else {
            continue;
        };
        let delta = inset - rect.y;
        if delta <= 0.01 {
            continue;
        }
        if let Some(node) = doc.get_node_mut(id) {
            node.unrounded_layout_mut().location.y += delta as f32;
            node.final_layout_mut().location.y += delta as f32;
        }
    }
}

pub fn paint_cpu(doc: &mut BaseDocument, width: u16, height: u16) -> vello_cpu::Pixmap {
    let mut painter = VelloCpuScenePainter::new(width, height);
    blitz_paint::paint_scene(&mut painter, doc, 1.0, width as u32, height as u32, 0, 0);
    painter.finish()
}

pub fn encode_png(pixmap: &vello_cpu::Pixmap) -> Result<Vec<u8>, String> {
    let mut output = tiny_skia::Pixmap::new(pixmap.width() as u32, pixmap.height() as u32).ok_or("pixmap")?;
    output.data_mut().copy_from_slice(pixmap.data_as_u8_slice());
    output.encode_png().map_err(|err| format!("png: {err:?}"))
}

pub fn render_html_bytes(html: &str, width: u32, height: u32, scroll: Scroll) -> Result<Vec<u8>, String> {
    let mut doc = document(html, width, height);
    apply_scroll(&mut doc, scroll);
    let pixmap = paint_cpu(&mut doc, width as u16, height as u16);
    encode_png(&pixmap)
}

pub fn render_gpu_html_bytes(html: &str, width: u32, height: u32, scroll: Scroll) -> Result<Vec<u8>, String> {
    let mut doc = document(html, width, height);
    apply_scroll(&mut doc, scroll);
    let mut renderer = anyrender_vello::VelloImageRenderer::new(width, height);
    let mut buffer = Vec::new();
    renderer.render_to_vec(
        |painter| {
            blitz_paint::paint_scene(painter, &mut doc, 1.0, width, height, 0, 0);
        },
        &mut buffer,
    );
    let mut output = tiny_skia::Pixmap::new(width, height).ok_or("pixmap")?;
    output.data_mut().copy_from_slice(&buffer);
    output.encode_png().map_err(|err| format!("png: {err:?}"))
}

#[cfg(feature = "node")]
#[napi]
pub fn version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[cfg(feature = "node")]
#[napi(js_name = "renderHtml")]
pub fn render_html_node(html: String, width: Option<u32>, height: Option<u32>) -> napi::Result<Buffer> {
    render_html_bytes(&html, width.unwrap_or(1280), height.unwrap_or(800), Scroll::default())
        .map(|bytes| bytes.as_slice().into())
        .map_err(napi::Error::from_reason)
}

#[cfg(feature = "node")]
#[napi(js_name = "renderHtmlGpu")]
pub fn render_html_gpu_node(html: String, width: Option<u32>, height: Option<u32>) -> napi::Result<Buffer> {
    render_gpu_html_bytes(&html, width.unwrap_or(1280), height.unwrap_or(800), Scroll::default())
        .map(|bytes| bytes.as_slice().into())
        .map_err(napi::Error::from_reason)
}
