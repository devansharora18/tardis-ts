use std::io::Write;
use std::num::NonZeroU32;
use std::sync::Arc;

use blitz_dom::{BaseDocument, Document, NodeId, Point};
use blitz_spike::{document, paint_cpu};
use blitz_traits::events::{BlitzImeEvent, BlitzKeyEvent, KeyState, UiEvent};
use keyboard_types::{Code, Key, Location, Modifiers, NamedKey};
use raw_window_handle::{
    DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, WindowHandle,
};
use winit::dpi::LogicalSize;
use winit::event::{ElementState, Event, Ime, MouseButton, MouseScrollDelta, WindowEvent};
use winit::event_loop::{ControlFlow, EventLoopBuilder};
use winit::keyboard::{Key as WinitKey, ModifiersState, NamedKey as WinitNamedKey};
use winit::window::{Window, WindowBuilder};

use crate::{body_node, patch_tree, render, settle, Context, Element, Handler};

struct SharedWindow(Arc<Window>);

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

fn present<D, W>(
    surface: &mut softbuffer::Surface<D, W>,
    pixmap: &vello_cpu::Pixmap,
) -> Result<(), String>
where
    D: HasDisplayHandle,
    W: HasWindowHandle,
{
    let width = NonZeroU32::new(pixmap.width() as u32).ok_or("zero-width window")?;
    let height = NonZeroU32::new(pixmap.height() as u32).ok_or("zero-height window")?;
    surface
        .resize(width, height)
        .map_err(|error| format!("surface resize: {error}"))?;
    let mut buffer = surface
        .buffer_mut()
        .map_err(|error| format!("surface buffer: {error}"))?;
    for (destination, pixel) in buffer
        .iter_mut()
        .zip(pixmap.data_as_u8_slice().chunks_exact(4))
    {
        *destination = ((pixel[0] as u32) << 16) | ((pixel[1] as u32) << 8) | pixel[2] as u32;
    }
    buffer
        .present()
        .map_err(|error| format!("present: {error}"))
}

fn hit_handler(
    doc: &BaseDocument,
    handlers: &std::collections::HashMap<NodeId, Handler>,
    x: f64,
    y: f64,
) -> Option<NodeId> {
    let mut node = doc.element_from_point(x as f32, y as f32)?;
    loop {
        if handlers.contains_key(&node) {
            return Some(node);
        }
        node = doc.get_node(node)?.parent?;
    }
}

fn focused_text(doc: &BaseDocument) -> Option<String> {
    doc.get_focussed_node_id()
        .and_then(|node| doc.get_node(node))
        .and_then(|node| node.element_data())
        .and_then(|element| element.text_input_data())
        .map(|data| data.editor.raw_text().to_string())
}

fn map_key(key: &WinitKey) -> Key {
    match key {
        WinitKey::Character(text) => Key::Character(text.to_string()),
        WinitKey::Named(named) => Key::Named(match named {
            WinitNamedKey::Backspace => NamedKey::Backspace,
            WinitNamedKey::Enter => NamedKey::Enter,
            WinitNamedKey::Tab => NamedKey::Tab,
            WinitNamedKey::Delete => NamedKey::Delete,
            WinitNamedKey::ArrowLeft => NamedKey::ArrowLeft,
            WinitNamedKey::ArrowRight => NamedKey::ArrowRight,
            WinitNamedKey::ArrowUp => NamedKey::ArrowUp,
            WinitNamedKey::ArrowDown => NamedKey::ArrowDown,
            WinitNamedKey::Home => NamedKey::Home,
            WinitNamedKey::End => NamedKey::End,
            _ => NamedKey::Unidentified,
        }),
        _ => Key::Named(NamedKey::Unidentified),
    }
}

fn map_modifiers(state: ModifiersState) -> Modifiers {
    let mut modifiers = Modifiers::default();
    if state.control_key() {
        modifiers.insert(Modifiers::CONTROL);
    }
    if state.alt_key() {
        modifiers.insert(Modifiers::ALT);
    }
    if state.shift_key() {
        modifiers.insert(Modifiers::SHIFT);
    }
    if state.super_key() {
        modifiers.insert(Modifiers::META);
    }
    modifiers
}

fn key_event(event: &winit::event::KeyEvent, modifiers: Modifiers) -> BlitzKeyEvent {
    BlitzKeyEvent {
        key: map_key(&event.logical_key),
        code: Code::Unidentified,
        modifiers,
        location: Location::Standard,
        is_auto_repeating: event.repeat,
        is_composing: false,
        state: match event.state {
            ElementState::Pressed => KeyState::Pressed,
            ElementState::Released => KeyState::Released,
        },
        text: event.text.as_ref().map(|text| text.to_string().into()),
    }
}

