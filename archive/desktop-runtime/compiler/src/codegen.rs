use crate::model::{
    expr_type, AppModel, ArrayItem, AttrValue, ChildModel, ElementModel, Expr, HandlerModel,
    StateModel, StyleModel, StylePart, ValueType,
};

pub fn generate(app: &AppModel) -> String {
    let mut output = String::new();
    output.push_str("use tardis_runtime::{run, Context, Element};\n\n");
    output.push_str("fn main() {\n    run(app);\n}\n\n");
    output.push_str("fn app(cx: &mut Context) -> Element {\n");
    for state in &app.states {
        if state.keyed {
            continue;
        }
        output.push_str(&format!(
            "    let {} = cx.use_state({});\n",
            state.name,
            initial_rust(state)
        ));
    }
    for local in &app.locals {
        let value = strip_parens(&local.expr, expr_rust(&local.expr, &app.states, None));
        output.push_str(&format!("    let {} = {};\n", local.name, value));
    }
    for effect in &app.effects {
        let deps = effect_deps_rust(&effect.deps, &app.states);
        output.push_str(&format!(
            "    cx.use_effect(vec![{deps}], {}, {});\n",
            handler_rust(&effect.handler, &app.states, false),
            cleanup_rust(&effect.cleanup, &app.states)
        ));
    }
    output.push_str("    ");
    output.push_str(&element_rust(&app.root, &app.states));
    output.push_str("\n}\n");
    output
}

fn cleanup_rust(cleanup: &Option<HandlerModel>, states: &[StateModel]) -> String {
    match cleanup {
        Some(handler) => format!("Some(Box::new({}))", handler_rust(handler, states, false)),
        None => "None".into(),
    }
}

fn effect_deps_rust(deps: &[Expr], states: &[StateModel]) -> String {
    deps.iter()
        .map(|dependency| {
            format!(
                "format!(\"{{:?}}\", {})",
                expr_rust(dependency, states, None)
            )
        })
        .collect::<Vec<_>>()
        .join(", ")
}

fn initial_rust(state: &StateModel) -> String {
    initial_value_rust(&state.initial)
}

fn initial_value_rust(initial: &Expr) -> String {
    match initial {
        Expr::Int(value) => format!("{value}i64"),
        Expr::Float(value) => format!("{value}f64"),
        Expr::Str(value) => format!("String::from({value:?})"),
        Expr::Bool(value) => value.to_string(),
        Expr::Array(items) => array_rust(items, &[], None),
        Expr::ListLength(inner) => format!("({}.len() as i64)", expr_rust(inner, &[], None)),
        Expr::Filter {
            list,
            parameter,
            predicate,
        } => {
            let predicate = strip_parens(predicate, expr_rust(predicate, &[], None));
            format!(
                "({}.into_iter().filter(|{parameter}| {{ let {parameter} = {parameter}.clone(); {predicate} }}).collect::<Vec<_>>())",
                expr_rust(list, &[], None)
            )
        }
        Expr::Neg(inner) => format!("-{}", expr_rust(inner, &[], None)),
        other => expr_rust(other, &[], None),
    }
}

fn element_rust(element: &ElementModel, states: &[StateModel]) -> String {
    let body = element_body_rust(element, states);
    let mut lets = String::new();
    for state in &element.keyed_states {
        lets.push_str(&format!(
            "let {} = cx.use_state_keyed(format!(\"{}:{{:?}}\", {}), {}); ",
            state.signal,
            state.signal,
            expr_rust(&state.key, states, None),
            initial_value_rust(&state.initial)
        ));
    }
    for local in &element.locals {
        lets.push_str(&format!(
            "let {} = {}; ",
            local.name,
            strip_parens(&local.expr, expr_rust(&local.expr, states, None))
        ));
    }
    for effect in &element.keyed_effects {
        lets.push_str(&format!(
            "cx.use_effect_keyed(format!(\"{}:{{:?}}\", {}), vec![{}], {}, {}); ",
            effect.prefix,
            expr_rust(&effect.key, states, None),
            effect_deps_rust(&effect.deps, states),
            handler_rust(&effect.handler, states, false),
            cleanup_rust(&effect.cleanup, states)
        ));
    }
    if lets.is_empty() {
        body
    } else {
        format!("{{ {lets}{body} }}")
    }
}

