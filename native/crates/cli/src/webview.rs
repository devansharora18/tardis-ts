// Desktop shell for apps that need the browser editing stack (Word).
//
// The native renderer cannot host `contenteditable`, so a configured app runs
// its web build inside a system WebView. The chrome and the editor are then the
// same DOM the web target ships, which keeps desktop and web in step.

use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoop};
use tao::window::WindowBuilder;
use wry::{Rect, WebViewBuilder};

pub fn run(url: &str, title: &str, width: u32, height: u32) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        if std::env::var_os("DISPLAY").is_none() {
            return Err("the desktop webview needs an X11 display (XWayland works)".into());
        }
        // wry's Linux backend is X11-only. GTK would otherwise pick Wayland
        // from the session and reject the window handle.
        if std::env::var_os("GDK_BACKEND").is_none() {
            std::env::set_var("GDK_BACKEND", "x11");
        }
    }

    let event_loop = EventLoop::new();
    let window = WindowBuilder::new()
        .with_title(title)
        .with_inner_size(tao::dpi::LogicalSize::new(width, height))
        .build(&event_loop)
        .map_err(|err| format!("window: {err}"))?;
    let inner = window.inner_size();
    let scale = window.scale_factor();
    let initial_size = if cfg!(target_os = "linux") {
        tao::dpi::PhysicalSize::new(inner.width, inner.height).into()
    } else {
        let logical = inner.to_logical::<f64>(scale);
        tao::dpi::LogicalSize::new(logical.width, logical.height).into()
    };
    let webview = WebViewBuilder::new()
        .with_url(url)
        .with_bounds(Rect {
            position: tao::dpi::PhysicalPosition::new(0, 0).into(),
            // Linux: physical pixels, because wry converts logical bounds with
            // GTK's Xft DPI, which can disagree with the window size on Xvfb
            // and HiDPI hosts. Windows/macOS: logical units already match.
            size: initial_size,
        })
        .build_as_child(&window)
        .map_err(|err| format!("webview: {err}"))?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        let _ = &webview;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => *control_flow = ControlFlow::Exit,
            Event::WindowEvent {
                event: WindowEvent::Resized(size),
                ..
            } => {
                let bounds = if cfg!(target_os = "linux") {
                    tao::dpi::PhysicalSize::new(size.width, size.height).into()
                } else {
                    let logical = size.to_logical::<f64>(window.scale_factor());
                    tao::dpi::LogicalSize::new(logical.width, logical.height).into()
                };
                let _ = webview.set_bounds(Rect {
                    position: tao::dpi::PhysicalPosition::new(0, 0).into(),
                    size: bounds,
                });
            }
            _ => {}
        }
    });
}
