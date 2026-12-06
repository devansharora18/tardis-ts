use tardis_compiler::{codegen, parse};

#[test]
fn counter_generates_native_rust() {
    let source = include_str!("../fixtures/counter.tsx");
    let app = parse::compile(source).expect("parse counter");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_state(0i64)"));
    assert!(rust.contains("on_click"));
    assert!(rust.contains("Counter"));
    assert!(rust.contains("__count"));
}

#[test]
fn controlled_input_generates_input_handler() {
    let source = include_str!("../fixtures/input.tsx");
    let app = parse::compile(source).expect("parse input");
    let rust = codegen::generate(&app);
    assert!(rust.contains("on_input"));
    assert!(rust.contains("use_state(String::from(\"\"))"));
    assert!(rust.contains("value"));
}

#[test]
fn array_from_generates_a_list() {
    let source = include_str!("../fixtures/list.tsx");
    let app = parse::compile(source).expect("parse list");
    let rust = codegen::generate(&app);
    assert!(rust.contains("extend((0..1000)"));
    assert!(rust.contains("row"));
}

#[test]
fn components_are_inlined_with_props() {
    let source = include_str!("../fixtures/components.tsx");
    let app = parse::compile(source).expect("parse components");
    let rust = codegen::generate(&app);
    assert!(rust.contains("Tardis benchmark"));
    assert!(rust.contains("count"));
    assert!(!rust.contains("fn Header"));
    assert!(!rust.contains("fn Row"));
}

#[test]
fn conditional_jsx_generates_child_if() {
    let source = include_str!("../fixtures/conditional.tsx");
    let app = parse::compile(source).expect("parse conditional");
    let rust = codegen::generate(&app);
    assert!(rust.contains("child_if("));
    assert!(rust.contains("child_if_else("));
}

#[test]
fn stateful_components_get_unique_state_slots() {
    let source = include_str!("../fixtures/stateful-components.tsx");
    let app = parse::compile(source).expect("parse stateful components");
    let rust = codegen::generate(&app);
    assert!(rust.contains("counter0_count"));
    assert!(rust.contains("counter1_count"));
    assert!(rust.contains("use_state(0i64)"));
}

#[test]
fn children_are_inlined_into_the_component_slot() {
    let source = include_str!("../fixtures/children.tsx");
    let app = parse::compile(source).expect("parse children");
    let rust = codegen::generate(&app);
    assert!(rust.contains("Counter"));
    assert!(!rust.contains("children"));
}

