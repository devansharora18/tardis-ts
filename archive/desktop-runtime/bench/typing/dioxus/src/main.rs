use std::io::Write;

use dioxus::prelude::*;
use dioxus_native::{launch_cfg, LogicalSize, WindowAttributes};

fn main() {
    let attributes = WindowAttributes::default()
        .with_title("Dioxus Typing")
        .with_surface_size(LogicalSize::new(1280, 800));
    launch_cfg(App, vec![], vec![Box::new(attributes)]);
}

#[component]
fn App() -> Element {
    let mut text = use_signal(String::new);
    use_hook(|| {
        println!("READY");
        let _ = std::io::stdout().flush();
    });
    rsx! {
        main {
            style: "background:#ffffff;color:#1a1a19;min-height:800px;padding:20px;font:16px/1.5 sans-serif",
            h1 { style: "margin:0 0 10px;font-size:20px", "Typing latency" }
            textarea {
                value: "{text}",
                oninput: move |event| text.set(event.value()),
                style: "width:640px;height:100px;padding:8px;border:1px solid #999999;background:#ffffff;color:#1a1a19;font:16px/24px \"Liberation Mono\",monospace;resize:none",
            }
            div {
                style: "margin-top:12px;width:240px;height:24px;font-size:16px;line-height:24px;color:#0f766e",
                "keys {text().chars().count()}"
            }
        }
    }
}
