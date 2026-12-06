//! M0 full-stack renderer: Blitz DOM (html5ever + Stylo + Taffy + Parley) and
//! Vello CPU paint, presented through winit + softbuffer. This renders the real
//! `fixtures/css/*.html` files, including their `<style>` blocks, rather than
//! the hand-written rule table in `dom-spike`.

use std::num::NonZeroU32;
use std::path::PathBuf;
use std::sync::Arc;

use anyrender::{ImageRenderer, WindowRenderer};
use anyrender_vello_cpu::VelloCpuWindowRenderer;
use blitz_dom::{BaseDocument, Point};
use blitz_shell::{BlitzApplication, BlitzShellProxy, WindowConfig};
use blitz_spike::{apply_scroll, apply_sticky, document, paint_cpu, Scroll};
use blitz_traits::shell::{ColorScheme, Viewport};
use raw_window_handle::{DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, WindowHandle};
use winit::dpi::LogicalSize;
use winit::event::{Event, MouseScrollDelta, WindowEvent};
use winit::event_loop::ControlFlow;
use winit::window::WindowBuilder;

const WIDTH: u16 = 1280;
const HEIGHT: u16 = 800;

#[derive(Clone, Copy)]
struct Fixture {
    name: &'static str,
    window_scroll: f64,
    scroller_scroll: f64,
}

const FIXTURES: [Fixture; 9] = [
    Fixture { name: "transform-translate", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "fixed-overlay", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "grid-basic", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "grid-span", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "sticky-top", window_scroll: 200.0, scroller_scroll: 0.0 },
    Fixture { name: "sticky-in-transform", window_scroll: 0.0, scroller_scroll: 120.0 },
    Fixture { name: "transform-nested", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "transform-rotate-hit", window_scroll: 0.0, scroller_scroll: 0.0 },
    Fixture { name: "interactive", window_scroll: 0.0, scroller_scroll: 0.0 },
];

fn scroll_for(fixture: Fixture) -> Scroll {
    Scroll { window: fixture.window_scroll, scroller: fixture.scroller_scroll }
}

fn fixture_path(name: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../../../fixtures/css")
        .join(format!("{name}.html"))
}

fn serialize_boxes(doc: &BaseDocument) -> String {
    let mut boxes = Vec::new();
    for (id, node) in doc.tree().iter() {
        let Some(element) = node.element_data() else {
            continue;
        };
        let class = element.classes.iter().map(|token| token.to_string()).collect::<Vec<_>>().join(" ");
        if class.is_empty() && !matches!(element.name.local.as_ref(), "body" | "html") {
            continue;
        }
        let Some(rect) = doc.get_client_bounding_rect(id) else {
            continue;
        };
        let label = if class.is_empty() { element.name.local.to_string() } else { class };
        boxes.push(format!(
            "{{\"label\":\"{}\",\"x\":{:.2},\"y\":{:.2},\"w\":{:.2},\"h\":{:.2}}}",
            label.replace('"', ""),
            rect.x,
            rect.y,
            rect.width,
            rect.height
        ));
    }
    format!("{{\"boxes\":[{}]}}", boxes.join(","))
}

fn paint_doc_size(doc: &mut BaseDocument, width: u16, height: u16) -> vello_cpu::Pixmap {
    paint_cpu(doc, width, height)
}

fn paint_doc(doc: &mut BaseDocument) -> vello_cpu::Pixmap {
    paint_cpu(doc, WIDTH, HEIGHT)
}

fn render_doc(doc: &mut BaseDocument, path: &str) {
    let pixmap = paint_doc(doc);
    let mut output = tiny_skia::Pixmap::new(WIDTH as u32, HEIGHT as u32).expect("pixmap");
    output.data_mut().copy_from_slice(pixmap.data_as_u8_slice());
    output.save_png(path).expect("write png");
    println!("{}", serialize_boxes(doc));
    println!("wrote {path}");
}