pub(crate) fn open(app: fn(&mut Context) -> Element, width: u32, height: u32) {
    let mut builder = EventLoopBuilder::<()>::with_user_event();
    #[cfg(target_os = "linux")]
    {
        use winit::platform::x11::EventLoopBuilderExtX11;
        builder.with_any_thread(true);
    }
    let event_loop = match builder.build() {
        Ok(event_loop) => event_loop,
        Err(error) => {
            eprintln!("tardis-runtime: event loop: {error}");
            return;
        }
    };
    let window = match WindowBuilder::new()
        .with_title("Tardis")
        .with_inner_size(LogicalSize::new(width, height))
        .build(&event_loop)
    {
        Ok(window) => Arc::new(window),
        Err(error) => {
            eprintln!("tardis-runtime: window: {error}");
            return;
        }
    };
    let context = match softbuffer::Context::new(SharedWindow(window.clone())) {
        Ok(context) => context,
        Err(error) => {
            eprintln!("tardis-runtime: softbuffer context: {error}");
            return;
        }
    };
    let mut surface = match softbuffer::Surface::new(&context, SharedWindow(window.clone())) {
        Ok(surface) => surface,
        Err(error) => {
            eprintln!("tardis-runtime: softbuffer surface: {error}");
            return;
        }
    };
    window.set_ime_allowed(true);

    let mut doc = document(
        "<style>html,body{margin:0;background:#ffffff}</style>",
        width,
        height,
    );
    let body = match body_node(&doc) {
        Some(body) => body,
        None => return,
    };
    let mut context = Context::new();
    let mut handlers = std::collections::HashMap::new();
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
    let mut modifiers = ModifiersState::default();
    let mut cursor = (0.0_f64, 0.0_f64);

    window.request_redraw();
    if std::env::var_os("TARDIS_READY").is_some() {
        println!("READY");
        let _ = std::io::stdout().flush();
    }
    let result = event_loop.run(move |event, control_flow| {
        control_flow.set_control_flow(ControlFlow::Wait);
        let Event::WindowEvent { event, .. } = event else {
            return;
        };
        match event {
            WindowEvent::CloseRequested => control_flow.exit(),
            WindowEvent::Focused(focused) => window.set_ime_allowed(focused),
            WindowEvent::ModifiersChanged(state) => modifiers = state.state(),
            WindowEvent::Resized(_) => window.request_redraw(),
            WindowEvent::CursorMoved { position, .. } => cursor = (position.x, position.y),
            WindowEvent::MouseInput {
                state: ElementState::Pressed,
                button: MouseButton::Left,
                ..
            } => {
                doc.resolve(0.0);
                if let Some(node) = doc.element_from_point(cursor.0 as f32, cursor.1 as f32) {
                    doc.set_focus_to(node);
                }
                if let Some(node) = hit_handler(&doc, &handlers, cursor.0, cursor.1) {
                    if let Some(Handler::Click(callback)) = handlers.get(&node) {
                        callback();
                        if context.dirty() {
                            context.begin_render();
                            let next = app(&mut context);
                            context.finish_render();
                            root = patch_tree(&mut doc, body, &tree, &next, root, &mut handlers);
                            tree = next;
                        }
                    }
                }
                window.request_redraw();
            }
            WindowEvent::KeyboardInput { event, .. } if event.state == ElementState::Pressed => {
                doc.handle_ui_event(UiEvent::KeyDown(key_event(
                    &event,
                    map_modifiers(modifiers),
                )));
                if let Some(node) = doc.get_focussed_node_id() {
                    if let Some(Handler::Input(callback)) = handlers.get(&node) {
                        if let Some(value) = focused_text(&doc) {
                            callback(value);
                            if context.dirty() {
                                context.begin_render();
                                let next = app(&mut context);
                                context.finish_render();
                                root =
                                    patch_tree(&mut doc, body, &tree, &next, root, &mut handlers);
                                tree = next;
                            }
                        }
                    }
                }
                window.request_redraw();
            }
            WindowEvent::Ime(ime) => {
                window.set_ime_allowed(true);
                let event = match ime {
                    Ime::Enabled => BlitzImeEvent::Enabled,
                    Ime::Preedit(text, cursor) => BlitzImeEvent::Preedit(text, cursor),
                    Ime::Commit(text) => BlitzImeEvent::Commit(text),
                    Ime::Disabled => BlitzImeEvent::Disabled,
                };
                doc.handle_ui_event(UiEvent::Ime(event));
                if let Some(node) = doc.get_focussed_node_id() {
                    if let Some(Handler::Input(callback)) = handlers.get(&node) {
                        if let Some(value) = focused_text(&doc) {
                            callback(value);
                            if context.dirty() {
                                context.begin_render();
                                let next = app(&mut context);
                                context.finish_render();
                                root =
                                    patch_tree(&mut doc, body, &tree, &next, root, &mut handlers);
                                tree = next;
                            }
                        }
                    }
                }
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
                window.request_redraw();
            }
            WindowEvent::RedrawRequested => {
                doc.resolve(0.0);
                let pixmap = paint_cpu(&mut doc, width as u16, height as u16);
                if let Err(error) = present(&mut surface, &pixmap) {
                    eprintln!("tardis-runtime: {error}");
                }
            }
            _ => {}
        }
    });
    if let Err(error) = result {
        eprintln!("tardis-runtime: event loop: {error}");
    }
}
