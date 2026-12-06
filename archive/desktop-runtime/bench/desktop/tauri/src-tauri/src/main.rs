// Tauri host for the shared benchmark app. The page calls `ready` after two
// animation frames; this command snapshots the WebKitGTK view, writes the PNG
// and exits so the parent harness can measure startup and memory.
use webkit2gtk::gio;
use webkit2gtk::{SnapshotOptions, SnapshotRegion, WebViewExt};

#[tauri::command]
fn ready(window: tauri::WebviewWindow, app: tauri::AppHandle) {
    let out = match std::env::var("BENCH_OUT") {
        Ok(out) => out,
        Err(error) => {
            eprintln!("BENCH_OUT: {error}");
            app.exit(2);
            return;
        }
    };

    let callback_app = app.clone();
    let result = window.with_webview(move |webview| {
        webview.inner().snapshot(
            SnapshotRegion::Visible,
            SnapshotOptions::NONE,
            None::<&gio::Cancellable>,
            move |result| match result {
                Ok(surface) => {
                    let mut png = Vec::new();
                    match surface.write_to_png(&mut png) {
                        Ok(()) => match std::fs::write(&out, png) {
                            Ok(()) => callback_app.exit(0),
                            Err(error) => {
                                eprintln!("write {out}: {error}");
                                callback_app.exit(1);
                            }
                        },
                        Err(error) => {
                            eprintln!("encode png: {error}");
                            callback_app.exit(1);
                        }
                    }
                }
                Err(error) => {
                    eprintln!("snapshot: {error}");
                    callback_app.exit(1);
                }
            },
        );
    });

    if let Err(error) = result {
        eprintln!("with_webview: {error}");
        app.exit(1);
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![ready])
        .run(tauri::generate_context!())
        .expect("tauri app");
}
