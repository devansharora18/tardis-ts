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
        "check" => check(&args),
        "new" => new_project(&args),
        "pack" => pack(&args),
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

fn check(args: &[String]) -> Result<(), String> {
    let source = args.get(1).ok_or("check needs a TSX file")?;
    let source = Path::new(source);
    let text = fs::read_to_string(source).map_err(|error| error.to_string())?;
    parse::compile(&text).map_err(|error| format!("{}: {error}", source.display()))?;
    println!("ok");
    Ok(())
}

fn new_project(args: &[String]) -> Result<(), String> {
    let directory = Path::new(args.get(1).ok_or("new needs a directory")?);
    if directory.exists() {
        return Err(format!("{} already exists", directory.display()));
    }
    fs::create_dir_all(directory).map_err(|error| error.to_string())?;
    fs::write(
        directory.join("app.tsx"),
        include_str!("../templates/app.tsx"),
    )
    .map_err(|error| error.to_string())?;
    fs::write(
        directory.join("README.md"),
        include_str!("../templates/README.md"),
    )
    .map_err(|error| error.to_string())?;
    println!("{}", directory.display());
    println!("next: tardis run {}/app.tsx", directory.display());
    Ok(())
}

fn pack(args: &[String]) -> Result<(), String> {
    let source = args.get(1).ok_or("pack needs a TSX file")?;
    let source = Path::new(source);
    let stem = source
        .file_stem()
        .and_then(|stem| stem.to_str())
        .unwrap_or("app");
    let name = args
        .iter()
        .position(|arg| arg == "--name")
        .and_then(|index| args.get(index + 1))
        .cloned()
        .unwrap_or_else(|| stem.to_string());
    let name: String = name
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() || character == '-' || character == '_' {
                character
            } else {
                '-'
            }
        })
        .collect();
    let out = args
        .iter()
        .position(|arg| arg == "--out")
        .and_then(|index| args.get(index + 1))
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("dist"));
    let build_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("target/tardis-native")
        .join(&name);
    let binary = build_app(source, &build_dir)?;
    fs::create_dir_all(&out).map_err(|error| error.to_string())?;
    let packaged = out.join(&name);
    fs::copy(&binary, &packaged).map_err(|error| error.to_string())?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let mut permissions = fs::metadata(&packaged)
            .map_err(|error| error.to_string())?
            .permissions();
        permissions.set_mode(0o755);
        fs::set_permissions(&packaged, permissions).map_err(|error| error.to_string())?;
    }
    println!("{}", packaged.display());
    if !args.iter().any(|arg| arg == "--no-tar") {
        let tarball = PathBuf::from(format!("{}.tar.gz", out.display()));
        let status = Command::new("tar")
            .args(["-czf"])
            .arg(&tarball)
            .arg("-C")
            .arg(&out)
            .arg(&name)
            .status()
            .map_err(|error| error.to_string())?;
        if !status.success() {
            return Err("tar failed".into());
        }
        println!("{}", tarball.display());
    }
    Ok(())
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
    build_app(source, &out)
}

fn build_app(source: &Path, out: &Path) -> Result<PathBuf, String> {
    let source_text = fs::read_to_string(source).map_err(|error| error.to_string())?;
    let app =
        parse::compile(&source_text).map_err(|error| format!("{}: {error}", source.display()))?;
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
    Err("usage: tardis new <dir> | check <app.tsx> | compile <app.tsx> --out <main.rs> | build <app.tsx> [--out <dir>] | run <app.tsx> [-- <args>] | pack <app.tsx> [--out <dir>] [--name <name>] [--no-tar]".into())
}
