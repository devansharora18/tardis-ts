use std::cell::{Cell, RefCell};
use std::collections::HashMap;

use oxc_allocator::Allocator;
use oxc_ast::ast::*;
use oxc_parser::Parser;
use oxc_span::SourceType;
use oxc_syntax::operator::{BinaryOperator, LogicalOperator, UnaryOperator};

use crate::model::{
    expr_type, AppModel, ArrayItem, AttrValue, BinOp, ChildModel, EffectModel, ElementModel, Expr,
    HandlerModel, KeyedEffectModel, KeyedStateModel, LocalModel, StateModel, StyleModel, StylePart,
    ValueType,
};

pub fn compile(source: &str) -> Result<AppModel, String> {
    let line_starts = line_starts(source);
    let allocator = Allocator::default();
    let parsed = Parser::new(&allocator, source, SourceType::tsx()).parse();
    if let Some(error) = parsed.errors.first() {
        let offset = error
            .labels
            .as_ref()
            .and_then(|labels| labels.first())
            .map_or(0, |label| label.offset());
        return Err(locate(
            source,
            &line_starts,
            offset,
            format!("parse error: {}", error.message),
        ));
    }

    let mut functions = HashMap::new();
    let mut app = None;
    for statement in &parsed.program.body {
        match statement {
            Statement::FunctionDeclaration(function) => {
                if let Some(id) = &function.id {
                    functions.insert(id.name.to_string(), function.as_ref());
                }
            }
            Statement::ExportDefaultDeclaration(export) => {
                if let ExportDefaultDeclarationKind::FunctionDeclaration(function) =
                    &export.declaration
                {
                    if let Some(id) = &function.id {
                        functions.insert(id.name.to_string(), function.as_ref());
                        app = Some(function.as_ref());
                    }
                }
            }
            _ => {}
        }
    }
    let function = app.ok_or("expected `export default function App()`")?;
    let body = function.body.as_ref().ok_or("App has no body")?;
    let shared = Shared {
        source: source.to_string(),
        line_starts,
        ..Shared::default()
    };
    let bindings = HashMap::new();
    let empty_setters = HashMap::new();
    let stack = Vec::new();
    let initial = Lower {
        shared: &shared,
        setters: &empty_setters,
        functions: &functions,
        bindings: &bindings,
        stack: &stack,
        children: None,
        in_list: false,
        in_conditional: false,
        instance_key: None,
    };
    let mut setters = HashMap::new();
    parse_state_declarations(
        &body.statements,
        &initial,
        None,
        None,
        &mut Vec::new(),
        &mut setters,
    )?;
    let (locals, bindings) = parse_locals_with(&body.statements, &initial, bindings.clone())?;
    let lower = Lower {
        shared: &shared,
        setters: &setters,
        functions: &functions,
        bindings: &bindings,
        stack: &stack,
        children: None,
        in_list: false,
        in_conditional: false,
        instance_key: None,
    };
    parse_effects(&body.statements, &lower, None, None, &mut Vec::new())?;
    let root = parse_return(&body.statements, &lower)?;
    let effects = shared.effects.borrow().clone();
    let states = shared.states.into_inner();
    Ok(AppModel {
        states,
        effects,
        locals,
        root,
    })
}

fn parse_locals_with(
    statements: &[Statement],
    lower: &Lower,
    mut bindings: HashMap<String, Expr>,
) -> Result<(Vec<LocalModel>, HashMap<String, Expr>), String> {
    let mut locals = Vec::new();
    for statement in statements {
        let Statement::VariableDeclaration(declaration) = statement else {
            continue;
        };
        for declarator in &declaration.declarations {
            let Some(init) = &declarator.init else {
                continue;
            };
            if matches!(init, Expression::CallExpression(call) if matches!(&call.callee, Expression::Identifier(id) if id.name == "useState"))
            {
                continue;
            }
            let BindingPatternKind::BindingIdentifier(name) = &declarator.id.kind else {
                continue;
            };
            let scoped = Lower {
                shared: lower.shared,
                setters: lower.setters,
                functions: lower.functions,
                bindings: &bindings,
                stack: lower.stack,
                children: lower.children,
                in_list: lower.in_list,
                in_conditional: lower.in_conditional,
                instance_key: lower.instance_key.clone(),
            };
            let expr = if let Expression::CallExpression(call) = init {
                if matches!(&call.callee, Expression::Identifier(id) if id.name == "useMemo") {
                    let Some(Argument::ArrowFunctionExpression(arrow)) = call.arguments.first()
                    else {
                        return Err("useMemo needs an arrow function".into());
                    };
                    lower_expression(arrow_body(arrow)?, &scoped, None)?
                } else {
                    lower_expression(init, &scoped, None)?
                }
            } else {
                lower_expression(init, &scoped, None)?
            };
            let value_type = expr_type(&expr, &lower.shared.states.borrow());
            locals.push(LocalModel {
                name: name.name.to_string(),
                value_type: value_type.clone(),
                expr: expr.clone(),
            });
            bindings.insert(
                name.name.to_string(),
                Expr::TypedLocal(name.name.to_string(), value_type),
            );
        }
    }
    Ok((locals, bindings))
}

#[derive(Default)]
struct Shared {
    states: RefCell<Vec<StateModel>>,
    effects: RefCell<Vec<EffectModel>>,
    instances: Cell<usize>,
    source: String,
    line_starts: Vec<usize>,
}

impl Shared {
    fn error_at(&self, offset: u32, message: String) -> String {
        if message.starts_with("line ") {
            return message;
        }
        locate(&self.source, &self.line_starts, offset as usize, message)
    }
}

fn line_starts(source: &str) -> Vec<usize> {
    let mut starts = vec![0];
    for (offset, byte) in source.bytes().enumerate() {
        if byte == b'\n' {
            starts.push(offset + 1);
        }
    }
    starts
}

fn locate(source: &str, line_starts: &[usize], offset: usize, message: String) -> String {
    let mut offset = offset.min(source.len());
    while offset > 0 && !source.is_char_boundary(offset) {
        offset -= 1;
    }
    let line = line_starts
        .partition_point(|start| *start <= offset)
        .saturating_sub(1);
    let column = source[line_starts[line]..offset].chars().count() + 1;
    format!("line {}:{column}: {message}", line + 1)
}

struct Lower<'a, 'b> {
    shared: &'b Shared,
    setters: &'b HashMap<String, String>,
    functions: &'b HashMap<String, &'a Function<'a>>,
    bindings: &'b HashMap<String, Expr>,
    stack: &'b [String],
    children: Option<&'b [ChildModel]>,
    in_list: bool,
    in_conditional: bool,
    instance_key: Option<Expr>,
}

fn conditional_lower<'a, 'b>(lower: &Lower<'a, 'b>) -> Lower<'a, 'b> {
    let mut nested = with_flags(lower, lower.in_list, true);
    if nested.instance_key.is_none() {
        nested.instance_key = Some(Expr::Int(0));
    }
    nested
}

