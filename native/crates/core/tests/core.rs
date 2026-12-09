use std::fs;

use tardis_ts_core::Engine;
use tiny_skia::Pixmap;

fn apply(engine: &mut Engine, ops: &str) {
    let json = format!(r##"{{"v":0,"frame":1,"ops":{ops}}}"##);
    engine
        .apply_json(&json)
        .unwrap_or_else(|err| panic!("patch failed: {err}"));
}

fn sample() -> Engine {
    let mut engine = Engine::new(400.0, 300.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"padding":20,"backgroundColor":"#ff0000"}},
          {"op":"create","id":2,"kind":"text","parent":1,"index":0},
          {"op":"text","id":2,"value":"Hello"},
          {"op":"style","id":2,"props":{"fontSize":24,"color":"#ffffff"}}
        ]"##,
    );
    engine
}

#[test]
fn layout_stretches_column_children_and_applies_padding() {
    let engine = sample();
    let dump = engine.dump().unwrap();
    let view = dump.nodes.iter().find(|node| node.id == 1).unwrap();
    assert_eq!(view.width, 400.0);
    assert!(view.height > 50.0, "height was {}", view.height);

    let text = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    assert_eq!(text.x, 20.0);
    assert_eq!(text.y, 20.0);
    assert!(text.width > 30.0 && text.width <= 360.0);
}

#[test]
fn text_measure_wraps_at_the_available_width() {
    let mut engine = Engine::new(120.0, 400.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"text","parent":0,"index":0},
          {"op":"text","id":1,"value":"hello world hello world hello world"},
          {"op":"style","id":1,"props":{"fontSize":18}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 1).unwrap();
    assert_eq!(text.width, 120.0);
    assert!(
        text.height > 30.0,
        "expected wrapped lines, got {}",
        text.height
    );
}

#[test]
fn fragments_are_transparent_to_layout() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"padding":10}},
          {"op":"create","id":2,"kind":"fragment","parent":1,"index":0},
          {"op":"create","id":3,"kind":"text","parent":2,"index":0},
          {"op":"text","id":3,"value":"inside"},
          {"op":"style","id":3,"props":{"fontSize":20}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 3).unwrap();
    assert_eq!(text.x, 10.0);
    assert_eq!(text.y, 10.0);
    assert!(text.height > 20.0);
}

#[test]
fn text_measure_inherits_font_size_from_its_parent() {
    let mut engine = Engine::new(500.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"flexDirection":"row","gap":10,"fontSize":12}},
          {"op":"create","id":2,"kind":"text","parent":1,"index":0},
          {"op":"text","id":2,"value":"abcdefghijklmnopqrstuvwxyz"},
          {"op":"create","id":3,"kind":"text","parent":1,"index":1},
          {"op":"text","id":3,"value":"abcdefghijklmnopqrstuvwxyz"},
          {"op":"style","id":3,"props":{"fontSize":12}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let inherited = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    let explicit = dump.nodes.iter().find(|node| node.id == 3).unwrap();
    assert!(
        (inherited.width - explicit.width).abs() < 2.0,
        "inherited {} vs explicit {}",
        inherited.width,
        explicit.width
    );
    assert!(inherited.width < 180.0, "measured at the default 16px");
}

#[test]
fn text_in_a_row_fragment_does_not_stretch_vertically() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":300,"height":100,"flexDirection":"row","alignItems":"center"}},
          {"op":"create","id":2,"kind":"fragment","parent":1,"index":0},
          {"op":"create","id":3,"kind":"text","parent":2,"index":0},
          {"op":"text","id":3,"value":"inside"},
          {"op":"style","id":3,"props":{"fontSize":10}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 3).unwrap();
    assert!(text.height < 20.0, "height was {}", text.height);
}

#[test]
fn align_self_stretch_overrides_parent_centering() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":200,"alignItems":"center"}},
          {"op":"create","id":2,"kind":"view","parent":1,"index":0},
          {"op":"style","id":2,"props":{"height":20,"alignSelf":"stretch"}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let child = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    assert_eq!(child.width, 200.0);
}