#[test]
fn effects_generate_use_effect() {
    let source = include_str!("../fixtures/effect.tsx");
    let app = parse::compile(source).expect("parse effect");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_effect(vec![]"));
    assert!(rust.contains("ready.set"));
}

#[test]
fn effect_dependencies_capture_referenced_state() {
    let source = include_str!("../fixtures/effect-deps.tsx");
    let app = parse::compile(source).expect("parse effect deps");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_effect(vec![format!"));
    assert!(rust.contains("__count"));
    assert!(rust.contains("__last"));
}

#[test]
fn component_effects_get_their_own_slots() {
    let source = include_str!("../fixtures/component-effect.tsx");
    let app = parse::compile(source).expect("parse component effects");
    let rust = codegen::generate(&app);
    assert!(rust.contains("status0_ready"));
    assert!(rust.contains("status1_ready"));
    assert_eq!(rust.matches("use_effect(").count(), 2);
}

#[test]
fn dynamic_style_values_generate_format_strings() {
    let source = include_str!("../fixtures/dynamic-style.tsx");
    let app = parse::compile(source).expect("parse dynamic style");
    let rust = codegen::generate(&app);
    assert!(rust.contains("background:{}"));
    assert!(rust.contains("format!"));
}

#[test]
fn conditional_text_lowers_to_an_expression() {
    let source = include_str!("../fixtures/conditional-text.tsx");
    let app = parse::compile(source).expect("parse conditional text");
    let rust = codegen::generate(&app);
    assert!(rust.contains("if"));
    assert!(rust.contains("off"));
}

#[test]
fn state_arrays_map_into_native_lists() {
    let source = include_str!("../fixtures/state-array.tsx");
    let app = parse::compile(source).expect("parse state array");
    let rust = codegen::generate(&app);
    assert!(rust.contains("items.get()"));
    assert!(rust.contains("into_iter()"));
    assert!(rust.contains("vec![String::from"));
}

#[test]
fn state_array_spread_and_length_compile() {
    let source = include_str!("../fixtures/state-array-add.tsx");
    let app = parse::compile(source).expect("parse state array add");
    let rust = codegen::generate(&app);
    assert!(rust.contains("__array.extend"));
    assert!(rust.contains("__array.push"));
    assert!(rust.contains(".get().len() as i64"));
}

#[test]
fn state_array_filter_compiles() {
    let source = include_str!("../fixtures/state-array-filter.tsx");
    let app = parse::compile(source).expect("parse filter");
    let rust = codegen::generate(&app);
    assert!(rust.contains(".filter("));
    assert!(rust.contains("collect::<Vec<_>>"));
}

#[test]
fn object_arrays_compile_fields_and_filters() {
    let source = include_str!("../fixtures/state-objects.tsx");
    let app = parse::compile(source).expect("parse object array");
    let rust = codegen::generate(&app);
    assert!(rust.contains(".filter("));
    assert!(rust.contains("task."));
}

#[test]
fn state_array_map_supports_index() {
    let source = include_str!("../fixtures/state-array-index.tsx");
    let app = parse::compile(source).expect("parse indexed map");
    let rust = codegen::generate(&app);
    assert!(rust.contains(".enumerate()"));
    assert!(rust.contains("index"));
}

#[test]
fn derived_locals_capture_lists_and_values() {
    let source = include_str!("../fixtures/locals.tsx");
    let app = parse::compile(source).expect("parse locals");
    let rust = codegen::generate(&app);
    assert!(rust.contains("let done ="));
    assert!(rust.contains("let remaining ="));
    assert!(rust.contains("(done).into_iter()"));
    assert!(rust.contains("__done"));
}

#[test]
fn state_array_slice_compiles() {
    let source = include_str!("../fixtures/state-array-slice.tsx");
    let app = parse::compile(source).expect("parse slice");
    let rust = codegen::generate(&app);
    assert!(rust.contains(".to_vec()"));
    assert!(rust.contains("__start"));
}

#[test]
fn nested_object_fields_compile() {
    let source = include_str!("../fixtures/nested-objects.tsx");
    let app = parse::compile(source).expect("parse nested objects");
    let rust = codegen::generate(&app);
    assert!(rust.contains("user."));
    assert!(rust.contains(".filter("));
}

#[test]
fn component_locals_compile_into_scoped_blocks() {
    let source = include_str!("../fixtures/component-locals.tsx");
    let app = parse::compile(source).expect("parse component locals");
    let rust = codegen::generate(&app);
    assert!(rust.contains("let status ="));
    assert!(rust.contains("{ let status"));
}

#[test]
fn usememo_lowers_to_a_local() {
    let source = include_str!("../fixtures/use-memo.tsx");
    let app = parse::compile(source).expect("parse useMemo");
    let rust = codegen::generate(&app);
    assert!(rust.contains("let total ="));
    assert!(!rust.contains("use_memo"));
}

#[test]
fn stateful_rows_compile_to_keyed_state() {
    let source = include_str!("../fixtures/keyed-rows.tsx");
    let app = parse::compile(source).expect("parse keyed rows");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_state_keyed"));
    assert!(rust.contains("row0_count:"));
    assert!(!rust.contains("let row0_count = cx.use_state("));
}

#[test]
fn stateful_rows_compile_to_keyed_effects() {
    let source = include_str!("../fixtures/keyed-rows.tsx");
    let app = parse::compile(source).expect("parse keyed effects");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_effect_keyed"));
    assert!(rust.contains("row0.effect0"));
}

#[test]
fn app_effects_can_depend_on_locals() {
    let source = include_str!("../fixtures/effect-local-deps.tsx");
    let app = parse::compile(source).expect("parse local effect deps");
    let rust = codegen::generate(&app);
    assert!(rust.find("let doubled").unwrap() < rust.find("use_effect").unwrap());
    assert!(rust.contains("__doubled"));
}

#[test]
fn stateful_components_compile_inside_conditionals() {
    let source = include_str!("../fixtures/conditional-state.tsx");
    let app = parse::compile(source).expect("parse conditional state");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_state_keyed"));
    assert!(rust.contains("child_if("));
    assert!(rust.contains("|| {"));
}

#[test]
fn compile_errors_include_source_lines() {
    let source = r#"import { useState } from 'react'

function Row() {
  const [n, setN] = useState(0)
  return <span>{n}</span>
}

export default function App() {
  const [items, setItems] = useState([{ id: 'a' }])
  return (
    <main>
      <div>{items.map((item) => <Row />)}</div>
    </main>
  )
}
"#;
    let error = parse::compile(source).expect_err("hooks in a keyless list");
    assert!(error.contains("line 12:"), "{error}");
    assert!(error.contains("key prop or an index parameter"), "{error}");
}

#[test]
fn state_and_effect_errors_include_source_lines() {
    let state = "import { useState } from 'react'\n\nexport default function App() {\n  const [count] = useState(0)\n  return <main>{count}</main>\n}\n";
    let error = parse::compile(state).expect_err("missing setter");
    assert!(error.contains("line 4:"), "{error}");

    let effect = "import { useEffect, useState } from 'react'\n\nexport default function App() {\n  const [count, setCount] = useState(0)\n  useEffect(() => setCount(count + 1))\n  return <main>{count}</main>\n}\n";
    let error = parse::compile(effect).expect_err("missing deps");
    assert!(error.contains("line 5:"), "{error}");
}

#[test]
fn syntax_errors_include_source_lines() {
    let source = "import { useState } from 'react'\n\nexport default function App() {\n  return <main>oops</main\n}\n";
    let error = parse::compile(source).expect_err("unclosed tag");
    assert!(error.contains("parse error:"), "{error}");
    assert!(error.contains("line 5:"), "{error}");
}

#[test]
fn keyed_rows_emit_dom_keys() {
    let source = include_str!("../fixtures/keyed-rows.tsx");
    let app = parse::compile(source).expect("parse keyed dom");
    let rust = codegen::generate(&app);
    assert!(rust.contains(".key("));
    assert!(rust.contains("to_string()"));
}

#[test]
fn index_keys_keep_positional_patching() {
    let source = include_str!("../fixtures/list.tsx");
    let app = parse::compile(source).expect("parse index keys");
    let rust = codegen::generate(&app);
    assert!(!rust.contains(".key("));
}

#[test]
fn stateless_components_get_keyed_effects() {
    let source = include_str!("../fixtures/stateless-effects.tsx");
    let app = parse::compile(source).expect("parse stateless effects");
    let rust = codegen::generate(&app);
    assert!(rust.contains("use_effect_keyed"));
    assert!(rust.contains(".effect0"));
}

#[test]
fn effect_cleanup_compiles() {
    let source = include_str!("../fixtures/effect-cleanup.tsx");
    let app = parse::compile(source).expect("parse effect cleanup");
    let rust = codegen::generate(&app);
    assert!(rust.contains("Some(Box::new("));
    assert!(rust.contains("use_effect_keyed"));
}

#[test]
fn negative_slice_indexes_compile() {
    let source = include_str!("../fixtures/state-array-slice-negative.tsx");
    let app = parse::compile(source).expect("parse negative slices");
    let rust = codegen::generate(&app);
    assert!(rust.contains("__len + __i"));
    assert!(rust.contains("__end.max(__start)"));
}