fn with_flags<'a, 'b>(lower: &Lower<'a, 'b>, in_list: bool, in_conditional: bool) -> Lower<'a, 'b> {
    Lower {
        shared: lower.shared,
        setters: lower.setters,
        functions: lower.functions,
        bindings: lower.bindings,
        stack: lower.stack,
        children: lower.children,
        in_list,
        in_conditional,
        instance_key: lower.instance_key.clone(),
    }
}

fn parse_state_declarations(
    statements: &[Statement],
    lower: &Lower,
    prefix: Option<&str>,
    keyed: Option<&Expr>,
    keyed_states: &mut Vec<KeyedStateModel>,
    setters: &mut HashMap<String, String>,
) -> Result<Vec<(String, String)>, String> {
    let mut added = Vec::new();
    for statement in statements {
        let Statement::VariableDeclaration(declaration) = statement else {
            continue;
        };
        for declarator in &declaration.declarations {
            let Some(init) = &declarator.init else {
                continue;
            };
            let Expression::CallExpression(call) = init else {
                continue;
            };
            let Expression::Identifier(callee) = &call.callee else {
                continue;
            };
            if callee.name != "useState" {
                continue;
            }
            let offset = declarator.span.start;
            let BindingPatternKind::ArrayPattern(array) = &declarator.id.kind else {
                return Err(lower.shared.error_at(
                    offset,
                    "useState must be destructured as `const [value, setValue]`".into(),
                ));
            };
            let value_name = binding_name(array.elements.first().and_then(|item| item.as_ref()))
                .map_err(|error| lower.shared.error_at(offset, error))?;
            let setter_name = binding_name(array.elements.get(1).and_then(|item| item.as_ref()))
                .map_err(|error| lower.shared.error_at(offset, error))?;
            let initial = call.arguments.first().ok_or_else(|| {
                lower
                    .shared
                    .error_at(offset, "useState needs an initial value".into())
            })?;
            let initial = lower_expression(value_expression(initial)?, lower, None)
                .map_err(|error| lower.shared.error_at(offset, error))?;
            let value_type = value_type_of(&initial);
            let signal = match prefix {
                Some(prefix) => format!("{prefix}_{value_name}"),
                None => value_name.clone(),
            };
            lower.shared.states.borrow_mut().push(StateModel {
                name: signal.clone(),
                value_type: value_type.clone(),
                initial: initial.clone(),
                keyed: keyed.is_some(),
            });
            if let Some(key) = keyed {
                keyed_states.push(KeyedStateModel {
                    signal: signal.clone(),
                    key: key.clone(),
                    initial,
                });
            }
            setters.insert(setter_name, signal.clone());
            added.push((value_name, signal));
        }
    }
    Ok(added)
}

fn binding_name(pattern: Option<&BindingPattern>) -> Result<String, String> {
    let Some(pattern) = pattern else {
        return Err("useState needs both a value and a setter".into());
    };
    let BindingPatternKind::BindingIdentifier(identifier) = &pattern.kind else {
        return Err("useState bindings must be identifiers".into());
    };
    Ok(identifier.name.to_string())
}

fn parse_effects(
    statements: &[Statement],
    lower: &Lower,
    keyed: Option<&Expr>,
    prefix: Option<&str>,
    keyed_effects: &mut Vec<KeyedEffectModel>,
) -> Result<(), String> {
    for statement in statements {
        let Statement::ExpressionStatement(statement) = statement else {
            continue;
        };
        let Expression::CallExpression(call) = &statement.expression else {
            continue;
        };
        let Expression::Identifier(callee) = &call.callee else {
            continue;
        };
        if callee.name != "useEffect" {
            continue;
        }
        parse_effect(call, lower, keyed, prefix, keyed_effects)
            .map_err(|error| lower.shared.error_at(statement.span.start, error))?;
    }
    Ok(())
}

fn parse_effect(
    call: &CallExpression,
    lower: &Lower,
    keyed: Option<&Expr>,
    prefix: Option<&str>,
    keyed_effects: &mut Vec<KeyedEffectModel>,
) -> Result<(), String> {
    let Some(Argument::ArrowFunctionExpression(arrow)) = call.arguments.first() else {
        return Err("useEffect needs an arrow function".into());
    };
    let Some(Argument::ArrayExpression(deps)) = call.arguments.get(1) else {
        return Err("useEffect needs a dependency array".into());
    };
    let mut dependencies = Vec::new();
    for element in &deps.elements {
        if matches!(element, ArrayExpressionElement::Elision(_)) {
            return Err("empty useEffect dependency slots are not supported".into());
        }
        let expression = element
            .as_expression()
            .ok_or("unsupported useEffect dependency")?;
        dependencies.push(lower_expression(expression, lower, None)?);
    }
    let (handler, cleanup) = parse_effect_body(arrow, lower)?;
    if let (Some(key), Some(prefix)) = (keyed, prefix) {
        let index = keyed_effects.len();
        keyed_effects.push(KeyedEffectModel {
            prefix: format!("{prefix}.effect{index}"),
            key: key.clone(),
            deps: dependencies,
            handler,
            cleanup,
        });
    } else {
        lower.shared.effects.borrow_mut().push(EffectModel {
            deps: dependencies,
            handler,
            cleanup,
        });
    }
    Ok(())
}

fn parse_effect_body(
    arrow: &ArrowFunctionExpression,
    lower: &Lower,
) -> Result<(HandlerModel, Option<HandlerModel>), String> {
    let mut handler = None;
    let mut cleanup = None;
    for statement in &arrow.body.statements {
        match statement {
            Statement::ExpressionStatement(statement) => {
                if handler.is_some() {
                    return Err("useEffect body supports one setter call".into());
                }
                handler = Some(lower_effect_handler(&statement.expression, lower)?);
            }
            Statement::ReturnStatement(statement) => {
                let argument = statement
                    .argument
                    .as_ref()
                    .ok_or("useEffect cleanup return needs a function")?;
                let Expression::ArrowFunctionExpression(arrow) = unwrap(argument) else {
                    return Err("useEffect cleanup must be an arrow function".into());
                };
                cleanup = parse_cleanup(arrow, lower)?;
            }
            _ => return Err("useEffect body supports setter calls and one cleanup return".into()),
        }
    }
    let handler = handler.ok_or("useEffect body must call a setter")?;
    Ok((handler, cleanup))
}

fn parse_cleanup(
    arrow: &ArrowFunctionExpression,
    lower: &Lower,
) -> Result<Option<HandlerModel>, String> {
    let mut handler = None;
    for statement in &arrow.body.statements {
        let Statement::ExpressionStatement(statement) = statement else {
            return Err("useEffect cleanup supports setter calls only".into());
        };
        if handler.is_some() {
            return Err("useEffect cleanup supports one setter call".into());
        }
        handler = Some(lower_effect_handler(&statement.expression, lower)?);
    }
    Ok(handler)
}

