use tardis_compiler::{codegen, parse};

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

fn main() {
    if let Err(error) = run() {
        eprintln!("tardis-compiler: {error}");
        std::process::exit(1);
    }
}

fn run() -> Result<(), String> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let Some(command) = args.first().map(String::as_str) else {
        return usage();
    };
    match command {
        "compile" => {
            let source = args.get(1).ok_or("compile needs a TSX file")?;
            let output = args.get(3).ok_or("compile needs --out <file>")?;
            let source = fs::read_to_string(source).map_err(|error| error.to_string())?;
            let app = parse::compile(&source)?;
            fs::write(output, codegen::generate(&app)).map_err(|error| error.to_string())?;
            Ok(())
        }
        "build" => {
            let path = build_project(&args)?;
            println!("{}", path.display());
            Ok(())
        }
        "run" => {
            let path = build_project(&args)?;
            let separator = args
                .iter()
                .position(|arg| arg == "--")
                .map(|index| index + 1)
                .unwrap_or(args.len());
            let extra = args.get(separator..).unwrap_or_default();
            let status = Command::new(path)
                .args(extra)
                .status()
                .map_err(|error| error.to_string())?;
            if !status.success() {
                return Err(format!("app exited with {status}"));
            }
            Ok(())
        }
        _ => usage(),
    }
}

fn build_project(args: &[String]) -> Result<PathBuf, String> {
    let source = args.get(1).ok_or("build needs a TSX file")?;
    let source = Path::new(source);
    let out = args
        .iter()
        .position(|arg| arg == "--out")
        .and_then(|index| args.get(index + 1))
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            let stem = source
                .file_stem()
                .and_then(|stem| stem.to_str())
                .unwrap_or("app");
            PathBuf::from("target/tardis-native").join(stem)
        });
    let source_text = fs::read_to_string(source).map_err(|error| error.to_string())?;
    let app = parse::compile(&source_text)?;
    let rust = codegen::generate(&app);

    fs::create_dir_all(out.join("src")).map_err(|error| error.to_string())?;
    let runtime = Path::new(env!("CARGO_MANIFEST_DIR")).join("../native/crates/tardis-runtime");
    let manifest = format!(
        "[package]\nname = \"tardis-generated-app\"\nversion = \"0.0.0\"\nedition = \"2021\"\n\n[dependencies]\ntardis-runtime = {{ path = {:?} }}\n\n[profile.release]\nstrip = true\n",
        runtime
    );
    fs::write(out.join("Cargo.toml"), manifest).map_err(|error| error.to_string())?;
    fs::write(out.join("src/main.rs"), rust).map_err(|error| error.to_string())?;
    let target = Path::new(env!("CARGO_MANIFEST_DIR")).join("target/tardis-native-target");
    let status = Command::new("cargo")
        .env("CARGO_TARGET_DIR", &target)
        .args(["build", "--release", "--manifest-path"])
        .arg(out.join("Cargo.toml"))
        .status()
        .map_err(|error| error.to_string())?;
    if !status.success() {
        return Err("cargo build failed".into());
    }
    Ok(target.join("release/tardis-generated-app"))
}

fn usage() -> Result<(), String> {
    Err("usage: tardis-compiler compile <app.tsx> --out <main.rs> | build <app.tsx> [--out <dir>] | run <app.tsx> [-- <args>]".into())
}
