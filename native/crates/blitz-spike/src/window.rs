//! A Node-owned native window. The document and winit loop live on a dedicated
//! thread; Node sends DOM commands and polls click events. Linux-only for now:
//! winit requires the main thread on macOS/Windows.

use std::collections::HashMap;
use std::num::NonZeroU32;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc::{self, Receiver, Sender, TryRecvError};
use std::sync::{Arc, Mutex};
use std::thread;

use atomic_refcell::AtomicRefCell;
use blitz_dom::{BaseDocument, Document, NodeId, Point};
use blitz_traits::shell::ShellProvider;
use blitz_traits::events::{
    BlitzImeEvent, BlitzKeyEvent, BlitzPointerEvent, BlitzPointerId, KeyState, MouseEventButton,
    MouseEventButtons, PointerCoords, PointerDetails, UiEvent,
};
use keyboard_types::{Code, Key, Location, Modifiers, NamedKey};
use blitz_dom::{ns, LocalName, QualName};
use napi::bindgen_prelude::{Buffer, Function};
use napi::threadsafe_function::{ThreadsafeFunction, ThreadsafeFunctionCallMode};
use napi_derive::napi;
use raw_window_handle::{DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, WindowHandle};
use winit::dpi::{LogicalSize, PhysicalPosition, PhysicalSize};
use winit::event::{ElementState, Event, Ime, MouseButton, MouseScrollDelta, TouchPhase, WindowEvent};
use winit::keyboard::{Key as WinitKey, ModifiersState, NamedKey as WinitNamedKey};
use winit::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use winit::window::{Window, WindowBuilder};

use crate::{apply_sticky, document_with_shell, encode_png, paint_cpu};

enum Command {
    CreateElement { id: u32, tag: String },
    CreateText { id: u32, text: String },
    UpdateText { id: u32, text: String },
    SetAttribute { id: u32, name: String, value: String },
    RemoveAttribute { id: u32, name: String },
    AppendChild { parent: u32, child: u32 },
    InsertBefore { parent: u32, child: u32, before: u32 },
    RemoveChild { parent: u32, child: u32 },
    Clear,
    SetViewportScroll(f64),
    InsertText(String),
    ImePreedit(String),
    Key { key: String, ctrl: bool, shift: bool },
    SyncInput,
    FocusedText(Sender<String>),
    Ping,
    Parent { id: u32, reply: Sender<Option<u32>> },
    Click(f64, f64),
    Capture(Sender<Result<Vec<u8>, String>>),
    Redraw,
    Shutdown,
}

struct WindowShell {
    proxy: EventLoopProxy<Command>,
}

impl ShellProvider for WindowShell {
    fn request_redraw(&self) {
        let _ = self.proxy.send_event(Command::Redraw);
    }
}

type EventWake = Arc<Mutex<Option<ThreadsafeFunction<(), (), (), napi::Status, false>>>>;

fn wake_js(wake: &EventWake) {
    if let Ok(guard) = wake.lock() {
        if let Some(tsfn) = guard.as_ref() {
            let _ = tsfn.call((), ThreadsafeFunctionCallMode::NonBlocking);
        }
    }
}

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