fn lower_effect_handler(expression: &Expression, lower: &Lower) -> Result<HandlerModel, String> {
    let Expression::CallExpression(call) = unwrap(expression) else {
        return Err("useEffect body must call a setter".into());
    };
    let Expression::Identifier(callee) = &call.callee else {
        return Err("useEffect setter must be an identifier".into());
    };
    let signal = lower
        .setters
        .get(callee.name.as_str())
        .ok_or_else(|| format!("{} is not a useState setter", callee.name))?
        .clone();
    let argument = call.arguments.first().ok_or("setter needs a value")?;
    let value = lower_expression(value_expression(argument)?, lower, None)?;
    Ok(HandlerModel {
        signal,
        value,
        parameter: None,
    })
}

fn parse_return(statements: &[Statement], lower: &Lower) -> Result<ElementModel, String> {
    for statement in statements {
        if let Statement::ReturnStatement(return_statement) = statement {
            let expression = return_statement.argument.as_ref().ok_or("empty return")?;
            let Expression::JSXElement(element) = unwrap(expression) else {
                return Err("App must return a JSX element".into());
            };
            return lower_element(element, lower);
        }
    }
    Err("App must return JSX".into())
}

fn unwrap<'a>(expression: &'a Expression<'a>) -> &'a Expression<'a> {
    match expression {
        Expression::ParenthesizedExpression(inner) => unwrap(&inner.expression),
        Expression::TSAsExpression(inner) => unwrap(&inner.expression),
        _ => expression,
    }
}

fn lower_element(element: &JSXElement, lower: &Lower) -> Result<ElementModel, String> {
    lower_element_inner(element, lower)
        .map_err(|error| lower.shared.error_at(element.span.start, error))
}

fn lower_element_inner(element: &JSXElement, lower: &Lower) -> Result<ElementModel, String> {
    let tag = jsx_name(&element.opening_element.name)?;
    let key = lower_key(element, lower)?;
    if tag.chars().next().is_some_and(|ch| ch.is_ascii_uppercase()) {
        let mut root = expand_component(&tag, element, lower)?;
        if key.is_some() {
            root.key = key;
        }
        return Ok(root);
    }

    let mut attrs = Vec::new();
    let mut style = None;
    let mut click = None;
    let mut input = None;

    for item in &element.opening_element.attributes {
        let JSXAttributeItem::Attribute(attribute) = item else {
            return Err("spread attributes are not supported yet".into());
        };
        let name = attribute_name(&attribute.name)?;
        if name == "key" {
            continue;
        }
        let value = attribute.value.as_ref();

        if name == "style" {
            let Some(JSXAttributeValue::ExpressionContainer(container)) = value else {
                return Err("style must be an object expression".into());
            };
            let JSXExpression::ObjectExpression(object) = &container.expression else {
                return Err("style must be an object expression".into());
            };
            style = Some(style_object(object, lower)?);
            continue;
        }

        if name == "onClick" {
            let handler = attr_expression(value, "onClick")?;
            click = Some(lower_handler(handler, lower, false)?);
            continue;
        }
        if name == "onChange" || name == "onInput" {
            let handler = attr_expression(value, &name)?;
            input = Some(lower_handler(handler, lower, true)?);
            continue;
        }

        let attr_name = match name.as_str() {
            "className" => "class",
            other => other,
        };
        match value {
            None => attrs.push((attr_name.to_string(), AttrValue::Static(String::new()))),
            Some(JSXAttributeValue::StringLiteral(text)) => attrs.push((
                attr_name.to_string(),
                AttrValue::Static(text.value.to_string()),
            )),
            Some(JSXAttributeValue::ExpressionContainer(container)) => {
                let expression = lower_jsx_expression(&container.expression, lower)?;
                attrs.push((attr_name.to_string(), AttrValue::Expr(expression)));
            }
            Some(JSXAttributeValue::Element(_)) | Some(JSXAttributeValue::Fragment(_)) => {
                return Err(format!("attribute {name} cannot be a JSX value"));
            }
        }
    }

    let children = lower_children(&element.children, lower)?;
    Ok(ElementModel {
        tag,
        key,
        attrs,
        style,
        children,
        click,
        input,
        locals: Vec::new(),
        keyed_states: Vec::new(),
        keyed_effects: Vec::new(),
    })
}

fn lower_key(element: &JSXElement, lower: &Lower) -> Result<Option<AttrValue>, String> {
    for item in &element.opening_element.attributes {
        let JSXAttributeItem::Attribute(attribute) = item else {
            return Err("spread attributes are not supported yet".into());
        };
        if attribute_name(&attribute.name)? != "key" {
            continue;
        }
        return match attribute.value.as_ref() {
            None => Err("key needs a value".into()),
            Some(JSXAttributeValue::StringLiteral(text)) => {
                Ok(Some(AttrValue::Static(text.value.to_string())))
            }
            Some(JSXAttributeValue::ExpressionContainer(container)) => Ok(Some(AttrValue::Expr(
                lower_jsx_expression(&container.expression, lower)?,
            ))),
            Some(JSXAttributeValue::Element(_)) | Some(JSXAttributeValue::Fragment(_)) => {
                Err("key must be a string or expression".into())
            }
        };
    }
    Ok(None)
}