fn element_body_rust(element: &ElementModel, states: &[StateModel]) -> String {
    let mut output = format!("Element::new({:?})", element.tag);
    if let Some(key) = &element.key {
        match key {
            AttrValue::Static(value) => output.push_str(&format!(".key({value:?})")),
            AttrValue::Expr(Expr::Index(_) | Expr::Int(_)) => {}
            AttrValue::Expr(expr) => output.push_str(&format!(
                ".key(({}).to_string())",
                expr_rust(expr, states, None)
            )),
        }
    }
    if let Some(style) = &element.style {
        output.push_str(&format!(".style({})", style_rust(style, states)));
    }
    for (name, value) in &element.attrs {
        if name == "key" || (element.tag == "textarea" && name == "value") {
            continue;
        }
        match value {
            AttrValue::Static(value) => output.push_str(&format!(".attr({name:?}, {value:?})")),
            AttrValue::Expr(expr) => {
                let rendered = expr_rust(expr, states, None);
                let value = if expr_type(expr, states) == ValueType::Str {
                    rendered
                } else {
                    format!("({rendered}).to_string()")
                };
                output.push_str(&format!(".attr({name:?}, {value})"));
            }
        }
    }
    if let Some(handler) = &element.click {
        output.push_str(&format!(
            ".on_click({})",
            handler_rust(handler, states, false)
        ));
    }
    if let Some(handler) = &element.input {
        output.push_str(&format!(
            ".on_input({})",
            handler_rust(handler, states, true)
        ));
    }

    let mut text_parts: Vec<TextPart> = Vec::new();
    for child in &element.children {
        match child {
            ChildModel::Text(text) => text_parts.push(TextPart::Static(text.clone())),
            ChildModel::Expr(expr) => text_parts.push(TextPart::Dynamic(expr.clone())),
            ChildModel::Element(child) => {
                flush_text(&mut output, &mut text_parts, states);
                output.push_str(&format!(".child({})", element_rust(child, states)));
            }
            ChildModel::List {
                count,
                index,
                element,
            } => {
                flush_text(&mut output, &mut text_parts, states);
                output.push_str(&format!(
                    ".extend((0..{count}).map(|{index}| {}))",
                    element_rust(element, states)
                ));
            }
            ChildModel::LocalMap {
                local,
                item,
                index,
                element,
            } => {
                flush_text(&mut output, &mut text_parts, states);
                if let Some(index) = index {
                    output.push_str(&format!(
                        ".extend(({local}).into_iter().enumerate().map(|({index}, {item})| {}))",
                        element_rust(element, states)
                    ));
                } else {
                    output.push_str(&format!(
                        ".extend(({local}).into_iter().map(|{item}| {}))",
                        element_rust(element, states)
                    ));
                }
            }
            ChildModel::StateMap {
                state,
                item,
                index,
                element,
            } => {
                flush_text(&mut output, &mut text_parts, states);
                if let Some(index) = index {
                    output.push_str(&format!(
                        ".extend(({state}.get()).into_iter().enumerate().map(|({index}, {item})| {}))",
                        element_rust(element, states)
                    ));
                } else {
                    output.push_str(&format!(
                        ".extend(({state}.get()).into_iter().map(|{item}| {}))",
                        element_rust(element, states)
                    ));
                }
            }
            ChildModel::Elements(elements) => {
                flush_text(&mut output, &mut text_parts, states);
                if !elements.is_empty() {
                    output.push_str(&format!(
                        ".extend(vec![{}])",
                        elements
                            .iter()
                            .map(|element| element_rust(element, states))
                            .collect::<Vec<_>>()
                            .join(", ")
                    ));
                }
            }
            ChildModel::Conditional { test, then, else_ } => {
                flush_text(&mut output, &mut text_parts, states);
                let condition = condition_rust(test, states);
                match else_ {
                    Some(else_) => output.push_str(&format!(
                        ".child_if_else({condition}, || {{ {} }}, || {{ {} }})",
                        child_element_rust(then, states),
                        child_element_rust(else_, states)
                    )),
                    None => output.push_str(&format!(
                        ".child_if({condition}, || {{ {} }})",
                        child_element_rust(then, states)
                    )),
                }
            }
        }
    }
    flush_text(&mut output, &mut text_parts, states);
    output
}

enum TextPart {
    Static(String),
    Dynamic(Expr),
}