fn body_node(doc: &BaseDocument) -> Option<NodeId> {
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

fn synthetic_key(key: &str, ctrl: bool, shift: bool) -> BlitzKeyEvent {
    let mut modifiers = Modifiers::default();
    if ctrl {
        modifiers.insert(Modifiers::CONTROL);
    }
    if shift {
        modifiers.insert(Modifiers::SHIFT);
    }
    let named = match key {
        "Backspace" => Some(NamedKey::Backspace),
        "Enter" => Some(NamedKey::Enter),
        "Tab" => Some(NamedKey::Tab),
        "Delete" => Some(NamedKey::Delete),
        "ArrowLeft" => Some(NamedKey::ArrowLeft),
        "ArrowRight" => Some(NamedKey::ArrowRight),
        "ArrowUp" => Some(NamedKey::ArrowUp),
        "ArrowDown" => Some(NamedKey::ArrowDown),
        "Home" => Some(NamedKey::Home),
        "End" => Some(NamedKey::End),
        _ => None,
    };
    let (parsed, text) = match named {
        Some(named) => (Key::Named(named), None),
        None => (Key::Character(key.to_string()), if ctrl { None } else { Some(key.to_string().into()) }),
    };
    BlitzKeyEvent {
        key: parsed,
        code: Code::Unidentified,
        modifiers,
        location: Location::Standard,
        is_auto_repeating: false,
        is_composing: false,
        state: KeyState::Pressed,
        text,
    }
}

fn selected_text(doc: &BaseDocument) -> Option<String> {
    let input = doc
        .get_focussed_node_id()
        .and_then(|node| doc.get_node(node))
        .and_then(|node| node.element_data())
        .and_then(|element| element.text_input_data())
        .and_then(|data| data.editor.selected_text())
        .map(str::to_string);
    input.or_else(|| doc.get_selected_text())
}

fn handle_shortcut(
    doc: &mut BaseDocument,
    clipboard: &mut Option<arboard::Clipboard>,
    key: &str,
    ctrl: bool,
) -> bool {
    if !ctrl {
        return false;
    }
    match key.to_ascii_lowercase().as_str() {
        "c" | "x" => {
            if let Some(text) = selected_text(doc) {
                if let Some(clipboard) = clipboard.as_mut() {
                    let _ = clipboard.set_text(text);
                }
            }
            key.eq_ignore_ascii_case("c")
        }
        "v" => {
            let focused_input = doc
                .get_focussed_node_id()
                .and_then(|node| doc.get_node(node))
                .and_then(|node| node.element_data())
                .and_then(|element| element.text_input_data())
                .is_some();
            if focused_input {
                if let Some(text) = clipboard.as_mut().and_then(|clipboard| clipboard.get_text().ok()) {
                    doc.handle_ui_event(UiEvent::Paste(text));
                }
            }
            true
        }
        _ => false,
    }
}

fn pointer_event(
    x: f64,
    y: f64,
    buttons: MouseEventButtons,
    modifiers: Modifiers,
    active: &Arc<AtomicRefCell<Vec<BlitzPointerEvent>>>,
) -> BlitzPointerEvent {
    BlitzPointerEvent {
        id: BlitzPointerId::MOUSE,
        is_primary: true,
        coords: PointerCoords {
            page_x: x as f32,
            page_y: y as f32,
            screen_x: x as f32,
            screen_y: y as f32,
            client_x: x as f32,
            client_y: y as f32,
        },
        button: MouseEventButton::Main,
        buttons,
        mods: modifiers,
        details: PointerDetails::default(),
        element: Default::default(),
        active_pointers: Arc::clone(active),
    }
}

fn send_input_event(doc: &BaseDocument, handles: &HashMap<u32, NodeId>, events: &Sender<String>) {
    let Some(node) = doc.get_focussed_node_id() else {
        return;
    };
    let Some(handle) = handles.iter().find_map(|(id, &value)| (value == node).then_some(*id)) else {
        return;
    };
    let value = doc
        .get_node(node)
        .and_then(|node| node.element_data())
        .and_then(|element| element.text_input_data())
        .map(|data| data.editor.raw_text().to_string());
    if let Some(value) = value {
        let escaped = value.replace('\\', "\\\\").replace('"', "\\\"").replace('\n', "\\n");
        let _ = events.send(format!("{{\"type\":\"input\",\"target\":{handle},\"value\":\"{escaped}\"}}"));
    }
}

fn load_images(doc: &mut BaseDocument, root: NodeId) {
    fn collect(doc: &BaseDocument, id: NodeId, out: &mut Vec<(NodeId, String)>) {
        let Some(node) = doc.get_node(id) else {
            return;
        };
        if let Some(element) = node.element_data() {
            let tag: &str = element.name.local.as_ref();
            if tag == "img" {
                if let Some(src) = element.attr(LocalName::from("src")) {
                    out.push((id, src.to_string()));
                }
            }
        }
        for child in node.children.iter().copied() {
            collect(doc, child, out);
        }
    }
    let mut images = Vec::new();
    collect(doc, root, &mut images);
    for (id, src) in images {
        let name = QualName::new(None, ns!(), LocalName::from("src"));
        doc.mutate().set_attribute(id, name, &src);
    }
}

fn focus_at(doc: &mut BaseDocument, handles: &HashMap<u32, NodeId>, x: f64, y: f64) {
    let start = hit_target(doc, handles, x, y)
        .and_then(|id| handles.get(&id).copied())
        .or_else(|| doc.element_from_point(x as f32, y as f32));
    let Some(mut node) = start else {
        return;
    };
    let mut fallback = None;
    let mut focused = None;
    loop {
        let Some(current) = doc.get_node(node) else {
            break;
        };
        if let Some(element) = current.element_data() {
            fallback = Some(node);
            if element.text_input_data().is_some() {
                focused = Some(node);
                break;
            }
        }
        let Some(parent) = current.parent else {
            break;
        };
        node = parent;
    }
    let Some(node) = focused.or(fallback) else {
        return;
    };
    doc.set_focus_to(node);
    apply_input_value(doc, node);
}

fn apply_input_value(doc: &mut BaseDocument, node: NodeId) {
    let input_value = doc
        .get_node(node)
        .and_then(|node| node.element_data())
        .and_then(|element| {
            let tag: &str = element.name.local.as_ref();
            if tag == "textarea" || tag == "input" {
                element.attr(LocalName::from("value")).map(str::to_string)
            } else {
                None
            }
        });
    let Some(value) = input_value else {
        return;
    };
    let name = QualName::new(None, ns!(), LocalName::from("value"));
    doc.mutate().set_attribute(node, name, &value);
    let multiline = doc
        .get_node(node)
        .and_then(|node| node.element_data())
        .is_some_and(|element| {
            let local: &str = element.name.local.as_ref();
            local == "textarea"
        });
    if multiline {
        doc.handle_ui_event(UiEvent::KeyDown(synthetic_key("End", true, false)));
    }
}

fn hit_target(doc: &BaseDocument, handles: &HashMap<u32, NodeId>, x: f64, y: f64) -> Option<u32> {
    let mut direct: Option<(u32, f64)> = None;
    if let Some(mut node) = doc.element_from_point(x as f32, y as f32) {
        loop {
            if let Some(target) = handles
                .iter()
                .find_map(|(id, &value)| (value == node).then_some(*id))
            {
                let area = doc
                    .get_node(node)
                    .filter(|node| node.element_data().is_some())
                    .and_then(|_| doc.get_client_bounding_rect(node))
                    .map_or(f64::MAX, |rect| (rect.width * rect.height) as f64);
                direct = Some((target, area));
                break;
            }
            let Some(parent) = doc.get_node(node).and_then(|node| node.parent) else {
                break;
            };
            node = parent;
        }
    }

    let mut best: Option<(u32, f64)> = None;
    for (&id, &node) in handles {
        let Some(current) = doc.get_node(node) else {
            continue;
        };
        if current.element_data().is_none() {
            continue;
        }
        let Some(rect) = doc.get_client_bounding_rect(node) else {
            continue;
        };
        if x < rect.x || y < rect.y || x > rect.x + rect.width || y > rect.y + rect.height {
            continue;
        }
        let area = (rect.width * rect.height) as f64;
        if best.is_none_or(|(_, current)| area < current) {
            best = Some((id, area));
        }
    }

    match (direct, best) {
        (Some((_, direct_area)), Some((best_id, best_area))) if best_area < direct_area => {
            Some(best_id)
        }
        (Some((direct_id, _)), _) => Some(direct_id),
        (None, Some((best_id, _))) => Some(best_id),
        (None, None) => None,
    }
}

fn apply_command(
    doc: &mut BaseDocument,
    handles: &mut HashMap<u32, NodeId>,
    command: Command,
) {
    match command {
        Command::CreateElement { id, tag } => {
            let name = QualName::new(None, ns!(html), LocalName::from(tag.as_str()));
            let node = doc.mutate().create_element(name, Vec::new());
            handles.insert(id, node);
        }
        Command::CreateText { id, text } => {
            let node = doc.mutate().create_text_node(&text);
            handles.insert(id, node);
        }
        Command::UpdateText { id, text } => {
            if let Some(&node) = handles.get(&id) {
                doc.mutate().set_node_text(node, &text);
            }
        }
        Command::SetAttribute { id, name, value } => {
            if let Some(&node) = handles.get(&id) {
                let name = QualName::new(None, ns!(), LocalName::from(name.as_str()));
                doc.mutate().set_attribute(node, name, &value);
            }
        }
        Command::RemoveAttribute { id, name } => {
            if let Some(&node) = handles.get(&id) {
                let name = QualName::new(None, ns!(), LocalName::from(name.as_str()));
                doc.mutate().clear_attribute(node, name);
            }
        }
        Command::AppendChild { parent, child } => {
            if let (Some(&parent), Some(&child)) = (handles.get(&parent), handles.get(&child)) {
                doc.mutate().append_children(parent, &[child]);
                if doc.get_node(parent).is_some_and(|node| node.flags.is_in_document()) {
                    load_images(doc, child);
                }
            }
        }
        Command::InsertBefore { parent, child, before } => {
            let _ = parent;
            if let (Some(&child), Some(&before)) = (handles.get(&child), handles.get(&before)) {
                doc.mutate().insert_nodes_before(before, &[child]);
                if doc.get_node(before).and_then(|node| node.parent).is_some_and(|parent| {
                    doc.get_node(parent).is_some_and(|node| node.flags.is_in_document())
                }) {
                    load_images(doc, child);
                }
            }
        }
        Command::RemoveChild { parent, child } => {
            let _ = parent;
            if let Some(&child) = handles.get(&child) {
                doc.mutate().remove_node(child);
            }
        }
        Command::Clear => {
            if let Some(body) = body_node(doc) {
                doc.mutate().remove_and_drop_all_children(body);
            }
        }
        Command::SetViewportScroll(y) => {
            doc.set_viewport_scroll(Point { x: 0.0, y });
            doc.resolve(0.0);
            apply_sticky(doc);
        }
        Command::Ping | Command::Redraw | Command::InsertText(_) | Command::ImePreedit(_) | Command::Key { .. } | Command::SyncInput | Command::FocusedText(_) | Command::Parent { .. } | Command::Click(_, _) | Command::Capture(_) | Command::Shutdown => {}
    }
}

#[napi]
pub struct NativeWindow {
    proxy: EventLoopProxy<Command>,
    events: Mutex<Receiver<String>>,
    next: AtomicU32,
    wake: EventWake,
}

#[napi]
impl NativeWindow {
    #[napi(constructor)]
    pub fn new(width: Option<u32>, height: Option<u32>) -> napi::Result<Self> {
        let width = width.unwrap_or(1280);
        let height = height.unwrap_or(800);
        let (ready_tx, ready_rx) = mpsc::sync_channel::<Result<EventLoopProxy<Command>, String>>(1);
        let (event_tx, event_rx) = mpsc::channel::<String>();
        let wake: EventWake = Arc::new(Mutex::new(None));
        let loop_wake = wake.clone();

        thread::spawn(move || {
            let mut builder = EventLoopBuilder::<Command>::with_user_event();
            #[cfg(target_os = "linux")]
            {
                use winit::platform::x11::EventLoopBuilderExtX11;
                builder.with_any_thread(true);
            }
            let event_loop = match builder.build() {
                Ok(event_loop) => event_loop,
                Err(err) => {
                    let _ = ready_tx.send(Err(format!("event loop: {err}")));
                    return;
                }
            };
            let proxy = event_loop.create_proxy();
            let window = match WindowBuilder::new()
                .with_title("Tardis")
                .with_inner_size(LogicalSize::new(width, height))
                .build(&event_loop)
            {
                Ok(window) => Arc::new(window),
                Err(err) => {
                    let _ = ready_tx.send(Err(format!("window: {err}")));
                    return;
                }
            };
            let context = match softbuffer::Context::new(SharedWindow(window.clone())) {
                Ok(context) => context,
                Err(err) => {
                    let _ = ready_tx.send(Err(format!("softbuffer context: {err}")));
                    return;
                }
            };
            let mut surface = match softbuffer::Surface::new(&context, SharedWindow(window.clone())) {
                Ok(surface) => surface,
                Err(err) => {
                    let _ = ready_tx.send(Err(format!("softbuffer surface: {err}")));
                    return;
                }
            };
            window.set_ime_allowed(true);
            let mut doc = document_with_shell(
                "",
                width,
                height,
                Some(Arc::new(WindowShell { proxy: proxy.clone() })),
            );
            let mut handles = HashMap::new();
            if let Some(body) = body_node(&doc) {
                handles.insert(1, body);
            }
            let _ = ready_tx.send(Ok(proxy.clone()));
            let sync_proxy = proxy.clone();

            let mut cursor = (0.0_f64, 0.0_f64);
            let mut modifiers = ModifiersState::default();
            let mut mouse_down = false;
            let mut clipboard = arboard::Clipboard::new().ok();
            let active_pointers = Arc::new(AtomicRefCell::new(Vec::new()));
            event_loop
                .run(move |event, elwt| {
                    elwt.set_control_flow(ControlFlow::Wait);
                    match event {
                        Event::UserEvent(command) => match command {
                            Command::Ping => {}
                            Command::Redraw => window.request_redraw(),
                            Command::InsertText(text) => {
                                doc.handle_ui_event(UiEvent::Ime(BlitzImeEvent::Commit(text)));
                                send_input_event(&doc, &handles, &event_tx);
                                wake_js(&loop_wake);
                                doc.resolve(0.0);
                                window.request_redraw();
                            }
                            Command::ImePreedit(text) => {
                                doc.handle_ui_event(UiEvent::Ime(BlitzImeEvent::Preedit(text, None)));
                                doc.resolve(0.0);
                                window.request_redraw();
                            }
                            Command::Key { key, ctrl, shift } => {
                                if !handle_shortcut(&mut doc, &mut clipboard, &key, ctrl) {
                                    doc.handle_ui_event(UiEvent::KeyDown(synthetic_key(&key, ctrl, shift)));
                                }
                                send_input_event(&doc, &handles, &event_tx);
                                wake_js(&loop_wake);
                                doc.resolve(0.0);
                                window.request_redraw();
                            }
                            Command::SyncInput => {
                                send_input_event(&doc, &handles, &event_tx);
                            }
                            Command::FocusedText(reply) => {
                                let text = doc
                                    .get_focussed_node_id()
                                    .and_then(|node| doc.get_node(node))
                                    .and_then(|node| node.element_data())
                                    .and_then(|element| element.text_input_data())
                                    .map(|data| data.editor.raw_text().to_string())
                                    .unwrap_or_default();
                                let _ = reply.send(text);
                            }
                            Command::Parent { id, reply } => {
                                let parent = handles.get(&id).and_then(|&node| doc.get_node(node)).and_then(|node| node.parent).and_then(|parent| {
                                    handles.iter().find_map(|(id, &value)| (value == parent).then_some(*id))
                                });
                                let _ = reply.send(parent);
                            }
                            Command::Click(x, y) => {
                                doc.resolve(0.0);
                                focus_at(&mut doc, &handles, x, y);
                                doc.handle_ui_event(UiEvent::PointerDown(pointer_event(
                                    x,
                                    y,
                                    MouseEventButtons::Primary,
                                    Modifiers::default(),
                                    &active_pointers,
                                )));
                                if let Some(node) = doc.get_focussed_node_id() {
                                    apply_input_value(&mut doc, node);
                                }
                                doc.handle_ui_event(UiEvent::PointerUp(pointer_event(
                                    x,
                                    y,
                                    MouseEventButtons::None,
                                    Modifiers::default(),
                                    &active_pointers,
                                )));
                                if let Some(target) = hit_target(&doc, &handles, x, y) {
                                    let _ = event_tx.send(format!("{{\"type\":\"click\",\"target\":{target}}}"));
                                    wake_js(&loop_wake);
                                }
                            }
                            Command::Capture(reply) => {
                                doc.resolve(0.0);
                                apply_sticky(&mut doc);
                                let pixmap = paint_cpu(&mut doc, width as u16, height as u16);
                                let _ = reply.send(encode_png(&pixmap));
                            }
                            Command::Shutdown => elwt.exit(),
                            command => {
                                apply_command(&mut doc, &mut handles, command);
                                window.request_redraw();
                            }
                        },
                        Event::WindowEvent { event, .. } => match event {
                            WindowEvent::CloseRequested => elwt.exit(),
                            WindowEvent::Focused(focused) => {
                                window.set_ime_allowed(focused);
                            }
                            WindowEvent::ModifiersChanged(new_state) => {
                                modifiers = new_state.state();
                            }
                            WindowEvent::Resized(size) => {
                                window.request_redraw();
                                let _ = size;
                            }
                            WindowEvent::CursorMoved { position, .. } => {
                                cursor = (position.x, position.y);
                                let buttons = if mouse_down { MouseEventButtons::Primary } else { MouseEventButtons::None };
                                doc.handle_ui_event(UiEvent::PointerMove(pointer_event(
                                    cursor.0,
                                    cursor.1,
                                    buttons,
                                    map_modifiers(modifiers),
                                    &active_pointers,
                                )));
                                if mouse_down {
                                    window.request_redraw();
                                }
                            }
                            WindowEvent::KeyboardInput { event, .. } => {
                                let shortcut = if event.state == ElementState::Pressed {
                                    match &event.logical_key {
                                        WinitKey::Character(text) => handle_shortcut(&mut doc, &mut clipboard, text, modifiers.control_key()),
                                        _ => false,
                                    }
                                } else {
                                    false
                                };
                                if !shortcut {
                                    let key = key_event(&event, map_modifiers(modifiers));
                                    let ui = match event.state {
                                        ElementState::Pressed => UiEvent::KeyDown(key),
                                        ElementState::Released => UiEvent::KeyUp(key),
                                    };
                                    doc.handle_ui_event(ui);
                                }
                                send_input_event(&doc, &handles, &event_tx);
                                wake_js(&loop_wake);
                                doc.resolve(0.0);
                                if event.state == ElementState::Pressed {
                                    let _ = sync_proxy.send_event(Command::SyncInput);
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
                                send_input_event(&doc, &handles, &event_tx);
                                wake_js(&loop_wake);
                                doc.resolve(0.0);
                                let _ = sync_proxy.send_event(Command::SyncInput);
                                window.request_redraw();
                            }
                            WindowEvent::MouseInput { state: ElementState::Pressed, button: MouseButton::Left, .. } => {
                                mouse_down = true;
                                doc.resolve(0.0);
                                let mods = map_modifiers(modifiers);
                                focus_at(&mut doc, &handles, cursor.0, cursor.1);
                                doc.handle_ui_event(UiEvent::PointerDown(pointer_event(
                                    cursor.0,
                                    cursor.1,
                                    MouseEventButtons::Primary,
                                    mods,
                                    &active_pointers,
                                )));
                                if let Some(node) = doc.get_focussed_node_id() {
                                    apply_input_value(&mut doc, node);
                                }
                                if let Some(node) = doc.get_focussed_node_id() {
                                    if let Some(rect) = doc.get_client_bounding_rect(node) {
                                        window.set_ime_cursor_area(
                                            PhysicalPosition::new(rect.x, rect.y),
                                            PhysicalSize::new(rect.width.max(1.0), rect.height.max(1.0)),
                                        );
                                    }
                                }
                                if let Some(target) = hit_target(&doc, &handles, cursor.0, cursor.1) {
                                    let _ = event_tx.send(format!("{{\"type\":\"click\",\"target\":{target}}}"));
                                    wake_js(&loop_wake);
                                }
                                window.request_redraw();
                            }
                            WindowEvent::MouseInput { state: ElementState::Released, button: MouseButton::Left, .. } => {
                                mouse_down = false;
                                doc.handle_ui_event(UiEvent::PointerUp(pointer_event(
                                    cursor.0,
                                    cursor.1,
                                    MouseEventButtons::None,
                                    map_modifiers(modifiers),
                                    &active_pointers,
                                )));
                                window.request_redraw();
                            }
                            WindowEvent::Touch(touch) => {
                                let x = touch.location.x;
                                let y = touch.location.y;
                                cursor = (x, y);
                                match touch.phase {
                                    TouchPhase::Started => {
                                        mouse_down = true;
                                        doc.resolve(0.0);
                                        focus_at(&mut doc, &handles, x, y);
                                        doc.handle_ui_event(UiEvent::PointerDown(pointer_event(
                                            x,
                                            y,
                                            MouseEventButtons::Primary,
                                            map_modifiers(modifiers),
                                            &active_pointers,
                                        )));
                                        if let Some(node) = doc.get_focussed_node_id() {
                                            apply_input_value(&mut doc, node);
                                        }
                                        if let Some(target) = hit_target(&doc, &handles, x, y) {
                                            let _ = event_tx.send(format!(
                                                "{{\"type\":\"click\",\"target\":{target}}}"
                                            ));
                                            wake_js(&loop_wake);
                                        }
                                    }
                                    TouchPhase::Moved => {
                                        doc.handle_ui_event(UiEvent::PointerMove(pointer_event(
                                            x,
                                            y,
                                            if mouse_down {
                                                MouseEventButtons::Primary
                                            } else {
                                                MouseEventButtons::None
                                            },
                                            map_modifiers(modifiers),
                                            &active_pointers,
                                        )));
                                    }
                                    TouchPhase::Ended | TouchPhase::Cancelled => {
                                        mouse_down = false;
                                        doc.handle_ui_event(UiEvent::PointerUp(pointer_event(
                                            x,
                                            y,
                                            MouseEventButtons::None,
                                            map_modifiers(modifiers),
                                            &active_pointers,
                                        )));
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
                                apply_sticky(&mut doc);
                                window.request_redraw();
                            }
                            WindowEvent::RedrawRequested => {
                                doc.resolve(0.0);
                                let pixmap = paint_cpu(&mut doc, width as u16, height as u16);
                                if let Err(err) = present(&mut surface, &pixmap) {
                                    eprintln!("tardis-window: {err}");
                                }
                            }
                            _ => {}
                        },
                        _ => {}
                    }
                })
                .expect("window event loop");
        });

        let proxy = match ready_rx.recv() {
            Ok(Ok(proxy)) => proxy,
            Ok(Err(err)) => return Err(napi::Error::from_reason(err)),
            Err(err) => return Err(napi::Error::from_reason(format!("window thread: {err}"))),
        };

        Ok(NativeWindow {
            proxy,
            events: Mutex::new(event_rx),
            next: AtomicU32::new(2),
            wake,
        })
    }

    #[napi]
    pub fn set_event_callback(&self, callback: Function<(), ()>) -> napi::Result<()> {
        let tsfn = callback.build_threadsafe_function::<()>().build()?;
        if let Ok(mut guard) = self.wake.lock() {
            *guard = Some(tsfn);
        }
        Ok(())
    }

    #[napi]
    pub fn body(&self) -> u32 {
        1
    }

    #[napi]
    pub fn create_element(&self, tag: String) -> u32 {
        let id = self.next.fetch_add(1, Ordering::SeqCst);
        let _ = self.proxy.send_event(Command::CreateElement { id, tag });
        id
    }

    #[napi]
    pub fn create_text(&self, text: String) -> u32 {
        let id = self.next.fetch_add(1, Ordering::SeqCst);
        let _ = self.proxy.send_event(Command::CreateText { id, text });
        id
    }

    #[napi]
    pub fn update_text(&self, id: u32, text: String) {
        let _ = self.proxy.send_event(Command::UpdateText { id, text });
    }

    #[napi]
    pub fn set_attribute(&self, id: u32, name: String, value: String) {
        let _ = self.proxy.send_event(Command::SetAttribute { id, name, value });
    }

    #[napi]
    pub fn remove_attribute(&self, id: u32, name: String) {
        let _ = self.proxy.send_event(Command::RemoveAttribute { id, name });
    }

    #[napi]
    pub fn append_child(&self, parent: u32, child: u32) {
        let _ = self.proxy.send_event(Command::AppendChild { parent, child });
    }

    #[napi]
    pub fn insert_before(&self, parent: u32, child: u32, before: u32) {
        let _ = self.proxy.send_event(Command::InsertBefore { parent, child, before });
    }

    #[napi]
    pub fn remove_child(&self, parent: u32, child: u32) {
        let _ = self.proxy.send_event(Command::RemoveChild { parent, child });
    }

    #[napi]
    pub fn clear(&self) {
        let _ = self.proxy.send_event(Command::Clear);
    }

    #[napi]
    pub fn set_viewport_scroll(&self, y: f64) {
        let _ = self.proxy.send_event(Command::SetViewportScroll(y));
    }

    #[napi]
    pub fn parent(&self, id: u32) -> Option<u32> {
        let (tx, rx) = mpsc::channel();
        self.proxy.send_event(Command::Parent { id, reply: tx }).ok()?;
        rx.recv().ok().flatten()
    }

    #[napi]
    pub fn insert_text(&self, text: String) {
        let _ = self.proxy.send_event(Command::InsertText(text));
    }

    #[napi]
    pub fn ime_preedit(&self, text: String) {
        let _ = self.proxy.send_event(Command::ImePreedit(text));
    }

    #[napi]
    pub fn dispatch_click(&self, x: f64, y: f64) {
        let _ = self.proxy.send_event(Command::Click(x, y));
    }

    #[napi]
    pub fn dispatch_key(&self, key: String, ctrl: Option<bool>, shift: Option<bool>) {
        let _ = self.proxy.send_event(Command::Key {
            key,
            ctrl: ctrl.unwrap_or(false),
            shift: shift.unwrap_or(false),
        });
    }

    #[napi]
    pub fn focused_text(&self) -> Option<String> {
        let (tx, rx) = mpsc::channel();
        self.proxy.send_event(Command::FocusedText(tx)).ok()?;
        rx.recv().ok()
    }

    #[napi]
    pub fn render_png(&self) -> napi::Result<Buffer> {
        let (tx, rx) = mpsc::channel();
        self.proxy
            .send_event(Command::Capture(tx))
            .map_err(|err| napi::Error::from_reason(format!("window closed: {err}")))?;
        match rx.recv() {
            Ok(Ok(bytes)) => Ok(bytes.as_slice().into()),
            Ok(Err(err)) => Err(napi::Error::from_reason(err)),
            Err(err) => Err(napi::Error::from_reason(format!("capture: {err}"))),
        }
    }

    #[napi]
    pub fn poll_event(&self) -> Option<String> {
        let events = self.events.lock().ok()?;
        match events.try_recv() {
            Ok(event) => Some(event),
            Err(TryRecvError::Empty) | Err(TryRecvError::Disconnected) => None,
        }
    }

    #[napi]
    pub fn is_open(&self) -> bool {
        self.proxy.send_event(Command::Ping).is_ok()
    }

    #[napi]
    pub fn close(&self) {
        if let Ok(mut guard) = self.wake.lock() {
            *guard = None;
        }
        let _ = self.proxy.send_event(Command::Shutdown);
    }
}