fn expand_component(
    name: &str,
    element: &JSXElement,
    lower: &Lower,
) -> Result<ElementModel, String> {
    if lower.stack.iter().any(|item| item == name) {
        return Err(format!("recursive component <{name}> is not supported"));
    }
    let function = lower
        .functions
        .get(name)
        .ok_or_else(|| format!("unknown component <{name}>"))?;
    let caller_children = lower_children(&element.children, lower)?;
    let body = function
        .body
        .as_ref()
        .ok_or_else(|| format!("<{name}> has no body"))?;
    let mut props = HashMap::new();
    let mut declares_children = false;
    for item in &element.opening_element.attributes {
        let JSXAttributeItem::Attribute(attribute) = item else {
            return Err("spread props are not supported yet".into());
        };
        let prop = attribute_name(&attribute.name)?;
        if prop == "key" {
            continue;
        }
        if prop == "children" {
            declares_children = true;
            continue;
        }
        let value = match attribute.value.as_ref() {
            None => Expr::Bool(true),
            Some(JSXAttributeValue::StringLiteral(text)) => Expr::Str(text.value.to_string()),
            Some(JSXAttributeValue::ExpressionContainer(container)) => {
                lower_jsx_expression(&container.expression, lower)?
            }
            Some(JSXAttributeValue::Element(_)) | Some(JSXAttributeValue::Fragment(_)) => {
                return Err(format!("prop {prop} cannot be a JSX value"));
            }
        };
        props.insert(prop, value);
    }

    let mut bindings = HashMap::new();
    if let Some(parameter) = function.params.items.first() {
        let BindingPatternKind::ObjectPattern(object) = &parameter.pattern.kind else {
            return Err(format!(
                "<{name}> props must be destructured, e.g. `function {name}({{ value }})`"
            ));
        };
        for property in &object.properties {
            let key = property_name(&property.key)?;
            if key == "children" {
                declares_children = true;
                continue;
            }
            let BindingPatternKind::BindingIdentifier(local) = &property.value.kind else {
                return Err(format!("<{name}> prop {key} must bind to an identifier"));
            };
            let value = props
                .remove(&key)
                .ok_or_else(|| format!("<{name}> is missing required prop `{key}`"))?;
            bindings.insert(local.name.to_string(), value);
        }
    } else if !props.is_empty() {
        return Err(format!("<{name}> does not declare props"));
    }
    if let Some(extra) = props.keys().next() {
        return Err(format!("<{name}> does not declare prop `{extra}`"));
    }
    if !declares_children && !caller_children.is_empty() {
        return Err(format!("<{name}> does not declare children"));
    }

    let mut stack = lower.stack.to_vec();
    stack.push(name.to_string());
    let has_effect = contains_effect_call(&body.statements);
    if contains_state_call(&body.statements) {
        if lower.in_list && lower.instance_key.is_none() {
            return Err(format!(
                "<{name}> uses hooks inside a list; give the row a key prop or an index parameter"
            ));
        }
        let instance = lower.shared.instances.get();
        lower.shared.instances.set(instance + 1);
        let prefix = format!("{}{instance}", name.to_ascii_lowercase());
        let prop_lower = Lower {
            shared: lower.shared,
            setters: lower.setters,
            functions: lower.functions,
            bindings: &bindings,
            stack: &stack,
            children: None,
            in_list: false,
            in_conditional: false,
            instance_key: None,
        };
        let mut component_setters = lower.setters.clone();
        let mut keyed_states = Vec::new();
        let mut keyed_effects = Vec::new();
        let added = parse_state_declarations(
            &body.statements,
            &prop_lower,
            Some(&prefix),
            lower.instance_key.as_ref(),
            &mut keyed_states,
            &mut component_setters,
        )?;
        let mut component_bindings = bindings;
        for (raw, signal) in added {
            component_bindings.insert(raw, Expr::State(signal));
        }
        let nested = Lower {
            shared: lower.shared,
            setters: &component_setters,
            functions: lower.functions,
            bindings: &component_bindings,
            stack: &stack,
            children: if declares_children {
                Some(&caller_children)
            } else {
                None
            },
            in_list: false,
            in_conditional: false,
            instance_key: lower.instance_key.clone(),
        };
        let (locals, component_bindings) =
            parse_locals_with(&body.statements, &nested, component_bindings.clone())?;
        let nested = Lower {
            shared: lower.shared,
            setters: &component_setters,
            functions: lower.functions,
            bindings: &component_bindings,
            stack: &stack,
            children: if declares_children {
                Some(&caller_children)
            } else {
                None
            },
            in_list: false,
            in_conditional: false,
            instance_key: lower.instance_key.clone(),
        };
        parse_effects(
            &body.statements,
            &nested,
            lower.instance_key.as_ref(),
            Some(&prefix),
            &mut keyed_effects,
        )?;
        let mut root = parse_return(&body.statements, &nested)?;
        root.locals = locals;
        root.keyed_states = keyed_states;
        root.keyed_effects = keyed_effects;
        Ok(root)
    } else {
        if has_effect && lower.in_list && lower.instance_key.is_none() {
            return Err(format!(
                "<{name}> uses useEffect inside a list; give the row a key prop or an index parameter"
            ));
        }
        let nested = Lower {
            shared: lower.shared,
            setters: lower.setters,
            functions: lower.functions,
            bindings: &bindings,
            stack: &stack,
            children: if declares_children {
                Some(&caller_children)
            } else {
                None
            },
            in_list: false,
            in_conditional: false,
            instance_key: lower.instance_key.clone(),
        };
        let (locals, bindings) = parse_locals_with(&body.statements, &nested, bindings.clone())?;
        let nested = Lower {
            shared: lower.shared,
            setters: lower.setters,
            functions: lower.functions,
            bindings: &bindings,
            stack: &stack,
            children: if declares_children {
                Some(&caller_children)
            } else {
                None
            },
            in_list: false,
            in_conditional: false,
            instance_key: lower.instance_key.clone(),
        };
        let mut keyed_effects = Vec::new();
        if has_effect && lower.instance_key.is_some() {
            let instance = lower.shared.instances.get();
            lower.shared.instances.set(instance + 1);
            let prefix = format!("{}{instance}", name.to_ascii_lowercase());
            parse_effects(
                &body.statements,
                &nested,
                lower.instance_key.as_ref(),
                Some(&prefix),
                &mut keyed_effects,
            )?;
        } else {
            parse_effects(&body.statements, &nested, None, None, &mut Vec::new())?;
        }
        let mut root = parse_return(&body.statements, &nested)?;
        root.locals = locals;
        root.keyed_effects = keyed_effects;
        Ok(root)
    }
}

fn contains_effect_call(statements: &[Statement]) -> bool {
    statements.iter().any(|statement| match statement {
        Statement::ExpressionStatement(statement) => {
            matches!(&statement.expression, Expression::CallExpression(call) if matches!(&call.callee, Expression::Identifier(id) if id.name == "useEffect"))
        }
        _ => false,
    })
}

fn contains_state_call(statements: &[Statement]) -> bool {
    statements.iter().any(|statement| match statement {
        Statement::VariableDeclaration(declaration) => declaration.declarations.iter().any(|declarator| {
            declarator.init.as_ref().is_some_and(|init| matches!(init, Expression::CallExpression(call) if matches!(&call.callee, Expression::Identifier(id) if id.name == "useState")))
        }),
        _ => false,
    })
}

fn lower_jsx_child(expression: &Expression, lower: &Lower) -> Result<Option<ChildModel>, String> {
    match unwrap(expression) {
        Expression::JSXElement(element) => Ok(Some(ChildModel::Element(Box::new(lower_element(
            element, lower,
        )?)))),
        Expression::JSXFragment(fragment) => {
            let children = lower_children(&fragment.children, lower)?;
            if children.len() == 1 {
                Ok(children.into_iter().next())
            } else {
                Err("conditional fragments with multiple children are not supported yet".into())
            }
        }
        _ => Ok(None),
    }
}

fn lower_array_from(
    call: &CallExpression,
    lower: &Lower,
) -> Result<Option<(u64, String, ElementModel)>, String> {
    let Some(member) = call.callee.as_member_expression() else {
        return Ok(None);
    };
    if member.static_property_name() != Some("from") {
        return Ok(None);
    }
    let MemberExpression::StaticMemberExpression(member) = member else {
        return Ok(None);
    };
    let Expression::Identifier(object) = &member.object else {
        return Ok(None);
    };
    if object.name != "Array" {
        return Ok(None);
    }
    let Some(Argument::ObjectExpression(options)) = call.arguments.first() else {
        return Ok(None);
    };
    let mut count = None;
    for property in &options.properties {
        let ObjectPropertyKind::ObjectProperty(property) = property else {
            continue;
        };
        if property_name(&property.key)? != "length" {
            continue;
        }
        if let Expression::NumericLiteral(number) = &property.value {
            count = Some(number.value as u64);
        }
    }
    let Some(count) = count else {
        return Ok(None);
    };
    let Some(Argument::ArrowFunctionExpression(arrow)) = call.arguments.get(1) else {
        return Ok(None);
    };
    let Some(parameter) = arrow.params.items.get(1) else {
        return Ok(None);
    };
    let BindingPatternKind::BindingIdentifier(index) = &parameter.pattern.kind else {
        return Ok(None);
    };
    let body = arrow_body(arrow)?;
    let Expression::JSXElement(element) = unwrap(body) else {
        return Ok(None);
    };
    let mut bindings = lower.bindings.clone();
    bindings.insert(index.name.to_string(), Expr::Index(index.name.to_string()));
    let nested = Lower {
        shared: lower.shared,
        setters: lower.setters,
        functions: lower.functions,
        bindings: &bindings,
        stack: lower.stack,
        children: lower.children,
        in_list: true,
        in_conditional: false,
        instance_key: Some(Expr::Index(index.name.to_string())),
    };
    Ok(Some((
        count,
        index.name.to_string(),
        lower_element(element, &nested)?,
    )))
}