#[test]
fn borders_consume_layout_space() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":200,"padding":10,"borderWidth":2}},
          {"op":"create","id":2,"kind":"text","parent":1,"index":0},
          {"op":"text","id":2,"value":"inside"},
          {"op":"style","id":2,"props":{"fontSize":10}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    assert_eq!(text.x, 12.0);
}

#[test]
fn fragments_do_not_block_hits_on_their_children() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"padding":10,"flexDirection":"row"}},
          {"op":"create","id":2,"kind":"fragment","parent":1,"index":0},
          {"op":"create","id":3,"kind":"text","parent":2,"index":0},
          {"op":"text","id":3,"value":"inside"},
          {"op":"style","id":3,"props":{"fontSize":20}}
        ]"##,
    );
    engine.dump().unwrap();
    assert_eq!(engine.hit_test(15.0, 15.0), Some(3));
}

#[test]
fn resolves_italic_and_named_font_families() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"text","parent":0,"index":0},
          {"op":"text","id":1,"value":"Styled"},
          {"op":"style","id":1,"props":{"fontSize":18,"fontFamily":"Georgia","fontStyle":"italic"}}
        ]"##,
    );
    engine.dump().unwrap();
    let resolved = engine.scene.resolved_text(1);
    assert_eq!(resolved.family.as_deref(), Some("Georgia"));
    assert!(resolved.italic);
}

#[test]
fn pointer_events_none_passes_hits_through() {
    let mut engine = Engine::new(300.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"create","id":2,"kind":"text","parent":1,"index":0},
          {"op":"text","id":2,"value":"under"},
          {"op":"style","id":2,"props":{"fontSize":20}},
          {"op":"create","id":3,"kind":"view","parent":1,"index":1},
          {"op":"style","id":3,"props":{"position":"absolute","left":0,"top":0,"width":300,"height":200,"pointerEvents":"none"}}
        ]"##,
    );
    engine.dump().unwrap();
    assert_eq!(engine.hit_test(15.0, 15.0), Some(2));
}

#[test]
fn invalid_patch_leaves_the_scene_untouched() {
    let mut engine = sample();
    let before = engine.scene.nodes.len();
    let result = engine.apply_json(
        r##"{"v":0,"frame":2,"ops":[
          {"op":"create","id":9,"kind":"view","parent":777,"index":0}
        ]}"##,
    );
    assert!(result.is_err());
    assert_eq!(engine.scene.nodes.len(), before);
}

#[test]
fn destroy_removes_the_subtree() {
    let mut engine = sample();
    apply(
        &mut engine,
        r##"[
          {"op":"destroy","id":1}
        ]"##,
    );
    assert_eq!(engine.scene.nodes.len(), 1);
    assert!(engine.scene.nodes.contains_key(&0));
}

#[test]
fn renders_a_png_with_background_and_text_pixels() {
    let mut engine = sample();
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("frame.png");
    engine.render_png(path.to_str().unwrap()).unwrap();

    let bytes = fs::read(&path).unwrap();
    assert!(bytes.len() > 1000);
    assert_eq!(
        &bytes[0..8],
        &[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a]
    );

    let pixmap = Pixmap::load_png(&path).unwrap();
    let pixel = pixmap.pixel(5, 5).unwrap();
    assert!(
        pixel.red() > 200 && pixel.green() < 60,
        "background was not red"
    );

    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    let mut light = 0;
    for y in text.y as u32..(text.y + text.height) as u32 {
        for x in text.x as u32..(text.x + text.width.min(80.0)) as u32 {
            if let Some(pixel) = pixmap.pixel(x, y) {
                if pixel.red() > 200 && pixel.green() > 200 && pixel.blue() > 200 {
                    light += 1;
                }
            }
        }
    }
    assert!(light > 20, "expected white glyph pixels, found {light}");
}