fn style_rust(style: &StyleModel, states: &[StateModel]) -> String {
    if style
        .parts
        .iter()
        .all(|part| matches!(part, StylePart::Text(_)))
    {
        let text = style
            .parts
            .iter()
            .map(|part| match part {
                StylePart::Text(text) => text.as_str(),
                StylePart::Expr(_) => "",
            })
            .collect::<String>();
        return format!("{text:?}");
    }
    let mut format_string = String::new();
    let mut args = Vec::new();
    for part in &style.parts {
        match part {
            StylePart::Text(text) => {
                format_string.push_str(&text.replace('{', "{{").replace('}', "}}"));
            }
            StylePart::Expr(expr) => {
                format_string.push_str("{}");
                let mut rendered = expr_rust(expr, states, None);
                if matches!(
                    expr,
                    Expr::Binary { .. } | Expr::Conditional { .. } | Expr::Not(_) | Expr::Neg(_)
                ) && rendered.starts_with('(')
                    && rendered.ends_with(')')
                {
                    rendered = rendered[1..rendered.len() - 1].to_string();
                }
                args.push(rendered);
            }
        }
    }
    format!(
        "format!({format_string:?}{})",
        if args.is_empty() {
            String::new()
        } else {
            format!(", {}", args.join(", "))
        }
    )
}

fn condition_rust(expr: &Expr, states: &[StateModel]) -> String {
    let mut value = expr_rust(expr, states, None);
    if matches!(expr, Expr::Binary { .. } | Expr::Conditional { .. })
        && value.starts_with('(')
        && value.ends_with(')')
    {
        value = value[1..value.len() - 1].to_string();
    }
    value
}

fn child_element_rust(child: &ChildModel, states: &[StateModel]) -> String {
    match child {
        ChildModel::Element(element) => element_rust(element, states),
        _ => panic!("conditional branches must be elements"),
    }
}

fn flush_text(output: &mut String, parts: &mut Vec<TextPart>, states: &[StateModel]) {
    if parts.is_empty() {
        return;
    }
    let has_dynamic = parts
        .iter()
        .any(|part| matches!(part, TextPart::Dynamic(_)));
    if !has_dynamic {
        let text: String = parts
            .iter()
            .map(|part| match part {
                TextPart::Static(text) => text.as_str(),
                TextPart::Dynamic(_) => "",
            })
            .collect();
        if !text.is_empty() {
            output.push_str(&format!(".text({text:?})"));
        }
    } else if parts.len() == 1 {
        if let TextPart::Dynamic(expr) = &parts[0] {
            let mut rendered = expr_rust(expr, states, None);
            if matches!(
                expr,
                Expr::Binary { .. } | Expr::Conditional { .. } | Expr::Not(_) | Expr::Neg(_)
            ) && rendered.starts_with('(')
                && rendered.ends_with(')')
            {
                rendered = rendered[1..rendered.len() - 1].to_string();
            }
            if expr_type(expr, states) == ValueType::Str {
                output.push_str(&format!(".text({rendered})"));
            } else {
                output.push_str(&format!(".text(format!(\"{{}}\", {rendered}))"));
            }
        }
    } else {
        let mut format_string = String::new();
        let mut args = Vec::new();
        for part in parts.iter() {
            match part {
                TextPart::Static(text) => {
                    format_string.push_str(&text.replace('{', "{{").replace('}', "}}"));
                }
                TextPart::Dynamic(expr) => {
                    format_string.push_str("{}");
                    args.push(expr_rust(expr, states, None));
                }
            }
        }
        output.push_str(&format!(
            ".text(format!({format_string:?}{}))",
            if args.is_empty() {
                String::new()
            } else {
                format!(", {}", args.join(", "))
            }
        ));
    }
    parts.clear();
}