fn lower_map(call: &CallExpression, lower: &Lower) -> Result<Option<ChildModel>, String> {
    let Some(member) = call.callee.as_member_expression() else {
        return Ok(None);
    };
    if member.static_property_name() != Some("map") {
        return Ok(None);
    }
    let MemberExpression::StaticMemberExpression(member) = member else {
        return Ok(None);
    };
    let Some(Argument::ArrowFunctionExpression(arrow)) = call.arguments.first() else {
        return Ok(None);
    };
    let Some(parameter) = arrow.params.items.first() else {
        return Ok(None);
    };
    let BindingPatternKind::BindingIdentifier(item) = &parameter.pattern.kind else {
        return Ok(None);
    };
    let index_binding = arrow.params.items.get(1).and_then(|parameter| {
        if let BindingPatternKind::BindingIdentifier(index) = &parameter.pattern.kind {
            Some(index.name.to_string())
        } else {
            None
        }
    });
    let body = arrow_body(arrow)?;
    let Expression::JSXElement(element) = unwrap(body) else {
        return Ok(None);
    };
    let item_name = item.name.to_string();
    match &member.object {
        Expression::ArrayExpression(array) => {
            let mut elements = Vec::new();
            for (array_index, array_element) in array.elements.iter().enumerate() {
                if matches!(array_element, ArrayExpressionElement::Elision(_)) {
                    continue;
                }
                if matches!(array_element, ArrayExpressionElement::SpreadElement(_)) {
                    return Err("spread inside a mapped array is not supported".into());
                }
                let expression = array_element
                    .as_expression()
                    .ok_or("unsupported mapped array item")?;
                let value = lower_expression(expression, lower, None)?;
                let mut bindings = lower.bindings.clone();
                bindings.insert(item_name.clone(), value);
                if let Some(index_binding) = &index_binding {
                    bindings.insert(index_binding.clone(), Expr::Int(array_index as i64));
                }
                let nested = Lower {
                    shared: lower.shared,
                    setters: lower.setters,
                    functions: lower.functions,
                    bindings: &bindings,
                    stack: lower.stack,
                    children: None,
                    in_list: true,
                    in_conditional: false,
                    instance_key: Some(Expr::Int(array_index as i64)),
                };
                elements.push(lower_element(element, &nested)?);
            }
            Ok(Some(ChildModel::Elements(elements)))
        }
        Expression::Identifier(identifier) => {
            if let Some(Expr::TypedLocal(_, ValueType::List(item_type))) =
                lower.bindings.get(identifier.name.as_str())
            {
                let item_type = (**item_type).clone();
                if !matches!(item_type, ValueType::Str | ValueType::Object(_)) {
                    return Err("local .map supports string or object arrays only".into());
                }
                let mut bindings = lower.bindings.clone();
                bindings.insert(
                    item_name.clone(),
                    Expr::TypedLocal(item_name.clone(), item_type),
                );
                if let Some(index_binding) = &index_binding {
                    bindings.insert(index_binding.clone(), Expr::Index(index_binding.clone()));
                }
                let nested = Lower {
                    shared: lower.shared,
                    setters: lower.setters,
                    functions: lower.functions,
                    bindings: &bindings,
                    stack: lower.stack,
                    children: None,
                    in_list: true,
                    in_conditional: false,
                    instance_key: None,
                };
                let key = map_key(element, &nested, index_binding.as_ref())?;
                let nested = Lower {
                    instance_key: key,
                    ..nested
                };
                return Ok(Some(ChildModel::LocalMap {
                    local: identifier.name.to_string(),
                    item: item_name,
                    index: index_binding,
                    element: Box::new(lower_element(element, &nested)?),
                }));
            }
            let states = lower.shared.states.borrow();
            let Some(state) = states
                .iter()
                .find(|state| state.name == identifier.name.as_str())
            else {
                return Ok(None);
            };
            let ValueType::List(item_type) = &state.value_type else {
                return Ok(None);
            };
            if !matches!(**item_type, ValueType::Str | ValueType::Object(_)) {
                return Err("state .map supports string or object arrays only".into());
            }
            let item_type = (**item_type).clone();
            drop(states);
            let mut bindings = lower.bindings.clone();
            bindings.insert(
                item_name.clone(),
                Expr::TypedLocal(item_name.clone(), item_type),
            );
            if let Some(index_binding) = &index_binding {
                bindings.insert(index_binding.clone(), Expr::Index(index_binding.clone()));
            }
            let nested = Lower {
                shared: lower.shared,
                setters: lower.setters,
                functions: lower.functions,
                bindings: &bindings,
                stack: lower.stack,
                children: None,
                in_list: true,
                in_conditional: false,
                instance_key: None,
            };
            let key = map_key(element, &nested, index_binding.as_ref())?;
            let nested = Lower {
                instance_key: key,
                ..nested
            };
            Ok(Some(ChildModel::StateMap {
                state: identifier.name.to_string(),
                item: item_name,
                index: index_binding,
                element: Box::new(lower_element(element, &nested)?),
            }))
        }
        _ => Ok(None),
    }
}

fn map_key(
    element: &JSXElement,
    lower: &Lower,
    index: Option<&String>,
) -> Result<Option<Expr>, String> {
    for item in &element.opening_element.attributes {
        let JSXAttributeItem::Attribute(attribute) = item else {
            continue;
        };
        if attribute_name(&attribute.name)? != "key" {
            continue;
        }
        return match attribute.value.as_ref() {
            None => Err("key needs a value".into()),
            Some(JSXAttributeValue::StringLiteral(text)) => {
                Ok(Some(Expr::Str(text.value.to_string())))
            }
            Some(JSXAttributeValue::ExpressionContainer(container)) => {
                Ok(Some(lower_jsx_expression(&container.expression, lower)?))
            }
            Some(JSXAttributeValue::Element(_)) | Some(JSXAttributeValue::Fragment(_)) => {
                Err("key must be a string or expression".into())
            }
        };
    }
    Ok(index.map(|index| Expr::Index(index.clone())))
}