#[test]
fn style_parser_rejects_bad_colors_without_mutating() {
    let mut engine = sample();
    let before = engine.scene.node(1).unwrap().style.background;
    let result = engine.apply_json(
        r##"{"v":0,"frame":3,"ops":[
          {"op":"style","id":1,"props":{"backgroundColor":"not-a-color"}}
        ]}"##,
    );
    assert!(result.is_err());
    assert_eq!(engine.scene.node(1).unwrap().style.background, before);
}

#[test]
fn supports_row_layout_and_gap() {
    let mut engine = Engine::new(200.0, 100.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"flexDirection":"row","gap":10,"padding":10}},
          {"op":"create","id":2,"kind":"view","parent":1,"index":0},
          {"op":"style","id":2,"props":{"width":40,"height":20,"backgroundColor":"#00ff00"}},
          {"op":"create","id":3,"kind":"view","parent":1,"index":1},
          {"op":"style","id":3,"props":{"width":40,"height":20,"backgroundColor":"#0000ff"}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let first = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    let second = dump.nodes.iter().find(|node| node.id == 3).unwrap();
    assert_eq!(first.x, 10.0);
    assert_eq!(second.x, 60.0);
}

#[test]
fn clips_overflow_hidden_children_to_the_parent() {
    let mut engine = Engine::new(200.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":100,"height":100,"overflow":"hidden"}},
          {"op":"create","id":2,"kind":"view","parent":1,"index":0},
          {"op":"style","id":2,"props":{"position":"absolute","top":50,"left":0,"width":100,"height":100,"backgroundColor":"#ff0000"}}
        ]"##,
    );
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("clip.png");
    engine.render_png(path.to_str().unwrap()).unwrap();
    let pixmap = Pixmap::load_png(&path).unwrap();
    let inside = pixmap.pixel(10, 60).unwrap();
    assert!(inside.red() > 200 && inside.green() < 60);
    let outside = pixmap.pixel(10, 120).unwrap();
    assert!(outside.red() < 60, "child leaked below the clip");
}

#[test]
fn renders_png_images() {
    use tardis_ts_core::scene::{Node, NodeKind};

    let dir = tempfile::tempdir().unwrap();
    let image_path = dir.path().join("red.png");
    let mut image = Pixmap::new(2, 2).unwrap();
    {
        let red = tiny_skia::PremultipliedColorU8::from_rgba(255, 0, 0, 255).unwrap();
        for pixel in image.pixels_mut() {
            *pixel = red;
        }
    }
    image.save_png(&image_path).unwrap();

    let mut engine = Engine::new(20.0, 20.0);
    let mut node = Node::new(1, NodeKind::Image);
    node.parent = Some(0);
    node.src = Some(image_path.to_string_lossy().to_string());
    node.style.width = Some(10.0);
    node.style.height = Some(10.0);
    engine.scene.nodes.insert(1, node);
    engine.scene.nodes.get_mut(&0).unwrap().children.push(1);
    engine.relayout().unwrap();

    let frame_path = dir.path().join("frame.png");
    engine.render_png(frame_path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&frame_path).unwrap();
    let pixel = frame.pixel(5, 5).unwrap();
    assert!(pixel.red() > 200 && pixel.green() < 60);
    let outside = frame.pixel(15, 15).unwrap();
    assert!(outside.red() < 60);
}

#[test]
fn renders_raw_rgba_images_at_their_layout_rect() {
    use tardis_ts_core::scene::{Node, NodeKind};

    let mut engine = Engine::new(20.0, 20.0);
    let mut node = Node::new(1, NodeKind::Image);
    node.parent = Some(0);
    node.style.width = Some(10.0);
    node.style.height = Some(10.0);
    engine.scene.nodes.insert(1, node);
    engine.scene.nodes.get_mut(&0).unwrap().children.push(1);
    engine
        .set_image_rgba(1, 2, 2, [255, 0, 0, 255].repeat(4))
        .unwrap();
    engine.relayout().unwrap();

    let dir = tempfile::tempdir().unwrap();
    let frame_path = dir.path().join("raw.png");
    engine.render_png(frame_path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&frame_path).unwrap();
    let pixel = frame.pixel(5, 5).unwrap();
    assert!(pixel.red() > 200 && pixel.green() < 60);
    let outside = frame.pixel(15, 15).unwrap();
    assert!(outside.red() < 60);
}

