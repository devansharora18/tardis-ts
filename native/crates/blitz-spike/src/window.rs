//! A Node-owned native window. The document and winit loop live on a dedicated
//! thread; Node sends DOM commands and polls click events. Linux-only for now:
//! winit requires the main thread on macOS/Windows.

use std::collections::HashMap;
use std::num::NonZeroU32;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc::{self, Receiver, Sender, TryRecvError};
use std::sync::{Arc, Mutex};
use std::thread;

use blitz_dom::{BaseDocument, NodeId, Point};
use blitz_dom::{ns, LocalName, QualName};
use napi::bindgen_prelude::Buffer;
use napi_derive::napi;
use raw_window_handle::{DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, WindowHandle};
use winit::dpi::LogicalSize;
use winit::event::{ElementState, Event, MouseButton, MouseScrollDelta, WindowEvent};
use winit::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use winit::window::{Window, WindowBuilder};

use crate::{apply_sticky, document, encode_png, paint_cpu};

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
    Parent { id: u32, reply: Sender<Option<u32>> },
    Click(f64, f64),
    Capture(Sender<Result<Vec<u8>, String>>),
    Shutdown,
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

fn hit_target(doc: &BaseDocument, handles: &HashMap<u32, NodeId>, x: f64, y: f64) -> Option<u32> {
    doc.element_from_point(x as f32, y as f32)
        .and_then(|node| handles.iter().find_map(|(id, &value)| (value == node).then_some(*id)))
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
            }
        }
        Command::InsertBefore { parent, child, before } => {
            let _ = parent;
            if let (Some(&child), Some(&before)) = (handles.get(&child), handles.get(&before)) {
                doc.mutate().insert_nodes_before(before, &[child]);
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
        Command::Parent { .. } | Command::Click(_, _) | Command::Capture(_) | Command::Shutdown => {}
    }
}

#[napi]
pub struct NativeWindow {
    proxy: EventLoopProxy<Command>,
    events: Mutex<Receiver<String>>,
    next: AtomicU32,
}

#[napi]
impl NativeWindow {
    #[napi(constructor)]
    pub fn new(width: Option<u32>, height: Option<u32>) -> napi::Result<Self> {
        let width = width.unwrap_or(1280);
        let height = height.unwrap_or(800);
        let (ready_tx, ready_rx) = mpsc::sync_channel::<Result<EventLoopProxy<Command>, String>>(1);
        let (event_tx, event_rx) = mpsc::channel::<String>();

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
            let mut doc = document("", width, height);
            let mut handles = HashMap::new();
            if let Some(body) = body_node(&doc) {
                handles.insert(1, body);
            }
            let _ = ready_tx.send(Ok(proxy.clone()));

            let mut cursor = (0.0_f64, 0.0_f64);
            event_loop
                .run(move |event, elwt| {
                    elwt.set_control_flow(ControlFlow::Wait);
                    match event {
                        Event::UserEvent(command) => match command {
                            Command::Parent { id, reply } => {
                                let parent = handles.get(&id).and_then(|&node| doc.get_node(node)).and_then(|node| node.parent).and_then(|parent| {
                                    handles.iter().find_map(|(id, &value)| (value == parent).then_some(*id))
                                });
                                let _ = reply.send(parent);
                            }
                            Command::Click(x, y) => {
                                doc.resolve(0.0);
                                if let Some(target) = hit_target(&doc, &handles, x, y) {
                                    let _ = event_tx.send(format!("{{\"type\":\"click\",\"target\":{target}}}"));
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
                            WindowEvent::Resized(size) => {
                                window.request_redraw();
                                let _ = size;
                            }
                            WindowEvent::CursorMoved { position, .. } => {
                                cursor = (position.x, position.y);
                            }
                            WindowEvent::MouseInput {
                                state: ElementState::Pressed,
                                button: MouseButton::Left,
                                ..
                            } => {
                                doc.resolve(0.0);
                                if let Some(target) = hit_target(&doc, &handles, cursor.0, cursor.1) {
                                    let _ = event_tx.send(format!("{{\"type\":\"click\",\"target\":{target}}}"));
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
                                window.request_redraw();
                            }
                            WindowEvent::RedrawRequested => {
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

        Ok(NativeWindow { proxy, events: Mutex::new(event_rx), next: AtomicU32::new(2) })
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
    pub fn dispatch_click(&self, x: f64, y: f64) {
        let _ = self.proxy.send_event(Command::Click(x, y));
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
    pub fn close(&self) {
        let _ = self.proxy.send_event(Command::Shutdown);
    }
}