fn lower_children(children: &[JSXChild], lower: &Lower) -> Result<Vec<ChildModel>, String> {
    let mut output = Vec::new();
    for child in children {
        match child {
            JSXChild::Text(text) => {
                let text = normalize_text(&text.value);
                if !text.is_empty() {
                    output.push(ChildModel::Text(text));
                }
            }
            JSXChild::Element(element) => {
                output.push(ChildModel::Element(Box::new(lower_element(
                    element, lower,
                )?)));
            }
            JSXChild::Fragment(fragment) => {
                output.extend(lower_children(&fragment.children, lower)?);
            }
            JSXChild::ExpressionContainer(container) => match &container.expression {
                JSXExpression::JSXElement(element) => {
                    output.push(ChildModel::Element(Box::new(lower_element(
                        element, lower,
                    )?)));
                }
                JSXExpression::JSXFragment(fragment) => {
                    output.extend(lower_children(&fragment.children, lower)?);
                }
                JSXExpression::EmptyExpression(_) => {}
                JSXExpression::Identifier(identifier) if identifier.name == "children" => {
                    let children = lower.children.ok_or(
                        "`children` is only available inside a component that declares it",
                    )?;
                    output.extend(children.iter().cloned());
                }
                JSXExpression::CallExpression(call) => {
                    if let Some((count, index, element)) = lower_array_from(call, lower)? {
                        output.push(ChildModel::List {
                            count,
                            index,
                            element: Box::new(element),
                        });
                    } else if let Some(mapped) = lower_map(call, lower)? {
                        output.push(mapped);
                    } else {
                        return Err("JSX calls support Array.from lists and array .map only".into());
                    }
                }
                JSXExpression::LogicalExpression(logical) => {
                    if matches!(logical.operator, LogicalOperator::And) {
                        if let Some(then) =
                            lower_jsx_child(&logical.right, &conditional_lower(lower))?
                        {
                            output.push(ChildModel::Conditional {
                                test: lower_expression(&logical.left, lower, None)?,
                                then: Box::new(then),
                                else_: None,
                            });
                            continue;
                        }
                        let test = lower_expression(&logical.left, lower, None)?;
                        let then = lower_expression(&logical.right, lower, None)?;
                        output.push(ChildModel::Expr(Expr::Conditional {
                            test: Box::new(test),
                            then: Box::new(then),
                            else_: Box::new(Expr::Str(String::new())),
                        }));
                    } else {
                        return Err("logical JSX must use `condition && ...`".into());
                    }
                }
                JSXExpression::ConditionalExpression(conditional) => {
                    let branch = conditional_lower(lower);
                    let then_jsx = lower_jsx_child(&conditional.consequent, &branch)?;
                    let else_jsx = lower_jsx_child(&conditional.alternate, &branch)?;
                    match (then_jsx, else_jsx) {
                        (Some(then), Some(else_)) => {
                            output.push(ChildModel::Conditional {
                                test: lower_expression(&conditional.test, lower, None)?,
                                then: Box::new(then),
                                else_: Some(Box::new(else_)),
                            });
                        }
                        (None, None) => {
                            output.push(ChildModel::Expr(Expr::Conditional {
                                test: Box::new(lower_expression(&conditional.test, lower, None)?),
                                then: Box::new(lower_expression(
                                    &conditional.consequent,
                                    lower,
                                    None,
                                )?),
                                else_: Box::new(lower_expression(
                                    &conditional.alternate,
                                    lower,
                                    None,
                                )?),
                            }));
                        }
                        _ => {
                            return Err(
                                "conditional branches must both be JSX or both be text".into()
                            )
                        }
                    }
                }
                expression => {
                    output.push(ChildModel::Expr(lower_jsx_expression(expression, lower)?));
                }
            },
            JSXChild::Spread(_) => return Err("JSX spread children are not supported yet".into()),
        }
    }
    Ok(output)
}

fn jsx_name(name: &JSXElementName) -> Result<String, String> {
    match name {
        JSXElementName::Identifier(identifier) => Ok(identifier.name.to_string()),
        JSXElementName::IdentifierReference(identifier) => Ok(identifier.name.to_string()),
        _ => Err("namespaced and member JSX names are not supported yet".into()),
    }
}

fn attribute_name(name: &JSXAttributeName) -> Result<String, String> {
    match name {
        JSXAttributeName::Identifier(identifier) => Ok(identifier.name.to_string()),
        JSXAttributeName::NamespacedName(_) => {
            Err("namespaced attributes are not supported".into())
        }
    }
}

fn attr_expression<'a>(
    value: Option<&'a JSXAttributeValue<'a>>,
    name: &str,
) -> Result<&'a JSXExpression<'a>, String> {
    let Some(JSXAttributeValue::ExpressionContainer(container)) = value else {
        return Err(format!("{name} must be an expression"));
    };
    match &container.expression {
        JSXExpression::ArrowFunctionExpression(_) => Ok(&container.expression),
        _ => Err(format!("{name} must be an arrow function")),
    }
}

fn lower_handler(
    expression: &JSXExpression,
    lower: &Lower,
    input: bool,
) -> Result<HandlerModel, String> {
    let JSXExpression::ArrowFunctionExpression(arrow) = expression else {
        return Err("event handler must be an arrow function".into());
    };
    let body = arrow_body(arrow)?;
    let Expression::CallExpression(call) = body else {
        return Err("event handler must call a setter".into());
    };
    let Expression::Identifier(callee) = &call.callee else {
        return Err("event handler setter must be an identifier".into());
    };
    let signal = lower
        .setters
        .get(callee.name.as_str())
        .ok_or_else(|| format!("{} is not a useState setter", callee.name))?
        .clone();
    let argument = call.arguments.first().ok_or("setter needs a value")?;

    if let Argument::ArrowFunctionExpression(updater) = argument {
        let parameter = first_parameter(updater)?;
        let value = lower_expression(arrow_body(updater)?, lower, Some(&parameter))?;
        return Ok(HandlerModel {
            signal,
            value,
            parameter: Some(parameter),
        });
    }

    let expression = value_expression(argument)?;
    let value = lower_expression(expression, lower, None)?;
    if input && matches!(value, Expr::EventValue) {
        return Ok(HandlerModel {
            signal,
            value,
            parameter: None,
        });
    }
    Ok(HandlerModel {
        signal,
        value,
        parameter: None,
    })
}

fn value_expression<'a>(argument: &'a Argument<'a>) -> Result<&'a Expression<'a>, String> {
    match argument {
        Argument::SpreadElement(_) => Err("spread setter arguments are not supported".into()),
        argument => Ok(argument.as_expression().ok_or("expected an expression")?),
    }
}

fn arrow_body<'a>(arrow: &'a ArrowFunctionExpression<'a>) -> Result<&'a Expression<'a>, String> {
    if let Some(Statement::ExpressionStatement(statement)) = arrow.body.statements.first() {
        return Ok(&statement.expression);
    }
    if let Some(Statement::ReturnStatement(statement)) = arrow.body.statements.first() {
        return statement
            .argument
            .as_ref()
            .ok_or_else(|| "empty return".into());
    }
    Err("arrow body must be an expression".into())
}

fn first_parameter(arrow: &ArrowFunctionExpression) -> Result<String, String> {
    let Some(parameter) = arrow.params.items.first() else {
        return Err("functional updater needs a parameter".into());
    };
    let BindingPatternKind::BindingIdentifier(identifier) = &parameter.pattern.kind else {
        return Err("functional updater parameter must be an identifier".into());
    };
    Ok(identifier.name.to_string())
}