#[test]
fn renders_png_images_at_their_layout_rect() {
    use tardis_ts_core::scene::{Node, NodeKind};

    let dir = tempfile::tempdir().unwrap();
    let image_path = dir.path().join("red.png");
    let mut image = Pixmap::new(2, 2).unwrap();
    {
        let red = tiny_skia::PremultipliedColorU8::from_rgba(255, 0, 0, 255).unwrap();
        for pixel in image.pixels_mut() {
            *pixel = red;
        }
    }
    image.save_png(&image_path).unwrap();

    let mut engine = Engine::new(30.0, 30.0);
    let mut frame = Node::new(1, NodeKind::View);
    frame.parent = Some(0);
    frame.style.padding.left = 7.0;
    frame.style.padding.top = 9.0;
    engine.scene.nodes.insert(1, frame);
    engine.scene.nodes.get_mut(&0).unwrap().children.push(1);

    let mut node = Node::new(2, NodeKind::Image);
    node.parent = Some(1);
    node.src = Some(image_path.to_string_lossy().to_string());
    node.style.width = Some(10.0);
    node.style.height = Some(10.0);
    engine.scene.nodes.insert(2, node);
    engine.scene.nodes.get_mut(&1).unwrap().children.push(2);
    engine.relayout().unwrap();

    let frame_path = dir.path().join("frame.png");
    engine.render_png(frame_path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&frame_path).unwrap();
    let pixel = frame.pixel(10, 12).unwrap();
    assert!(pixel.red() > 200 && pixel.green() < 60);
    let above = frame.pixel(10, 4).unwrap();
    assert!(above.red() < 60, "image painted above its rect");
}

#[test]
fn stores_accessibility_attributes() {
    let mut engine = Engine::new(200.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"a11y","id":1,"props":{"role":"textbox","aria-label":"Name"}}
        ]"##,
    );
    let node = engine.scene.node(1).unwrap();
    assert_eq!(
        node.a11y.get("role").and_then(|value| value.as_str()),
        Some("textbox")
    );
    assert_eq!(
        node.a11y.get("aria-label").and_then(|value| value.as_str()),
        Some("Name")
    );

    // A11y-only patches update in place, without a structural rebuild.
    apply(
        &mut engine,
        r##"[
          {"op":"a11y","id":1,"props":{"aria-label":"Full name"}}
        ]"##,
    );
    assert_eq!(
        engine
            .scene
            .node(1)
            .unwrap()
            .a11y
            .get("aria-label")
            .and_then(|value| value.as_str()),
        Some("Full name")
    );
}

#[test]
fn renders_at_hidpi_scale() {
    use tardis_ts_core::scene::{Node, NodeKind};

    let mut engine = Engine::new(20.0, 20.0);
    engine.set_scale(2.0);
    let mut node = Node::new(1, NodeKind::View);
    node.parent = Some(0);
    node.style.width = Some(10.0);
    node.style.height = Some(10.0);
    node.style.background = Some(tardis_ts_core::Color::rgb(0xff, 0, 0));
    engine.scene.nodes.insert(1, node);
    engine.scene.nodes.get_mut(&0).unwrap().children.push(1);
    engine.relayout().unwrap();

    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("hidpi.png");
    engine.render_png(path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&path).unwrap();
    assert_eq!((frame.width(), frame.height()), (40, 40));
    let inside = frame.pixel(15, 15).unwrap();
    assert!(inside.red() > 200 && inside.green() < 60);
    let outside = frame.pixel(25, 25).unwrap();
    assert!(outside.red() < 60);
}