fn handler_rust(handler: &HandlerModel, states: &[StateModel], input: bool) -> String {
    let signal = &handler.signal;
    let mut value = expr_rust(&handler.value, states, Some(""));
    if matches!(
        handler.value,
        Expr::Binary { .. }
            | Expr::Conditional { .. }
            | Expr::Not(_)
            | Expr::Neg(_)
            | Expr::Array(_)
            | Expr::ListLength(_)
            | Expr::Filter { .. }
            | Expr::Slice { .. }
    ) && value.starts_with('(')
        && value.ends_with(')')
    {
        value = value[1..value.len() - 1].to_string();
    }
    let setter = if input {
        format!("move |__value: String| __{signal}.set({value})")
    } else if let Some(parameter) = &handler.parameter {
        format!("move || {{ let {parameter} = __{signal}.get(); __{signal}.set({value}) }}")
    } else {
        format!("move || __{signal}.set({value})")
    };
    let mut captured = Vec::new();
    collect_states(&handler.value, &mut captured);
    if !captured.iter().any(|name| name == signal) {
        captured.push(signal.clone());
    }
    let lets = captured
        .iter()
        .map(|name| format!("let __{name} = {name}.clone(); "))
        .collect::<String>();
    format!("{{ {lets}{setter} }}")
}

fn array_rust(items: &[ArrayItem], states: &[StateModel], state_prefix: Option<&str>) -> String {
    if items
        .iter()
        .any(|item| matches!(item, ArrayItem::Spread(_)))
    {
        let mut output = String::from("({ let mut __array = Vec::new();");
        for item in items {
            match item {
                ArrayItem::Value(value) => output.push_str(&format!(
                    " __array.push({});",
                    expr_rust(value, states, state_prefix)
                )),
                ArrayItem::Spread(value) => output.push_str(&format!(
                    " __array.extend({});",
                    expr_rust(value, states, state_prefix)
                )),
            }
        }
        output.push_str(" __array })");
        output
    } else {
        format!(
            "vec![{}]",
            items
                .iter()
                .map(|item| match item {
                    ArrayItem::Value(value) => expr_rust(value, states, state_prefix),
                    ArrayItem::Spread(_) => unreachable!(),
                })
                .collect::<Vec<_>>()
                .join(", ")
        )
    }
}

fn strip_parens(expr: &Expr, mut value: String) -> String {
    if matches!(
        expr,
        Expr::Binary { .. }
            | Expr::Conditional { .. }
            | Expr::Not(_)
            | Expr::Neg(_)
            | Expr::Array(_)
            | Expr::ListLength(_)
            | Expr::Filter { .. }
            | Expr::Slice { .. }
    ) && value.starts_with('(')
        && value.ends_with(')')
    {
        value = value[1..value.len() - 1].to_string();
    }
    value
}

fn collect_states(expr: &Expr, output: &mut Vec<String>) {
    match expr {
        Expr::State(name) => {
            if !output.iter().any(|item| item == name) {
                output.push(name.clone());
            }
        }
        Expr::Binary { left, right, .. } => {
            collect_states(left, output);
            collect_states(right, output);
        }
        Expr::Not(inner) | Expr::Neg(inner) => collect_states(inner, output),
        Expr::Conditional { test, then, else_ } => {
            collect_states(test, output);
            collect_states(then, output);
            collect_states(else_, output);
        }
        Expr::Array(items) => {
            for item in items {
                match item {
                    ArrayItem::Value(value) | ArrayItem::Spread(value) => {
                        collect_states(value, output)
                    }
                }
            }
        }
        Expr::ListLength(inner) => collect_states(inner, output),
        Expr::Filter {
            list, predicate, ..
        } => {
            collect_states(list, output);
            collect_states(predicate, output);
        }
        Expr::Object(fields) => {
            for (_, value) in fields {
                collect_states(value, output);
            }
        }
        Expr::Field { object, .. } => collect_states(object, output),
        Expr::FilterParam(_, _) => {}
        Expr::Slice { list, start, end } => {
            collect_states(list, output);
            collect_states(start, output);
            if let Some(end) = end {
                collect_states(end, output);
            }
        }
        Expr::TypedLocal(name, _) if !output.iter().any(|item| item == name) => {
            output.push(name.clone());
        }
        _ => {}
    }
}

