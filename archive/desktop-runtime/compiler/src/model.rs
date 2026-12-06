#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ValueType {
    Int,
    Float,
    Str,
    Bool,
    List(Box<ValueType>),
    Object(Vec<(String, ValueType)>),
}

#[derive(Clone, Debug)]
pub enum Expr {
    Int(i64),
    Float(f64),
    Str(String),
    Bool(bool),
    Array(Vec<ArrayItem>),
    ListLength(Box<Expr>),
    Filter {
        list: Box<Expr>,
        parameter: String,
        predicate: Box<Expr>,
    },
    Object(Vec<(String, Expr)>),
    Slice {
        list: Box<Expr>,
        start: Box<Expr>,
        end: Option<Box<Expr>>,
    },
    Field {
        object: Box<Expr>,
        index: usize,
        field_type: ValueType,
    },
    TypedLocal(String, ValueType),
    Index(String),
    FilterParam(String, ValueType),
    State(String),
    Local(String),
    EventValue,
    Binary {
        left: Box<Expr>,
        op: BinOp,
        right: Box<Expr>,
    },
    Not(Box<Expr>),
    Neg(Box<Expr>),
    Conditional {
        test: Box<Expr>,
        then: Box<Expr>,
        else_: Box<Expr>,
    },
}

#[derive(Clone, Copy, Debug)]
pub enum BinOp {
    Add,
    Sub,
    Mul,
    Div,
    Rem,
    Eq,
    Ne,
    Lt,
    Le,
    Gt,
    Ge,
    And,
    Or,
}

#[derive(Clone, Debug)]
pub struct StateModel {
    pub name: String,
    pub value_type: ValueType,
    pub initial: Expr,
    pub keyed: bool,
}

#[derive(Clone, Debug)]
pub struct KeyedStateModel {
    pub signal: String,
    pub key: Expr,
    pub initial: Expr,
}

#[derive(Clone, Debug)]
pub struct KeyedEffectModel {
    pub prefix: String,
    pub key: Expr,
    pub deps: Vec<Expr>,
    pub handler: HandlerModel,
    pub cleanup: Option<HandlerModel>,
}

#[derive(Clone, Debug)]
pub struct HandlerModel {
    pub signal: String,
    pub value: Expr,
    pub parameter: Option<String>,
}

#[derive(Clone, Debug)]
pub enum StylePart {
    Text(String),
    Expr(Expr),
}

#[derive(Clone, Debug)]
pub struct StyleModel {
    pub parts: Vec<StylePart>,
}

#[derive(Clone, Debug)]
pub struct ElementModel {
    pub tag: String,
    pub attrs: Vec<(String, AttrValue)>,
    pub style: Option<StyleModel>,
    pub key: Option<AttrValue>,
    pub children: Vec<ChildModel>,
    pub click: Option<HandlerModel>,
    pub input: Option<HandlerModel>,
    pub locals: Vec<LocalModel>,
    pub keyed_states: Vec<KeyedStateModel>,
    pub keyed_effects: Vec<KeyedEffectModel>,
}

#[derive(Clone, Debug)]
pub enum AttrValue {
    Static(String),
    Expr(Expr),
}

#[derive(Clone, Debug)]
pub enum ArrayItem {
    Value(Expr),
    Spread(Expr),
}

#[derive(Clone, Debug)]
pub enum ChildModel {
    Text(String),
    Expr(Expr),
    Element(Box<ElementModel>),
    List {
        count: u64,
        index: String,
        element: Box<ElementModel>,
    },
    StateMap {
        state: String,
        item: String,
        index: Option<String>,
        element: Box<ElementModel>,
    },
    LocalMap {
        local: String,
        item: String,
        index: Option<String>,
        element: Box<ElementModel>,
    },
    Elements(Vec<ElementModel>),
    Conditional {
        test: Expr,
        then: Box<ChildModel>,
        else_: Option<Box<ChildModel>>,
    },
}

#[derive(Clone, Debug)]
pub struct EffectModel {
    pub deps: Vec<Expr>,
    pub handler: HandlerModel,
    pub cleanup: Option<HandlerModel>,
}

#[derive(Clone, Debug)]
pub struct LocalModel {
    pub name: String,
    pub value_type: ValueType,
    pub expr: Expr,
}

#[derive(Clone, Debug)]
pub struct AppModel {
    pub states: Vec<StateModel>,
    pub effects: Vec<EffectModel>,
    pub locals: Vec<LocalModel>,
    pub root: ElementModel,
}

pub fn expr_type(expr: &Expr, states: &[StateModel]) -> ValueType {
    match expr {
        Expr::Int(_) => ValueType::Int,
        Expr::Float(_) => ValueType::Float,
        Expr::Str(_) => ValueType::Str,
        Expr::Bool(_) => ValueType::Bool,
        Expr::Array(items) => ValueType::List(Box::new(
            items
                .iter()
                .find_map(|item| match item {
                    ArrayItem::Value(value) => Some(expr_type(value, states)),
                    ArrayItem::Spread(value) => match expr_type(value, states) {
                        ValueType::List(inner) => Some(*inner),
                        _ => None,
                    },
                })
                .unwrap_or(ValueType::Str),
        )),
        Expr::ListLength(_) => ValueType::Int,
        Expr::Filter { list, .. } => expr_type(list, states),
        Expr::Slice { list, .. } => expr_type(list, states),
        Expr::Object(fields) => ValueType::Object(
            fields
                .iter()
                .map(|(name, value)| (name.clone(), expr_type(value, states)))
                .collect(),
        ),
        Expr::Field { field_type, .. } => field_type.clone(),
        Expr::TypedLocal(_, value_type) => value_type.clone(),
        Expr::Index(_) => ValueType::Int,
        Expr::FilterParam(_, value_type) => value_type.clone(),
        Expr::State(name) => states
            .iter()
            .find(|state| &state.name == name)
            .map(|state| state.value_type.clone())
            .unwrap_or(ValueType::Int),
        Expr::Local(_) | Expr::EventValue => ValueType::Str,
        Expr::Binary { left, op, right } => match op {
            BinOp::Add => {
                if expr_type(left, states) == ValueType::Str
                    || expr_type(right, states) == ValueType::Str
                {
                    ValueType::Str
                } else if expr_type(left, states) == ValueType::Float
                    || expr_type(right, states) == ValueType::Float
                {
                    ValueType::Float
                } else {
                    ValueType::Int
                }
            }
            BinOp::Sub | BinOp::Mul | BinOp::Div | BinOp::Rem => {
                if expr_type(left, states) == ValueType::Float
                    || expr_type(right, states) == ValueType::Float
                {
                    ValueType::Float
                } else {
                    ValueType::Int
                }
            }
            BinOp::Eq
            | BinOp::Ne
            | BinOp::Lt
            | BinOp::Le
            | BinOp::Gt
            | BinOp::Ge
            | BinOp::And
            | BinOp::Or => ValueType::Bool,
        },
        Expr::Not(_) => ValueType::Bool,
        Expr::Neg(inner) => expr_type(inner, states),
        Expr::Conditional { then, else_, .. } => {
            let then_type = expr_type(then, states);
            let else_type = expr_type(else_, states);
            if then_type == else_type {
                then_type
            } else {
                ValueType::Str
            }
        }
    }
}