#[test]
fn paints_text_background_behind_glyphs() {
    let mut engine = Engine::new(200.0, 100.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"padding":10,"backgroundColor":"#000000"}},
          {"op":"create","id":2,"kind":"text","parent":1,"index":0},
          {"op":"text","id":2,"value":"M"},
          {"op":"style","id":2,"props":{"fontSize":40,"backgroundColor":"#ff0000","color":"#00ff00"}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("text-bg.png");
    engine.render_png(path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&path).unwrap();
    let x = text.x as u32 + 2;
    let y = text.y as u32 + 2;
    let pixel = frame.pixel(x, y).unwrap();
    assert!(
        pixel.red() > 200 && pixel.green() < 60,
        "expected red background at {x},{y}, got {:?}",
        (pixel.red(), pixel.green(), pixel.blue())
    );
}

#[test]
fn focus_op_tracks_and_validates_the_focused_node() {
    let mut engine = Engine::new(100.0, 100.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","tag":"button","parent":0,"index":0},
          {"op":"focus","id":1}
        ]"##,
    );
    assert_eq!(engine.scene.focused, Some(1));

    let before = engine.scene.focused;
    let err = engine
        .apply_json(r##"{"v":0,"frame":2,"ops":[{"op":"focus","id":99}]}"##)
        .unwrap_err();
    assert!(err.contains("does not exist"));
    assert_eq!(engine.scene.focused, before);
}

#[test]
fn ellipsis_truncates_to_the_available_width() {
    let mut text = tardis_ts_core::TextEngine::new();
    let short = text.ellipsize("Hi", 16.0, 400, None, false, 100.0);
    assert_eq!(short, "Hi");

    let long = text.ellipsize("Hello wonderful world", 16.0, 400, None, false, 60.0);
    assert!(
        long.ends_with('\u{2026}'),
        "expected ellipsis, got {long:?}"
    );
    assert!(long.chars().count() < "Hello wonderful world".chars().count());

    let narrow = text.ellipsize("Hello", 16.0, 400, None, false, 1.0);
    assert_eq!(narrow, "\u{2026}");
}

#[test]
fn draws_view_borders_inside_the_box() {
    let mut engine = Engine::new(40.0, 40.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":20,"height":20,"backgroundColor":"#000000","borderWidth":4,"borderColor":"#ff0000"}}
        ]"##,
    );
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("border.png");
    engine.render_png(path.to_str().unwrap()).unwrap();
    let frame = Pixmap::load_png(&path).unwrap();
    let edge = frame.pixel(1, 10).unwrap();
    assert!(
        edge.red() > 200 && edge.green() < 60,
        "edge not red: {edge:?}"
    );
    let center = frame.pixel(10, 10).unwrap();
    assert!(center.red() < 60, "center not black: {center:?}");
}

#[test]
fn render_rgba_returns_opaque_rgba_bytes() {
    let mut engine = Engine::new(2.0, 2.0);
    engine.relayout().unwrap();
    let (pixels, width, height) = engine.render_rgba().unwrap();
    assert_eq!((width, height), (2, 2));
    assert_eq!(pixels.len(), 2 * 2 * 4);
    assert_eq!(&pixels[0..4], &[0x0a, 0x0a, 0x0a, 0xff]);
}

#[test]
fn parses_transparent_colors() {
    let color = tardis_ts_core::Color::parse("transparent").unwrap();
    assert_eq!(color.a, 0);
}

#[test]
fn column_text_stretches_before_wrapping() {
    let mut engine = Engine::new(200.0, 200.0);
    apply(
        &mut engine,
        r##"[
          {"op":"create","id":1,"kind":"view","parent":0,"index":0},
          {"op":"style","id":1,"props":{"width":100,"padding":8}},
          {"op":"create","id":2,"kind":"text","tag":"span","parent":1,"index":0},
          {"op":"text","id":2,"value":"A long paragraph that must wrap across more than one line at this width."},
          {"op":"style","id":2,"props":{"fontSize":14,"lineHeight":22}}
        ]"##,
    );
    let dump = engine.dump().unwrap();
    let text = dump.nodes.iter().find(|node| node.id == 2).unwrap();
    assert_eq!(text.width, 84.0);
    assert!(text.height >= 44.0, "height was {}", text.height);
}