fn expr_rust(expr: &Expr, states: &[StateModel], state_prefix: Option<&str>) -> String {
    match expr {
        Expr::Int(value) => format!("{value}i64"),
        Expr::Float(value) => format!("{value}f64"),
        Expr::Str(value) => format!("String::from({value:?})"),
        Expr::Bool(value) => value.to_string(),
        Expr::Array(items) => array_rust(items, states, state_prefix),
        Expr::ListLength(inner) => {
            format!("({}.len() as i64)", expr_rust(inner, states, state_prefix))
        }
        Expr::Filter {
            list,
            parameter,
            predicate,
        } => {
            let predicate = strip_parens(predicate, expr_rust(predicate, states, state_prefix));
            format!(
                "({}.into_iter().filter(|{parameter}| {{ let {parameter} = {parameter}.clone(); {predicate} }}).collect::<Vec<_>>())",
                expr_rust(list, states, state_prefix)
            )
        }
        Expr::Slice { list, start, end } => {
            let list = expr_rust(list, states, state_prefix);
            let start = strip_parens(start, expr_rust(start, states, state_prefix));
            let start = format!(
                "let __start = {{ let __i = {start}; let __i = if __i < 0 {{ __len + __i }} else {{ __i }}; __i.clamp(0, __len) as usize }};"
            );
            match end {
                Some(end) => {
                    let end = strip_parens(end, expr_rust(end, states, state_prefix));
                    format!(
                        "({{ let __list = {list}; let __len = __list.len() as i64; {start} let __end = {{ let __i = {end}; let __i = if __i < 0 {{ __len + __i }} else {{ __i }}; __i.clamp(0, __len) as usize }}; let __end = __end.max(__start); __list[__start..__end].to_vec() }})"
                    )
                }
                None => format!(
                    "({{ let __list = {list}; let __len = __list.len() as i64; {start} __list[__start..].to_vec() }})"
                ),
            }
        }
        Expr::Object(fields) => {
            let values = fields
                .iter()
                .map(|(_, value)| expr_rust(value, states, state_prefix))
                .collect::<Vec<_>>();
            if values.len() == 1 {
                format!("({},)", values[0])
            } else {
                format!("({})", values.join(", "))
            }
        }
        Expr::Field { object, index, .. } => {
            format!("({}).{index}", expr_rust(object, states, state_prefix))
        }
        Expr::TypedLocal(name, _) => match state_prefix {
            Some(_) => format!("__{name}.clone()"),
            None => format!("{name}.clone()"),
        },
        Expr::Index(name) => format!("({name} as i64)"),
        Expr::FilterParam(name, _) => name.clone(),
        Expr::State(name) => match state_prefix {
            Some(prefix) => format!("__{prefix}{name}.get()"),
            None => format!("{name}.get()"),
        },
        Expr::Local(name) => name.clone(),
        Expr::EventValue => "__value".to_string(),
        Expr::Binary { left, op, right } => {
            if matches!(op, crate::model::BinOp::Add) && expr_type(expr, states) == ValueType::Str {
                return format!(
                    "format!(\"{{}}{{}}\", {}, {})",
                    expr_rust(left, states, state_prefix),
                    expr_rust(right, states, state_prefix)
                );
            }
            let op = match op {
                crate::model::BinOp::Add => "+",
                crate::model::BinOp::Sub => "-",
                crate::model::BinOp::Mul => "*",
                crate::model::BinOp::Div => "/",
                crate::model::BinOp::Rem => "%",
                crate::model::BinOp::Eq => "==",
                crate::model::BinOp::Ne => "!=",
                crate::model::BinOp::Lt => "<",
                crate::model::BinOp::Le => "<=",
                crate::model::BinOp::Gt => ">",
                crate::model::BinOp::Ge => ">=",
                crate::model::BinOp::And => "&&",
                crate::model::BinOp::Or => "||",
            };
            format!(
                "({} {op} {})",
                expr_rust(left, states, state_prefix),
                expr_rust(right, states, state_prefix)
            )
        }
        Expr::Not(inner) => format!("(!{})", expr_rust(inner, states, state_prefix)),
        Expr::Neg(inner) => format!("(-{})", expr_rust(inner, states, state_prefix)),
        Expr::Conditional { test, then, else_ } => {
            let mut rendered_test = expr_rust(test, states, state_prefix);
            if matches!(
                test.as_ref(),
                Expr::Binary { .. } | Expr::Conditional { .. } | Expr::Not(_) | Expr::Neg(_)
            ) && rendered_test.starts_with('(')
                && rendered_test.ends_with(')')
            {
                rendered_test = rendered_test[1..rendered_test.len() - 1].to_string();
            }
            format!(
                "(if {rendered_test} {{ {} }} else {{ {} }})",
                expr_rust(then, states, state_prefix),
                expr_rust(else_, states, state_prefix)
            )
        }
    }
}