fn lower_jsx_expression(expression: &JSXExpression, lower: &Lower) -> Result<Expr, String> {
    let expression = match expression {
        JSXExpression::EmptyExpression(_) => return Err("empty JSX expression".into()),
        expression => expression.as_expression().ok_or("expected an expression")?,
    };
    lower_expression(expression, lower, None)
}

fn lower_expression(
    expression: &Expression,
    lower: &Lower,
    local: Option<&str>,
) -> Result<Expr, String> {
    match expression {
        Expression::NumericLiteral(number) => {
            if number.raw.as_ref().is_some_and(|raw| raw.contains('.')) {
                Ok(Expr::Float(number.value))
            } else {
                Ok(Expr::Int(number.value as i64))
            }
        }
        Expression::StringLiteral(text) => Ok(Expr::Str(text.value.to_string())),
        Expression::BooleanLiteral(boolean) => Ok(Expr::Bool(boolean.value)),
        Expression::ArrayExpression(array) => {
            let mut items = Vec::new();
            for element in &array.elements {
                if matches!(element, ArrayExpressionElement::Elision(_)) {
                    return Err("empty array slots are not supported".into());
                }
                if let ArrayExpressionElement::SpreadElement(spread) = element {
                    items.push(ArrayItem::Spread(lower_expression(
                        &spread.argument,
                        lower,
                        local,
                    )?));
                    continue;
                }
                let expression = element.as_expression().ok_or("unsupported array item")?;
                items.push(ArrayItem::Value(lower_expression(
                    expression, lower, local,
                )?));
            }
            Ok(Expr::Array(items))
        }
        Expression::ObjectExpression(object) => {
            let mut fields = Vec::new();
            for property in &object.properties {
                let ObjectPropertyKind::ObjectProperty(property) = property else {
                    return Err("object spread is not supported yet".into());
                };
                let name = property_name(&property.key)?;
                let value = lower_expression(&property.value, lower, local)?;
                fields.push((name, value));
            }
            fields.sort_by(|left, right| left.0.cmp(&right.0));
            Ok(Expr::Object(fields))
        }
        Expression::Identifier(identifier) => {
            if let Some(binding) = lower.bindings.get(identifier.name.as_str()) {
                return Ok(binding.clone());
            }
            if let Some(local) = local {
                if identifier.name == local {
                    return Ok(Expr::Local(local.to_string()));
                }
            }
            if lower
                .shared
                .states
                .borrow()
                .iter()
                .any(|state| state.name == identifier.name.as_str())
            {
                Ok(Expr::State(identifier.name.to_string()))
            } else {
                Ok(Expr::Local(identifier.name.to_string()))
            }
        }
        Expression::BinaryExpression(binary) => Ok(Expr::Binary {
            left: Box::new(lower_expression(&binary.left, lower, local)?),
            op: binary_op(binary.operator)?,
            right: Box::new(lower_expression(&binary.right, lower, local)?),
        }),
        Expression::LogicalExpression(logical) => Ok(Expr::Binary {
            left: Box::new(lower_expression(&logical.left, lower, local)?),
            op: match logical.operator {
                LogicalOperator::And => BinOp::And,
                LogicalOperator::Or => BinOp::Or,
                LogicalOperator::Coalesce => return Err("?? is not supported yet".into()),
            },
            right: Box::new(lower_expression(&logical.right, lower, local)?),
        }),
        Expression::UnaryExpression(unary) => match unary.operator {
            UnaryOperator::LogicalNot => Ok(Expr::Not(Box::new(lower_expression(
                &unary.argument,
                lower,
                local,
            )?))),
            UnaryOperator::UnaryNegation => Ok(Expr::Neg(Box::new(lower_expression(
                &unary.argument,
                lower,
                local,
            )?))),
            _ => Err("unsupported unary operator".into()),
        },
        Expression::ConditionalExpression(conditional) => Ok(Expr::Conditional {
            test: Box::new(lower_expression(&conditional.test, lower, local)?),
            then: Box::new(lower_expression(&conditional.consequent, lower, local)?),
            else_: Box::new(lower_expression(&conditional.alternate, lower, local)?),
        }),
        Expression::ParenthesizedExpression(parenthesized) => {
            lower_expression(&parenthesized.expression, lower, local)
        }
        Expression::TSAsExpression(cast) => lower_expression(&cast.expression, lower, local),
        Expression::StaticMemberExpression(_)
        | Expression::ComputedMemberExpression(_)
        | Expression::PrivateFieldExpression(_) => {
            let Some(member) = expression.as_member_expression() else {
                return Err("unsupported member expression".into());
            };
            if member.static_property_name() == Some("length") {
                if let MemberExpression::StaticMemberExpression(inner) = member {
                    let object = lower_expression(&inner.object, lower, local)?;
                    if matches!(
                        expr_type(&object, &lower.shared.states.borrow()),
                        ValueType::List(_)
                    ) {
                        return Ok(Expr::ListLength(Box::new(object)));
                    }
                }
            }
            if is_event_value(member) {
                return Ok(Expr::EventValue);
            }
            if let MemberExpression::StaticMemberExpression(inner) = member {
                let object = lower_expression(&inner.object, lower, local)?;
                let object_type = expr_type(&object, &lower.shared.states.borrow());
                if let ValueType::Object(fields) = object_type {
                    let property = inner.property.name.to_string();
                    if let Some((index, (_, field_type))) = fields
                        .iter()
                        .enumerate()
                        .find(|(_, (name, _))| name == &property)
                    {
                        return Ok(Expr::Field {
                            object: Box::new(object),
                            index,
                            field_type: field_type.clone(),
                        });
                    }
                }
            }
            Err(format!(
                "unsupported member {} expression; only event.target.value, list.length and object fields are supported",
                member.static_property_name().unwrap_or("?")
            ))
        }
        Expression::CallExpression(call) => {
            if let Expression::Identifier(callee) = &call.callee {
                if callee.name == "String" {
                    if let Some(argument) = call.arguments.first() {
                        return lower_expression(value_expression(argument)?, lower, local);
                    }
                }
            }
            if let Some(member) = call.callee.as_member_expression() {
                if member.static_property_name() == Some("slice") {
                    if let MemberExpression::StaticMemberExpression(member) = member {
                        let list = lower_expression(&member.object, lower, local)?;
                        if !matches!(
                            expr_type(&list, &lower.shared.states.borrow()),
                            ValueType::List(_)
                        ) {
                            return Err("slice needs an array value".into());
                        }
                        let start_argument =
                            call.arguments.first().ok_or("slice needs a start index")?;
                        let start =
                            lower_expression(value_expression(start_argument)?, lower, local)?;
                        ensure_non_negative(&start)?;
                        let end = if let Some(argument) = call.arguments.get(1) {
                            let end = lower_expression(value_expression(argument)?, lower, local)?;
                            ensure_non_negative(&end)?;
                            Some(Box::new(end))
                        } else {
                            None
                        };
                        return Ok(Expr::Slice {
                            list: Box::new(list),
                            start: Box::new(start),
                            end,
                        });
                    }
                }
                if member.static_property_name() == Some("filter") {
                    if let MemberExpression::StaticMemberExpression(member) = member {
                        let list = lower_expression(&member.object, lower, local)?;
                        if !matches!(
                            expr_type(&list, &lower.shared.states.borrow()),
                            ValueType::List(_)
                        ) {
                            return Err("filter needs an array value".into());
                        }
                        let Some(Argument::ArrowFunctionExpression(arrow)) = call.arguments.first()
                        else {
                            return Err("filter needs an arrow predicate".into());
                        };
                        let Some(parameter) = arrow.params.items.first() else {
                            return Err("filter predicate needs a parameter".into());
                        };
                        let BindingPatternKind::BindingIdentifier(parameter) =
                            &parameter.pattern.kind
                        else {
                            return Err("filter parameter must be an identifier".into());
                        };
                        let item_type = match expr_type(&list, &lower.shared.states.borrow()) {
                            ValueType::List(item_type) => *item_type,
                            _ => return Err("filter needs an array value".into()),
                        };
                        let mut bindings = lower.bindings.clone();
                        bindings.insert(
                            parameter.name.to_string(),
                            Expr::FilterParam(parameter.name.to_string(), item_type),
                        );
                        let nested = Lower {
                            shared: lower.shared,
                            setters: lower.setters,
                            functions: lower.functions,
                            bindings: &bindings,
                            stack: lower.stack,
                            children: lower.children,
                            in_list: lower.in_list,
                            in_conditional: lower.in_conditional,
                            instance_key: lower.instance_key.clone(),
                        };
                        let predicate = lower_expression(arrow_body(arrow)?, &nested, None)?;
                        return Ok(Expr::Filter {
                            list: Box::new(list),
                            parameter: parameter.name.to_string(),
                            predicate: Box::new(predicate),
                        });
                    }
                }
            }
            Err("function calls are not supported in expressions yet".into())
        }
        other => Err(format!("unsupported expression: {other:?}")),
    }
}

