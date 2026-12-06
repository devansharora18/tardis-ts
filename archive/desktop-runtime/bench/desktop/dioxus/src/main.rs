use std::io::Write;

use dioxus::prelude::*;
use dioxus_native::{launch_cfg, LogicalSize, WindowAttributes};

fn main() {
    let attributes = WindowAttributes::default()
        .with_title("Dioxus Native")
        .with_surface_size(LogicalSize::new(1280, 800));
    launch_cfg(App, vec![], vec![Box::new(attributes)]);
}

#[component]
fn App() -> Element {
    let mut count = use_signal(|| 0);
    use_hook(|| {
        println!("READY");
        let _ = std::io::stdout().flush();
    });
    rsx! {
        main {
            style: "margin:0;font:14px/1.4 sans-serif;background:#fff;color:#1a1a19",
            header {
                style: "display:flex;gap:12px;padding:16px;align-items:center",
                strong { style: "font-size:18px", "Tardis benchmark" }
                button { onclick: move |_| count += 1, "count {count}" }
                input { placeholder: "type here", style: "margin-left:auto" }
            }
            div {
                style: "padding:0 16px",
                for index in 0..1000 {
                    Row { key: "{index}", index }
                }
            }
        }
    }
}

#[component]
fn Row(index: usize) -> Element {
    let background = if index % 2 == 0 { "#ffffff" } else { "#f4f4f2" };
    rsx! {
        div {
            style: "height:24px;line-height:24px;padding:0 8px;background:{background}",
            "row {index} — the quick brown fox jumps over the lazy dog"
        }
    }
}
