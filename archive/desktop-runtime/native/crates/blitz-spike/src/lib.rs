//! Shared full-stack renderer: Blitz DOM (html5ever + Stylo + Taffy + Parley)
//! and Vello. The `blitz-spike` bin owns fixtures/windows; this library is the
//! seam for the Node addon.

use std::sync::Arc;

use anyrender::{AntiAliasing, Glyph, ImageRenderer, PaintScene};
use anyrender_vello_cpu::VelloCpuScenePainter;
use blitz_dom::{BaseDocument, DocumentConfig, LocalName, NodeId, Point};
use blitz_html::HtmlDocument;
use blitz_traits::net::{Bytes, NetHandler, NetProvider, Request};
use blitz_traits::shell::{ColorScheme, ShellProvider, Viewport};
use kurbo::Affine;
use parley::fontique::{Blob, Collection, CollectionOptions, GenericFamily, SourceCache};
use parley::style::StyleProperty;
use parley::{FontContext, LayoutContext, PositionedLayoutItem};
use peniko::{Color, Fill};
use taffy::style::{CoreStyle, Position};

#[cfg(feature = "node")]
use napi::bindgen_prelude::Buffer;
#[cfg(feature = "node")]
use napi_derive::napi;
#[cfg(feature = "node")]
use blitz_dom::{ns, QualName};
#[cfg(feature = "node")]
mod window;
#[cfg(feature = "node")]
pub use window::NativeWindow;

const REGULAR: &[u8] = include_bytes!("../../../assets/LiberationSans-Regular.ttf");
const BOLD: &[u8] = include_bytes!("../../../assets/LiberationSans-Bold.ttf");
const MONO_REGULAR: &[u8] = include_bytes!("../../../assets/LiberationMono-Regular.ttf");
const MONO_BOLD: &[u8] = include_bytes!("../../../assets/LiberationMono-Bold.ttf");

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
    let mono_families = collection.register_fonts(Blob::from(MONO_REGULAR.to_vec()), None);
    collection.register_fonts(Blob::from(MONO_BOLD.to_vec()), None);
    if let Some((family, _)) = mono_families.first() {
        collection.set_generic_families(GenericFamily::Monospace, std::iter::once(*family));
    }
    FontContext { collection, source_cache: SourceCache::default() }
}

struct RuntimeNetProvider;

fn fetch_http(url: &str) -> Result<Vec<u8>, String> {
    let tls = ureq::tls::TlsConfig::builder()
        .provider(ureq::tls::TlsProvider::NativeTls)
        .build();
    let mut response = ureq::get(url)
        .config()
        .tls_config(tls)
        .timeout_global(Some(std::time::Duration::from_secs(10)))
        .build()
        .call()
        .map_err(|err| err.to_string())?;
    response.body_mut().read_to_vec().map_err(|err| err.to_string())
}

impl NetProvider for RuntimeNetProvider {
    fn fetch(&self, _doc_id: usize, request: Request, handler: Box<dyn NetHandler>) {
        let url = request.url;
        let resolved = url.to_string();
        match url.scheme() {
            "file" => {
                let result = url
                    .to_file_path()
                    .map_err(|_| "invalid file URL".to_string())
                    .and_then(|path| std::fs::read(path).map_err(|err| err.to_string()));
                match result {
                    Ok(bytes) => handler.bytes(resolved, Bytes::from(bytes)),
                    Err(err) => handler.error(resolved, err),
                }
            }
            "data" => {
                let result = data_url::DataUrl::process(url.as_str())
                    .map_err(|err| format!("data URL: {err:?}"))
                    .and_then(|data| {
                        data.decode_to_vec()
                            .map(|(bytes, _)| bytes)
                            .map_err(|err| format!("data URL: {err}"))
                    });
                match result {
                    Ok(bytes) => handler.bytes(resolved, Bytes::from(bytes)),
                    Err(err) => handler.error(resolved, err),
                }
            }
            "http" | "https" => {
                std::thread::spawn(move || match fetch_http(url.as_str()) {
                    Ok(bytes) => handler.bytes(resolved, Bytes::from(bytes)),
                    Err(err) => handler.error(resolved, err),
                });
            }
            scheme => handler.error(resolved, format!("unsupported URL scheme: {scheme}")),
        }
    }
}

pub fn document(source: &str, width: u32, height: u32) -> BaseDocument {
    document_with_shell(source, width, height, None)
}

