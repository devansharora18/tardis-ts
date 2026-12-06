use winit::event::{Event, WindowEvent};
use winit::event_loop::EventLoop;

pub fn run() -> Result<(), String> {
    let event_loop = EventLoop::new()
        .map_err(|err| format!("event loop: {err}"))?;

    event_loop.run(|event, elwt| {
        if let Event::WindowEvent { event, .. } = event {
            if let WindowEvent::CloseRequested = event {
                elwt.exit();
            }
        }
    })
}