fn ensure_non_negative(expr: &Expr) -> Result<(), String> {
    match expr {
        Expr::Int(value) if *value < 0 => Err("negative slice indexes are not supported".into()),
        Expr::Neg(inner) if matches!(**inner, Expr::Int(_)) => {
            Err("negative slice indexes are not supported".into())
        }
        _ => Ok(()),
    }
}

fn binary_op(operator: BinaryOperator) -> Result<BinOp, String> {
    Ok(match operator {
        BinaryOperator::Addition => BinOp::Add,
        BinaryOperator::Subtraction => BinOp::Sub,
        BinaryOperator::Multiplication => BinOp::Mul,
        BinaryOperator::Division => BinOp::Div,
        BinaryOperator::Remainder => BinOp::Rem,
        BinaryOperator::StrictEquality | BinaryOperator::Equality => BinOp::Eq,
        BinaryOperator::StrictInequality | BinaryOperator::Inequality => BinOp::Ne,
        BinaryOperator::LessThan => BinOp::Lt,
        BinaryOperator::LessEqualThan => BinOp::Le,
        BinaryOperator::GreaterThan => BinOp::Gt,
        BinaryOperator::GreaterEqualThan => BinOp::Ge,
        other => return Err(format!("unsupported binary operator: {other:?}")),
    })
}

fn is_event_value(member: &MemberExpression) -> bool {
    let Some(property) = member.static_property_name() else {
        return false;
    };
    if property != "value" {
        return false;
    }
    let MemberExpression::StaticMemberExpression(inner) = member else {
        return false;
    };
    let Some(inner_member) = inner.object.as_member_expression() else {
        return false;
    };
    inner_member.static_property_name() == Some("target")
}

fn style_object(object: &ObjectExpression, lower: &Lower) -> Result<StyleModel, String> {
    let mut parts = Vec::new();
    for property in &object.properties {
        let ObjectPropertyKind::ObjectProperty(property) = property else {
            return Err("style spread is not supported yet".into());
        };
        let name = property_name(&property.key)?;
        let css_name = kebab(&name);
        match &property.value {
            Expression::NumericLiteral(number) => {
                let value = if unitless(&name) {
                    number.value.to_string()
                } else {
                    format!("{}px", number.value)
                };
                parts.push(StylePart::Text(format!("{css_name}:{value};")));
            }
            Expression::StringLiteral(text) => {
                parts.push(StylePart::Text(format!("{css_name}:{};", text.value)))
            }
            Expression::BooleanLiteral(boolean) => {
                if boolean.value {
                    parts.push(StylePart::Text(format!("{css_name}:true;")));
                }
            }
            _ => {
                let expression = lower_expression(&property.value, lower, None)?;
                parts.push(StylePart::Text(format!("{css_name}:")));
                let value_type = expr_type(&expression, &lower.shared.states.borrow());
                parts.push(StylePart::Expr(expression));
                if !unitless(&name) && matches!(value_type, ValueType::Int | ValueType::Float) {
                    parts.push(StylePart::Text("px".into()));
                }
                parts.push(StylePart::Text(";".into()));
            }
        }
    }
    Ok(StyleModel { parts })
}

fn property_name(key: &PropertyKey) -> Result<String, String> {
    match key {
        PropertyKey::StaticIdentifier(identifier) => Ok(identifier.name.to_string()),
        PropertyKey::StringLiteral(text) => Ok(text.value.to_string()),
        _ => Err("style keys must be identifiers or strings".into()),
    }
}

fn kebab(name: &str) -> String {
    let mut output = String::new();
    for (index, character) in name.chars().enumerate() {
        if character.is_ascii_uppercase() {
            if index > 0 {
                output.push('-');
            }
            output.push(character.to_ascii_lowercase());
        } else {
            output.push(character);
        }
    }
    output
}

fn unitless(name: &str) -> bool {
    matches!(
        name,
        "opacity"
            | "zIndex"
            | "flex"
            | "flexGrow"
            | "flexShrink"
            | "order"
            | "lineHeight"
            | "fontWeight"
            | "zoom"
    )
}

fn normalize_text(text: &str) -> String {
    if !text.contains('\n') {
        return text.to_string();
    }
    let leading = text.starts_with(|character: char| character.is_whitespace());
    let trailing = text.ends_with(|character: char| character.is_whitespace());
    let mut text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if text.is_empty() {
        return text;
    }
    if leading {
        text.insert(0, ' ');
    }
    if trailing {
        text.push(' ');
    }
    text
}

fn value_type_of(expr: &Expr) -> ValueType {
    match expr {
        Expr::Int(_) => ValueType::Int,
        Expr::Float(_) => ValueType::Float,
        Expr::Str(_) => ValueType::Str,
        Expr::Bool(_) => ValueType::Bool,
        Expr::Array(_)
        | Expr::ListLength(_)
        | Expr::Object(_)
        | Expr::Field { .. }
        | Expr::TypedLocal(_, _)
        | Expr::FilterParam(_, _)
        | Expr::Index(_) => expr_type(expr, &[]),
        _ => ValueType::Int,
    }
}