fn render_fixture(fixture: Fixture, path: &str) {
    let source = std::fs::read_to_string(fixture_path(fixture.name)).expect("read fixture");
    let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
    apply_scroll(&mut doc, scroll_for(fixture));
    render_doc(&mut doc, path);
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

fn present<D, W>(surface: &mut softbuffer::Surface<D, W>, pixmap: &vello_cpu::Pixmap) -> Result<(), String>
where
    D: HasDisplayHandle,
    W: HasWindowHandle,
{
    let width = NonZeroU32::new(pixmap.width() as u32).ok_or("zero-width window")?;
    let height = NonZeroU32::new(pixmap.height() as u32).ok_or("zero-height window")?;
    surface.resize(width, height).map_err(|err| format!("surface resize: {err}"))?;
    let mut buffer = surface.buffer_mut().map_err(|err| format!("surface buffer: {err}"))?;
    for (dst, px) in buffer.iter_mut().zip(pixmap.data_as_u8_slice().chunks_exact(4)) {
        *dst = ((px[0] as u32) << 16) | ((px[1] as u32) << 8) | px[2] as u32;
    }
    buffer.present().map_err(|err| format!("present: {err}"))
}

fn open_window(fixture: Fixture) -> Result<(), String> {
    let source = std::fs::read_to_string(fixture_path(fixture.name)).map_err(|err| format!("fixture: {err}"))?;
    let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
    apply_scroll(&mut doc, scroll_for(fixture));
    let event_loop = winit::event_loop::EventLoop::new().map_err(|err| format!("event loop: {err}"))?;
    let window = Arc::new(
        WindowBuilder::new()
            .with_title(format!("Tardis M0 - {}", fixture.name))
            .with_inner_size(LogicalSize::new(WIDTH, HEIGHT))
            .build(&event_loop)
            .map_err(|err| format!("window: {err}"))?,
    );
    let context = softbuffer::Context::new(SharedWindow(window.clone()))
        .map_err(|err| format!("softbuffer context: {err}"))?;
    let mut surface = softbuffer::Surface::new(&context, SharedWindow(window.clone()))
        .map_err(|err| format!("softbuffer surface: {err}"))?;
    let mut viewport = (WIDTH, HEIGHT);
    present(&mut surface, &paint_doc_size(&mut doc, viewport.0, viewport.1))?;
    window.request_redraw();
    event_loop
        .run(move |event, elwt| {
            elwt.set_control_flow(ControlFlow::Wait);
            if let Event::WindowEvent { event, .. } = event {
                match event {
                    WindowEvent::CloseRequested => elwt.exit(),
                    WindowEvent::Resized(size) => {
                        viewport = (size.width.max(1).min(u16::MAX as u32) as u16, size.height.max(1).min(u16::MAX as u32) as u16);
                        doc.set_viewport(Viewport::new(viewport.0 as u32, viewport.1 as u32, 1.0, ColorScheme::Light));
                        doc.resolve(0.0);
                        apply_sticky(&mut doc);
                        if let Err(err) = present(&mut surface, &paint_doc_size(&mut doc, viewport.0, viewport.1)) {
                            eprintln!("blitz-spike: {err}");
                            elwt.exit();
                        }
                    }
                    WindowEvent::MouseWheel { delta, .. } => {
                        let dy = match delta {
                            MouseScrollDelta::LineDelta(_, y) => y as f64 * 40.0,
                            MouseScrollDelta::PixelDelta(position) => position.y,
                        };
                        let y = (doc.viewport_scroll().y - dy).max(0.0);
                        doc.set_viewport_scroll(Point { x: 0.0, y });
                        doc.resolve(0.0);
                        apply_sticky(&mut doc);
                        if let Err(err) = present(&mut surface, &paint_doc_size(&mut doc, viewport.0, viewport.1)) {
                            eprintln!("blitz-spike: {err}");
                            elwt.exit();
                        }
                    }
                    WindowEvent::RedrawRequested => {
                        if let Err(err) = present(&mut surface, &paint_doc_size(&mut doc, viewport.0, viewport.1)) {
                            eprintln!("blitz-spike: {err}");
                            elwt.exit();
                        }
                    }
                    _ => {}
                }
            }
        })
        .map_err(|err| format!("event loop: {err}"))
}

fn render_gpu_image(fixture: Fixture, path: &str) -> Result<(), String> {
    let source = std::fs::read_to_string(fixture_path(fixture.name)).map_err(|err| format!("fixture: {err}"))?;
    let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
    apply_scroll(&mut doc, scroll_for(fixture));
    let mut renderer = anyrender_vello::VelloImageRenderer::new(WIDTH as u32, HEIGHT as u32);
    let mut buffer = Vec::new();
    renderer.render_to_vec(
        |painter| {
            blitz_paint::paint_scene(painter, &mut doc, 1.0, WIDTH as u32, HEIGHT as u32, 0, 0);
        },
        &mut buffer,
    );
    let mut output = tiny_skia::Pixmap::new(WIDTH as u32, HEIGHT as u32).ok_or("pixmap")?;
    output.data_mut().copy_from_slice(&buffer);
    output.save_png(path).map_err(|err| format!("write png: {err}"))?;
    println!("wrote {path}");
    Ok(())
}

fn open_gpu_window(fixture: Fixture) -> Result<(), String> {
    let source = std::fs::read_to_string(fixture_path(fixture.name)).map_err(|err| format!("fixture: {err}"))?;
    let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
    apply_scroll(&mut doc, scroll_for(fixture));
    let event_loop = winit::event_loop::EventLoop::new().map_err(|err| format!("event loop: {err}"))?;
    let window = Arc::new(
        WindowBuilder::new()
            .with_title(format!("Tardis M0 GPU - {}", fixture.name))
            .with_inner_size(LogicalSize::new(WIDTH, HEIGHT))
            .build(&event_loop)
            .map_err(|err| format!("window: {err}"))?,
    );
    let size = window.inner_size();
    let mut renderer = anyrender_vello::VelloWindowRenderer::new();
    let handle: Arc<dyn anyrender::WindowHandle> = Arc::new(SharedWindow(window.clone()));
    renderer.resume(handle, size.width.max(1), size.height.max(1), || {});
    if !renderer.complete_resume() {
        return Err("Vello GPU init did not complete".into());
    }
    let mut viewport = (WIDTH, HEIGHT);
    window.request_redraw();
    event_loop
        .run(move |event, elwt| {
            elwt.set_control_flow(ControlFlow::Wait);
            if let Event::WindowEvent { event, .. } = event {
                match event {
                    WindowEvent::CloseRequested => elwt.exit(),
                    WindowEvent::Resized(size) => {
                        viewport = (size.width.max(1).min(u16::MAX as u32) as u16, size.height.max(1).min(u16::MAX as u32) as u16);
                        doc.set_viewport(Viewport::new(viewport.0 as u32, viewport.1 as u32, 1.0, ColorScheme::Light));
                        doc.resolve(0.0);
                        apply_sticky(&mut doc);
                        renderer.set_size(viewport.0 as u32, viewport.1 as u32);
                        window.request_redraw();
                    }
                    WindowEvent::MouseWheel { delta, .. } => {
                        let dy = match delta {
                            MouseScrollDelta::LineDelta(_, y) => y as f64 * 40.0,
                            MouseScrollDelta::PixelDelta(position) => position.y,
                        };
                        let y = (doc.viewport_scroll().y - dy).max(0.0);
                        doc.set_viewport_scroll(Point { x: 0.0, y });
                        doc.resolve(0.0);
                        apply_sticky(&mut doc);
                        window.request_redraw();
                    }
                    WindowEvent::RedrawRequested if renderer.is_active() => {
                        renderer.render(|painter| {
                            blitz_paint::paint_scene(painter, &mut doc, 1.0, viewport.0 as u32, viewport.1 as u32, 0, 0);
                        });
                    }
                    _ => {}
                }
            }
        })
        .map_err(|err| format!("event loop: {err}"))
}

fn open_interactive(fixture: Fixture) -> Result<(), String> {
    let source = std::fs::read_to_string(fixture_path(fixture.name)).map_err(|err| format!("fixture: {err}"))?;
    let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
    apply_scroll(&mut doc, scroll_for(fixture));
    let event_loop = blitz_shell::create_default_event_loop();
    let (proxy, receiver) = BlitzShellProxy::new(event_loop.create_proxy());
    let mut app = BlitzApplication::new(proxy, receiver);
    app.add_window(WindowConfig::new(Box::new(doc), VelloCpuWindowRenderer::new()));
    event_loop.run_app(app).map_err(|err| format!("event loop: {err}"))
}

fn main() {
    let mut args = std::env::args().skip(1);
    let arg = args.next().unwrap_or_default();
    if arg == "all" {
        for fixture in FIXTURES {
            render_fixture(fixture, &format!("/tmp/blitz-{}.png", fixture.name));
        }
        return;
    }
    if arg == "--window" || arg == "--gpu" || arg == "--gpu-image" || arg == "--interactive" {
        let name = args.next().unwrap_or_default();
        let fixture = FIXTURES.iter().find(|fixture| fixture.name == name).copied().unwrap_or(FIXTURES[0]);
        let result = match arg.as_str() {
            "--gpu" => open_gpu_window(fixture),
            "--gpu-image" => render_gpu_image(fixture, &format!("/tmp/blitz-gpu-{}.png", fixture.name)),
            "--interactive" => open_interactive(fixture),
            _ => open_window(fixture),
        };
        if let Err(err) = result {
            eprintln!("blitz-spike: {err}");
            std::process::exit(1);
        }
        return;
    }
    let fixture = FIXTURES.iter().find(|fixture| fixture.name == arg).copied().unwrap_or(FIXTURES[0]);
    render_fixture(fixture, "/tmp/blitz.png");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};

    type BoxRect = (String, f64, f64, f64, f64);

    fn serve_once(bytes: Vec<u8>) -> u16 {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").expect("bind");
        let port = listener.local_addr().expect("addr").port();
        std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().expect("accept");
            let mut request = [0; 1024];
            let _ = stream.read(&mut request);
            let header = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: image/png\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                bytes.len()
            );
            stream.write_all(header.as_bytes()).expect("header");
            stream.write_all(&bytes).expect("body");
        });
        port
    }

    fn red_png() -> Vec<u8> {
        std::fs::read(format!("{}/../../../fixtures/images/red.png", env!("CARGO_MANIFEST_DIR"))).expect("red png")
    }

    fn rects(fixture: Fixture) -> (BaseDocument, Vec<BoxRect>) {
        let source = std::fs::read_to_string(fixture_path(fixture.name)).expect("fixture");
        let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
        apply_scroll(&mut doc, scroll_for(fixture));
        let mut out = Vec::new();
        for (id, node) in doc.tree().iter() {
            let Some(element) = node.element_data() else {
                continue;
            };
            let class = element.classes.iter().map(|token| token.to_string()).collect::<Vec<_>>().join(" ");
            if class.is_empty() {
                continue;
            }
            if let Some(rect) = doc.get_client_bounding_rect(id) {
                out.push((class, rect.x, rect.y, rect.width, rect.height));
            }
        }
        (doc, out)
    }

    fn close(actual: f64, expected: f64) -> bool {
        (actual - expected).abs() < 0.5
    }

    fn painted(fixture: Fixture) -> vello_cpu::Pixmap {
        let source = std::fs::read_to_string(fixture_path(fixture.name)).expect("fixture");
        let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
        apply_scroll(&mut doc, scroll_for(fixture));
        paint_doc(&mut doc)
    }

    fn pixel(pixmap: &vello_cpu::Pixmap, x: usize, y: usize) -> [u8; 4] {
        let index = (y * pixmap.width() as usize + x) * 4;
        let data = pixmap.data_as_u8_slice();
        [data[index], data[index + 1], data[index + 2], data[index + 3]]
    }

    fn is_purple(pixel: [u8; 4]) -> bool {
        pixel[0] > 140 && pixel[0] < 200 && pixel[1] > 110 && pixel[1] < 180 && pixel[2] > 220
    }

    fn is_dark(pixel: [u8; 4]) -> bool {
        pixel[0] < 60 && pixel[1] < 60 && pixel[2] < 60
    }

    fn is_white(pixel: [u8; 4]) -> bool {
        pixel[0] > 235 && pixel[1] > 235 && pixel[2] > 235
    }

    fn is_red(pixel: [u8; 4]) -> bool {
        pixel[0] > 200 && pixel[1] < 100 && pixel[2] < 100
    }

    fn count_gray(pixmap: &vello_cpu::Pixmap, x0: usize, y0: usize, x1: usize, y1: usize) -> usize {
        let mut count = 0;
        for y in y0..y1 {
            for x in x0..x1 {
                let [r, g, b, a] = pixel(pixmap, x, y);
                if a > 200 && r < 200 && r.abs_diff(g) < 12 && g.abs_diff(b) < 12 {
                    count += 1;
                }
            }
        }
        count
    }

    #[test]
    fn grid_basic_matches_chrome() {
        let (_, boxes) = rects(FIXTURES[2]);
        let cells: Vec<_> = boxes.iter().filter(|(class, ..)| class == "cell").collect();
        assert_eq!(cells.len(), 6);
        let expected = [(16.0, 16.0), (436.0, 16.0), (856.0, 16.0), (16.0, 72.0), (436.0, 72.0), (856.0, 72.0)];
        for (cell, (x, y)) in cells.iter().zip(expected) {
            assert!(close(cell.1, x) && close(cell.2, y), "cell {:?}", cell);
        }
    }

    #[test]
    fn grid_span_matches_chrome() {
        let (_, boxes) = rects(FIXTURES[3]);
        let wide = boxes.iter().find(|(class, ..)| class == "wide").expect("wide");
        assert!(close(wide.1, 435.0) && close(wide.2, 16.0) && close(wide.3, 829.0) && close(wide.4, 60.0));
    }

    #[test]
    fn fixed_overlay_insets_match_chrome() {
        let (_, boxes) = rects(FIXTURES[1]);
        let overlay = boxes.iter().find(|(class, ..)| class == "overlay").expect("overlay");
        assert!(close(WIDTH as f64 - (overlay.1 + overlay.3), 16.0));
        assert!(close(HEIGHT as f64 - (overlay.2 + overlay.4), 16.0));
    }

    #[test]
    fn sticky_top_pins_after_window_scroll() {
        let (_, boxes) = rects(FIXTURES[4]);
        let bar = boxes.iter().find(|(class, ..)| class == "bar").expect("bar");
        assert!(close(bar.2, 0.0), "bar y {}", bar.2);
    }

    #[test]
    fn sticky_inside_a_scroller_pins_to_its_top() {
        let (_, boxes) = rects(FIXTURES[5]);
        let bar = boxes.iter().find(|(class, ..)| class == "bar").expect("bar");
        assert!(close(bar.2, 0.0), "bar y {}", bar.2);
    }

    #[test]
    fn transform_translate_paints_the_moved_box() {
        let pixmap = painted(FIXTURES[0]);
        assert!(is_purple(pixel(&pixmap, 110, 160)));
        assert!(is_white(pixel(&pixmap, 300, 40)));
    }

    #[test]
    fn nested_scale_paints_the_inner_box_at_the_scaled_position() {
        let pixmap = painted(FIXTURES[6]);
        assert!(is_purple(pixel(&pixmap, 80, 50)));
        assert!(is_white(pixel(&pixmap, 45, 45)));
    }

    #[test]
    fn rotate_paints_the_rotated_tile() {
        let pixmap = painted(FIXTURES[7]);
        assert!(is_purple(pixel(&pixmap, 130, 90)));
    }

    #[test]
    fn file_image_paints() {
        let path = format!("{}/../../../fixtures/images/red.png", env!("CARGO_MANIFEST_DIR"));
        let source = format!(r#"<img src="file://{path}" style="width:64px;height:64px">"#);
        let mut doc = document(&source, 200, 200);
        doc.resolve(0.0);
        let pixmap = paint_doc(&mut doc);
        assert!(is_red(pixel(&pixmap, 32, 32)));
    }

    #[test]
    fn http_image_paints() {
        let port = serve_once(red_png());
        let source = format!(r#"<img src="http://127.0.0.1:{port}/red.png" style="width:64px;height:64px">"#);
        let mut doc = document(&source, 200, 200);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(5);
        loop {
            doc.resolve(0.0);
            let pixmap = paint_doc(&mut doc);
            if is_red(pixel(&pixmap, 32, 32)) {
                return;
            }
            assert!(std::time::Instant::now() < deadline, "HTTP image did not paint");
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
    }

    #[test]
    #[ignore = "requires network access"]
    fn https_image_paints() {
        let source = r#"<img src="https://httpbin.org/image/png" style="width:100px;height:100px">"#;
        let mut doc = document(source, 120, 120);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        loop {
            doc.resolve(0.0);
            let pixmap = paint_doc(&mut doc);
            if (0..100).any(|x| (0..100).any(|y| !is_white(pixel(&pixmap, x, y)))) {
                return;
            }
            assert!(std::time::Instant::now() < deadline, "HTTPS image did not paint");
            std::thread::sleep(std::time::Duration::from_millis(50));
        }
    }

    #[test]
    fn data_uri_image_paints() {
        let source = r#"<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='red'/%3E%3C/svg%3E" style="width:64px;height:64px">"#;
        let mut doc = document(source, 200, 200);
        doc.resolve(0.0);
        let pixmap = paint_doc(&mut doc);
        assert!(is_red(pixel(&pixmap, 32, 32)));
    }

    #[test]
    fn placeholder_paints_only_when_empty() {
        let style = "width:200px;height:40px;font-size:16px;background:#fff;border:0;color:transparent";
        let empty = format!(r#"<input placeholder="XXXXXXXX" style="{style}">"#);
        let mut doc = document(&empty, 240, 80);
        doc.resolve(0.0);
        let pixmap = paint_doc(&mut doc);
        assert!(count_gray(&pixmap, 0, 0, 240, 80) > 20, "placeholder should paint");

        let filled = format!(r#"<input value="x" placeholder="XXXXXXXX" style="{style}">"#);
        let mut doc = document(&filled, 240, 80);
        doc.resolve(0.0);
        let pixmap = paint_doc(&mut doc);
        assert_eq!(count_gray(&pixmap, 0, 0, 240, 80), 0, "filled input should not paint a placeholder");
    }

    #[test]
    fn fixed_overlay_paints_at_the_bottom_right() {
        let pixmap = painted(FIXTURES[1]);
        assert!(is_dark(pixel(&pixmap, 1215, 750)));
    }

    #[test]
    fn viewport_resize_relayouts_grid() {
        let source = std::fs::read_to_string(fixture_path("grid-basic")).expect("fixture");
        let mut doc = document(&source, WIDTH as u32, HEIGHT as u32);
        doc.set_viewport(Viewport::new(800, 600, 1.0, ColorScheme::Light));
        doc.resolve(0.0);
        let mut cells = Vec::new();
        for (id, node) in doc.tree().iter() {
            let Some(element) = node.element_data() else {
                continue;
            };
            if !element.classes.iter().any(|token| {
                let token: &str = token.as_ref();
                token == "cell"
            }) {
                continue;
            }
            if let Some(rect) = doc.get_client_bounding_rect(id) {
                cells.push((rect.x, rect.y));
            }
        }
        assert_eq!(cells.len(), 6);
        let expected = [(16.0, 16.0), (276.0, 16.0), (536.0, 16.0), (16.0, 72.0), (276.0, 72.0), (536.0, 72.0)];
        for (cell, (x, y)) in cells.iter().zip(expected) {
            assert!(close(cell.0, x) && close(cell.1, y), "cell {:?}", cell);
        }
    }
}
