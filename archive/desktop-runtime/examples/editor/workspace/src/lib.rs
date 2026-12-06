pub mod window;

use blitz_dom::BaseDocument;

pub fn document(html: &str) -> BaseDocument {
    let mut doc = parse(html);
    doc.resolve(0.0);
    doc
}

pub fn paint(doc: &mut BaseDocument) {
    let scene = build_scene(doc);
    render_cpu(scene);
}
