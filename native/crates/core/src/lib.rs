// Tardis native core: scene, patch decoding, flexbox layout, text, raster.

pub mod layout;
pub mod paint;
pub mod patch;
pub mod scene;
pub mod text;

pub use layout::{
    dump_scene, layout_scene, ComputedLayout, LayoutEngine, NodeDump, Rect, SceneDump,
};

pub use paint::{render, render_to_png, RenderOptions};
pub use patch::{apply_patch, ChangeSet, Op, Patch};
pub use scene::{Color, Node, NodeKind, Scene, Style};
pub use text::TextEngine;

#[derive(Debug, Clone, Copy, Default)]
pub struct ApplyTiming {
    pub patch_ms: f64,
    pub layout_ms: f64,
}

pub struct Engine {
    pub scene: Scene,
    pub text: TextEngine,
    pub layout: Option<ComputedLayout>,
    pub width: f32,
    pub height: f32,
    /// Device pixel ratio. Layout remains in logical pixels.
    pub scale: f32,
    layout_engine: LayoutEngine,
}

impl Engine {
    pub fn new(width: f32, height: f32) -> Self {
        Self {
            scene: Scene::new(),
            text: TextEngine::new(),
            layout: None,
            width,
            height,
            scale: 1.0,
            layout_engine: LayoutEngine::new(),
        }
    }

    pub fn apply(&mut self, patch: Patch) -> Result<(), String> {
        self.apply_timed(patch).map(|_| ())
    }

    /// Same as `apply`, with patch-decode/apply and layout timings. Used by the
    /// benchmark harness; the timing itself costs two `Instant` reads.
    pub fn apply_timed(&mut self, patch: Patch) -> Result<ApplyTiming, String> {
        let start = std::time::Instant::now();
        let changes = apply_patch(&mut self.scene, patch)?;
        let patch_ms = start.elapsed().as_secs_f64() * 1000.0;

        let start = std::time::Instant::now();
        self.layout = Some(self.layout_engine.layout(
            &self.scene,
            &mut self.text,
            self.width,
            self.height,
            &changes,
        )?);
        let layout_ms = start.elapsed().as_secs_f64() * 1000.0;
        Ok(ApplyTiming {
            patch_ms,
            layout_ms,
        })
    }

    pub fn apply_json(&mut self, json: &str) -> Result<(), String> {
        let patch: Patch =
            serde_json::from_str(json).map_err(|err| format!("patch decode: {err}"))?;
        self.apply(patch)
    }

    pub fn relayout(&mut self) -> Result<(), String> {
        self.layout_engine.invalidate();
        self.layout = Some(self.layout_engine.layout(
            &self.scene,
            &mut self.text,
            self.width,
            self.height,
            &ChangeSet {
                structural: true,
                ..Default::default()
            },
        )?);
        Ok(())
    }

    pub fn render_png(&mut self, path: &str) -> Result<(), String> {
        let Self {
            scene,
            text,
            layout,
            width,
            height,
            scale,
            ..
        } = self;
        let layout = layout
            .as_ref()
            .ok_or_else(|| "engine: layout not computed".to_string())?;
        render_to_png(
            scene,
            layout,
            text,
            path,
            &RenderOptions {
                width: *width as u32,
                height: *height as u32,
                scale: *scale,
                background: Color::rgb(0x0a, 0x0a, 0x0a),
            },
        )
    }

    pub fn set_image_rgba(
        &mut self,
        id: u32,
        width: u32,
        height: u32,
        pixels: Vec<u8>,
    ) -> Result<(), String> {
        let expected = width as usize * height as usize * 4;
        if pixels.len() != expected {
            return Err(format!(
                "image {id}: expected {expected} bytes, got {}",
                pixels.len()
            ));
        }
        let node = self
            .scene
            .nodes
            .get_mut(&id)
            .ok_or_else(|| format!("image {id}: node missing"))?;
        node.raw = Some(crate::scene::RawImage {
            width,
            height,
            pixels,
        });
        Ok(())
    }

    pub fn resize(&mut self, width: f32, height: f32) -> Result<(), String> {
        self.width = width;
        self.height = height;
        self.relayout()
    }

    pub fn set_scale(&mut self, scale: f32) {
        self.scale = if scale > 0.0 { scale } else { 1.0 };
    }

    pub fn render_argb(&mut self) -> Result<(Vec<u32>, u32, u32), String> {
        let Self {
            scene,
            text,
            layout,
            width,
            height,
            scale,
            ..
        } = self;
        let layout = layout
            .as_ref()
            .ok_or_else(|| "engine: layout not computed".to_string())?;
        let pixmap = render(
            scene,
            layout,
            text,
            &RenderOptions {
                width: *width as u32,
                height: *height as u32,
                scale: *scale,
                background: Color::rgb(0x0a, 0x0a, 0x0a),
            },
        )?;
        let mut pixels = Vec::with_capacity((pixmap.width() * pixmap.height()) as usize);
        for pixel in pixmap.pixels() {
            let alpha = pixel.alpha() as u32;
            let (r, g, b) = if alpha == 0 {
                (0, 0, 0)
            } else {
                (
                    (pixel.red() as u32 * 255).checked_div(alpha).unwrap_or(0),
                    (pixel.green() as u32 * 255).checked_div(alpha).unwrap_or(0),
                    (pixel.blue() as u32 * 255).checked_div(alpha).unwrap_or(0),
                )
            };
            pixels.push((r.min(255) << 16) | (g.min(255) << 8) | b.min(255));
        }
        Ok((pixels, pixmap.width(), pixmap.height()))
    }

    /// RGBA8 raster for GPU presentation.
    pub fn render_rgba(&mut self) -> Result<(Vec<u8>, u32, u32), String> {
        let (words, width, height) = self.render_argb()?;
        let mut pixels = Vec::with_capacity(words.len() * 4);
        for word in words {
            pixels.push(((word >> 16) & 0xff) as u8);
            pixels.push(((word >> 8) & 0xff) as u8);
            pixels.push((word & 0xff) as u8);
            pixels.push(255);
        }
        Ok((pixels, width, height))
    }

    pub fn hit_test(&self, x: f32, y: f32) -> Option<u32> {
        let layout = self.layout.as_ref()?;
        hit_node(&self.scene, layout, self.scene.root, x, y)
    }

    pub fn dump(&self) -> Result<SceneDump, String> {
        let layout = self
            .layout
            .as_ref()
            .ok_or_else(|| "engine: layout not computed".to_string())?;
        Ok(dump_scene(&self.scene, layout))
    }
}

fn hit_node(scene: &Scene, layout: &ComputedLayout, id: u32, x: f32, y: f32) -> Option<u32> {
    let node = scene.nodes.get(&id)?;
    if !node.style.display {
        return None;
    }
    let rect = layout.rects.get(&id)?;
    // A dynamic fragment is a transparent grouping node. Taffy gives it a
    // 0x0 rect while its children are laid out normally, so checking its
    // bounds would reject every hit inside `{items.map(...)}`.
    if id != scene.root
        && node.kind != NodeKind::Fragment
        && !(x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height)
    {
        return None;
    }
    for child in node.children.iter().rev() {
        if let Some(hit) = hit_node(scene, layout, *child, x, y) {
            return Some(hit);
        }
    }
    if node.kind == NodeKind::Fragment || !node.style.pointer_events {
        None
    } else {
        Some(id)
    }
}