pub fn document_with_shell(
    source: &str,
    width: u32,
    height: u32,
    shell_provider: Option<Arc<dyn ShellProvider>>,
) -> BaseDocument {
    let mut doc = HtmlDocument::from_html(
        source,
        DocumentConfig {
            viewport: Some(Viewport::new(width, height, 1.0, ColorScheme::Light)),
            base_url: Some("file:///".to_string()),
            net_provider: Some(Arc::new(RuntimeNetProvider)),
            shell_provider,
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

fn paint_placeholders(doc: &BaseDocument, painter: &mut VelloCpuScenePainter) {
    let mut targets = Vec::new();
    for (id, node) in doc.tree().iter() {
        let Some(element) = node.element_data() else {
            continue;
        };
        let tag: &str = element.name.local.as_ref();
        if tag != "input" && tag != "textarea" {
            continue;
        }
        let Some(input) = element.text_input_data() else {
            continue;
        };
        if !input.editor.raw_text().is_empty() {
            continue;
        }
        let Some(text) = element.attr(LocalName::from("placeholder")) else {
            continue;
        };
        if text.is_empty() {
            continue;
        }
        let Some(rect) = doc.get_client_bounding_rect(id) else {
            continue;
        };
        targets.push((rect, text.to_string()));
    }

    for (rect, text) in targets {
        let mut font_ctx = font_context();
        let mut layout_ctx: LayoutContext<()> = LayoutContext::new();
        let mut builder = layout_ctx.ranged_builder(&mut font_ctx, &text, 1.0, true);
        builder.push_default(StyleProperty::FontSize(13.0));
        let mut layout = builder.build(&text);
        layout.break_all_lines(None);

        let color = Color::from_rgba8(120, 120, 120, 255);
        let base_x = rect.x + 8.0;
        let base_y = rect.y + (rect.height - 13.0) / 2.0 + 11.0;
        let clip = kurbo::Rect::new(rect.x, rect.y, rect.x + rect.width, rect.y + rect.height);
        painter.push_layer(
            Fill::NonZero,
            peniko::BlendMode::default(),
            1.0,
            Affine::IDENTITY,
            &clip,
            None,
            None,
        );
        for line in layout.lines() {
            for item in line.items() {
                let PositionedLayoutItem::GlyphRun(glyph_run) = item else {
                    continue;
                };
                let run = glyph_run.run();
                let normalized: Vec<i16> = run.normalized_coords().iter().map(|coord| coord.to_bits()).collect();
                painter.draw_glyphs(
                    run.font(),
                    run.font_size(),
                    true,
                    &normalized,
                    kurbo::Vec2::ZERO,
                    Fill::NonZero,
                    anyrender::Paint::from(color),
                    1.0,
                    Affine::translate((base_x, base_y)),
                    None,
                    glyph_run.positioned_glyphs().map(|glyph| Glyph {
                        id: glyph.id as _,
                        x: glyph.x,
                        y: glyph.y,
                    }),
                    AntiAliasing::Enabled,
                );
            }
        }
        painter.pop_layer();
    }
}

pub fn paint_cpu(doc: &mut BaseDocument, width: u16, height: u16) -> vello_cpu::Pixmap {
    let mut painter = VelloCpuScenePainter::new(width, height);
    blitz_paint::paint_scene(&mut painter, doc, 1.0, width as u32, height as u32, 0, 0);
    paint_placeholders(doc, &mut painter);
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

/// A live Blitz document exposed to Node. The React reconciler will use these
/// element/text operations; for now they are directly testable from JS.
#[cfg(feature = "node")]
#[napi]
pub struct NativeDocument {
    doc: BaseDocument,
    body: NodeId,
    width: u32,
    height: u32,
}

#[cfg(feature = "node")]
#[napi]
impl NativeDocument {
    #[napi(constructor)]
    pub fn new(html: Option<String>, width: Option<u32>, height: Option<u32>) -> Self {
        let width = width.unwrap_or(1280);
        let height = height.unwrap_or(800);
        let doc = document(html.as_deref().unwrap_or(""), width, height);
        let body = doc
            .tree()
            .iter()
            .find(|(_, node)| {
                node.element_data().is_some_and(|element| {
                    let local: &str = element.name.local.as_ref();
                    local == "body"
                })
            })
            .map(|(id, _)| id)
            .or_else(|| doc.tree().iter().next().map(|(id, _)| id))
            .expect("document has a root");
        NativeDocument { doc, body, width, height }
    }

    #[napi]
    pub fn body(&self) -> u32 {
        self.body.as_u64() as u32
    }

    #[napi]
    pub fn create_element(&mut self, tag: String) -> u32 {
        let name = QualName::new(None, ns!(html), LocalName::from(tag.as_str()));
        let mut mutator = self.doc.mutate();
        mutator.create_element(name, Vec::new()).as_u64() as u32
    }

    #[napi]
    pub fn create_text(&mut self, text: String) -> u32 {
        self.doc.mutate().create_text_node(&text).as_u64() as u32
    }

    #[napi]
    pub fn append_child(&mut self, parent: u32, child: u32) {
        let parent = NodeId::from_u64(parent as u64);
        let child = NodeId::from_u64(child as u64);
        self.doc.mutate().append_children(parent, &[child]);
    }

    #[napi]
    pub fn insert_before(&mut self, parent: u32, child: u32, before: u32) {
        let _parent = NodeId::from_u64(parent as u64);
        let child = NodeId::from_u64(child as u64);
        let before = NodeId::from_u64(before as u64);
        self.doc.mutate().insert_nodes_before(before, &[child]);
    }

    #[napi]
    pub fn remove_child(&mut self, parent: u32, child: u32) {
        let _parent = NodeId::from_u64(parent as u64);
        let child = NodeId::from_u64(child as u64);
        self.doc.mutate().remove_node(child);
    }

    #[napi]
    pub fn set_attribute(&mut self, node: u32, name: String, value: String) {
        let node = NodeId::from_u64(node as u64);
        let name = QualName::new(None, ns!(), LocalName::from(name.as_str()));
        self.doc.mutate().set_attribute(node, name, &value);
    }

    #[napi]
    pub fn set_text(&mut self, node: u32, text: String) {
        let node = NodeId::from_u64(node as u64);
        let mut mutator = self.doc.mutate();
        let text_node = mutator.create_text_node(&text);
        mutator.append_children(node, &[text_node]);
    }

    #[napi]
    pub fn update_text(&mut self, node: u32, text: String) {
        let node = NodeId::from_u64(node as u64);
        self.doc.mutate().set_node_text(node, &text);
    }

    #[napi]
    pub fn remove_attribute(&mut self, node: u32, name: String) {
        let node = NodeId::from_u64(node as u64);
        let name = QualName::new(None, ns!(), LocalName::from(name.as_str()));
        self.doc.mutate().clear_attribute(node, name);
    }

    #[napi]
    pub fn clear(&mut self) {
        self.doc.mutate().remove_and_drop_all_children(self.body);
    }

    #[napi]
    pub fn parent(&self, node: u32) -> Option<u32> {
        let node = NodeId::from_u64(node as u64);
        self.doc.get_node(node).and_then(|node| node.parent).map(|id| id.as_u64() as u32)
    }

    #[napi]
    pub fn element_from_point(&mut self, x: f64, y: f64) -> Option<u32> {
        self.doc.resolve(0.0);
        self.doc.element_from_point(x as f32, y as f32).map(|id| id.as_u64() as u32)
    }

    #[napi]
    pub fn set_viewport_scroll(&mut self, y: f64) {
        self.doc.set_viewport_scroll(Point { x: 0.0, y });
        self.doc.resolve(0.0);
        apply_sticky(&mut self.doc);
    }

    #[napi]
    pub fn bounding_rect(&mut self, node: u32) -> Option<Vec<f64>> {
        self.doc.resolve(0.0);
        let node = NodeId::from_u64(node as u64);
        self.doc
            .get_client_bounding_rect(node)
            .map(|rect| vec![rect.x, rect.y, rect.width, rect.height])
    }

    #[napi]
    pub fn text_content(&self, node: u32) -> String {
        let node = NodeId::from_u64(node as u64);
        self.doc.get_node(node).map(|node| node.text_content()).unwrap_or_default()
    }

    #[napi]
    pub fn render_png(&mut self) -> napi::Result<Buffer> {
        self.doc.resolve(0.0);
        apply_sticky(&mut self.doc);
        let pixmap = paint_cpu(&mut self.doc, self.width as u16, self.height as u16);
        encode_png(&pixmap)
            .map(|bytes| bytes.as_slice().into())
            .map_err(napi::Error::from_reason)
    }
}
