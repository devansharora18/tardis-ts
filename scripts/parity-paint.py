#!/usr/bin/env python3
"""Drive the React Paint oracle and the Tardis port through one scenario."""

from __future__ import annotations

import functools
import hashlib
import http.server
import json
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
REACT_DIR = ROOT / "dist" / "react-paint-reference"
TARDIS_DIR = ROOT / "dist" / "paint-web"
NATIVE_BUNDLE = ROOT / "dist" / "paint-native" / "app.js"
NATIVE_BIN = ROOT / "native" / "target" / "release" / "tardis-ts-native"
OUT = ROOT / "docs" / "parity"

ANCHORS = [
    "app-root",
    "paint-toolbar",
    "paint-stage",
    "paint-canvas",
    "brush-panel",
    "color-f85149",
    "size-14",
    "tool-brush",
    "tool-eraser",
    "undo",
    "redo",
    "clear",
    "save",
    "history-text",
    "status-text",
    "canvas-size",
    "tool-info",
    "tool-text",
    "canvas-info",
]

NATIVE_TEXTS = [
    "tardis://paint",
    "examples/paint",
    "Brush",
    "Eraser",
    "Undo",
    "Redo",
    "Clear",
    "Save PNG",
    "brush",
    "COLOR",
    "BRUSH SIZE",
    "2",
    "4",
    "8",
    "14",
    "22",
    "TOOL",
    "Round brush",
    "CANVAS",
    "1920 × 1080 · RGBA",
    "HISTORY",
    "0 undo · 0 redo",
    "Drag on the canvas to paint. Export writes the current pixels as a PNG data URL.",
    "Ready",
    "1920 × 1080",
    "Brush · 4 px",
]

STATE_JS = """
() => {
  const text = (id) => document.querySelector('#' + id)?.innerText?.trim() ?? '';
  const img = document.getElementById('paint-canvas');
  let pixels = null;
  if (img) {
    const scratch = document.createElement('canvas');
    scratch.width = 1920;
    scratch.height = 1080;
    const context = scratch.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 1920, 1080);
    context.drawImage(img, 0, 0, 1920, 1080);
    pixels = context.getImageData(0, 0, 1920, 1080).data;
  }
  let hash = 2166136261;
  if (pixels) {
    for (let i = 0; i < pixels.length; i += 1) {
      hash ^= pixels[i];
      hash = Math.imul(hash, 16777619);
    }
  }
  const active = [...document.querySelectorAll('[aria-pressed="true"]')]
    .map((element) => element.id)
    .sort();
  return {
    status: text('status-text'),
    history: text('history-text'),
    tool: text('tool-text'),
    canvas: text('canvas-info'),
    toolInfo: text('tool-info'),
    active,
    imageHash: (hash >>> 0).toString(16),
    imageLength: pixels ? pixels.length : 0,
  };
}
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None:  # noqa: ANN002
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def serve(directory: Path) -> Server:
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = Server(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, cwd=ROOT, check=True)


def build() -> None:
    if not (ROOT / "dist" / "bin" / "tardis-ts.js").exists():
        run(["npm", "run", "build"])
    run(["node", "scripts/build-react-paint.mjs"])
    run(
        [
            "node",
            "dist/bin/tardis-ts.js",
            "build",
            "examples/paint/app.tsx",
            "--target",
            "web",
            "--out",
            str(TARDIS_DIR / "app.js"),
        ]
    )
    run(
        [
            "node",
            "dist/bin/tardis-ts.js",
            "build",
            "examples/paint/app.tsx",
            "--target",
            "native",
            "--out",
            str(NATIVE_BUNDLE),
        ]
    )
    if not NATIVE_BIN.exists():
        run(["cargo", "build", "--release", "--manifest-path", "native/Cargo.toml"])


def state(page: Page) -> dict:
    return page.evaluate(STATE_JS)


def geometry(page: Page) -> dict:
    return page.evaluate(
        """(anchors) => {
          const out = {};
          for (const id of anchors) {
            const el = document.getElementById(id);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            out[id] = { x: r.x, y: r.y, w: r.width, h: r.height };
          }
          return out;
        }""",
        ANCHORS,
    )


def text_boxes(page: Page) -> dict:
    return page.evaluate(
        """(strings) => {
          const out = {};
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const found = new Map();
          let node;
          while ((node = walker.nextNode())) {
            const value = node.nodeValue;
            if (!strings.includes(value)) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            const r = range.getBoundingClientRect();
            if (r.width <= 0) continue;
            found.set(value, (found.get(value) ?? 0) + 1);
            out[value] = { x: r.x, y: r.y, w: r.width, h: r.height };
          }
          for (const [value, count] of found) {
            if (count !== 1) delete out[value];
          }
          return out;
        }""",
        NATIVE_TEXTS,
    )


def draw(page: Page, points: list[tuple[float, float]]) -> None:
    box = page.locator("#paint-canvas").bounding_box()
    if box is None:
        raise SystemExit("paint canvas has no box")
    first = points[0]
    page.mouse.move(box["x"] + first[0] * box["width"], box["y"] + first[1] * box["height"])
    page.mouse.down()
    for x, y in points[1:]:
        page.mouse.move(box["x"] + x * box["width"], box["y"] + y * box["height"])
    page.mouse.up()


def drive(page: Page, url: str, prefix: str) -> tuple[list[dict], dict, dict, Path]:
    page.goto(url, wait_until="networkidle")
    page.wait_for_selector("#app-root")
    states: list[dict] = []
    states.append({"step": "initial", **state(page)})
    boxes = geometry(page)
    texts = text_boxes(page)
    page.locator("#app-root").screenshot(path=str(OUT / f"paint-{prefix}-initial.png"))

    page.click("#color-f85149")
    page.click("#size-14")
    states.append({"step": "selected", **state(page)})
    draw(page, [(0.15, 0.2), (0.3, 0.3), (0.45, 0.45), (0.6, 0.6), (0.75, 0.75)])
    states.append({"step": "stroke", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"paint-{prefix}-stroke.png"))

    page.click("#undo")
    states.append({"step": "undo", **state(page)})
    page.click("#redo")
    states.append({"step": "redo", **state(page)})

    page.click("#tool-eraser")
    draw(page, [(0.2, 0.45), (0.35, 0.45), (0.5, 0.45), (0.65, 0.45), (0.8, 0.45)])
    states.append({"step": "erase", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"paint-{prefix}-erase.png"))

    page.click("#clear")
    states.append({"step": "clear", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"paint-{prefix}-clear.png"))

    page.click("#tool-brush")
    page.click("#color-185abd")
    page.click("#size-2")
    draw(page, [(0.25, 0.7), (0.5, 0.7), (0.75, 0.7)])
    states.append({"step": "final", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"paint-{prefix}-final.png"))

    download_path = OUT / f"paint-{prefix}-download.png"
    with page.expect_download() as info:
        page.click("#save")
    info.value.save_as(str(download_path))
    states.append({"step": "save", **state(page)})
    return states, boxes, texts, download_path


def pixel_mismatch(left: Path, right: Path, diff_path: Path) -> float:
    a = Image.open(left).convert("RGB")
    b = Image.open(right).convert("RGB")
    if a.size != b.size:
        raise SystemExit(f"size mismatch: {a.size} vs {b.size}")
    diff = ImageChops.difference(a, b)
    diff.save(diff_path)
    pixels = diff.load()
    width, height = diff.size
    changed = sum(
        1
        for y in range(height)
        for x in range(width)
        if sum(pixels[x, y]) > 24
    )
    return changed / (width * height)


def native_dump(out: Path, dump: Path, click: tuple[float, float] | None = None) -> dict:
    args = [
        str(NATIVE_BIN),
        "--headless",
        "--bundle",
        str(NATIVE_BUNDLE),
        "--width",
        "800",
        "--height",
        "600",
        "--out",
        str(out),
        "--dump",
        str(dump),
    ]
    if click is not None:
        args += ["--click", f"{click[0]},{click[1]}"]
    run(args)
    return json.loads(dump.read_text())


def native_text_boxes(dump: dict) -> dict:
    out: dict[str, dict] = {}
    counts: dict[str, int] = {}
    for node in dump["nodes"]:
        value = node.get("text")
        if value in NATIVE_TEXTS:
            counts[value] = counts.get(value, 0) + 1
            out[value] = {
                "x": node["x"],
                "y": node["y"],
                "w": node["width"],
                "h": node["height"],
            }
    return {key: value for key, value in out.items() if counts[key] == 1}


def filled(page: Page, url: str) -> bool:
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(url, wait_until="networkidle")
    page.wait_for_selector("#app-root")
    rect = page.evaluate(
        """() => {
          const r = document.getElementById('app-root').getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height };
        }"""
    )
    page.set_viewport_size({"width": 800, "height": 600})
    return rect["x"] == 0 and rect["y"] == 0 and rect["w"] == 1440 and rect["h"] == 900


def fmt(value: float) -> str:
    return f"{value:.2f}"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    build()

    react_server = serve(REACT_DIR)
    tardis_server = serve(TARDIS_DIR)
    react_port = react_server.server_address[1]
    tardis_port = tardis_server.server_address[1]
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            react_page = browser.new_page(viewport={"width": 800, "height": 600})
            tardis_page = browser.new_page(viewport={"width": 800, "height": 600})
            errors: list[str] = []
            for page in (react_page, tardis_page):
                page.on(
                    "console",
                    lambda message: errors.append(f"{message.type}: {message.text}")
                    if message.type == "error"
                    else None,
                )
            react_states, react_boxes, react_texts, react_download = drive(
                react_page, f"http://127.0.0.1:{react_port}/", "react"
            )
            tardis_states, tardis_boxes, _, tardis_download = drive(
                tardis_page, f"http://127.0.0.1:{tardis_port}/", "tardis"
            )
            react_filled = filled(react_page, f"http://127.0.0.1:{react_port}/")
            tardis_filled = filled(tardis_page, f"http://127.0.0.1:{tardis_port}/")
            browser.close()
    finally:
        react_server.shutdown()
        tardis_server.shutdown()

    state_rows = []
    behavior_ok = len(react_states) == len(tardis_states)
    for left, right in zip(react_states, tardis_states):
        same = left == right
        behavior_ok = behavior_ok and same
        state_rows.append(
            f"| {left['step']} | {'yes' if same else 'no'} | {left['history']} | "
            f"{left['imageHash']} | {right['history']} | {right['imageHash']} |"
        )

    geometry_rows = []
    max_xy = 0.0
    max_wh = 0.0
    total_error = 0.0
    count = 0
    for anchor in ANCHORS:
        if anchor not in react_boxes or anchor not in tardis_boxes:
            geometry_rows.append(f"| `{anchor}` | missing | | | | |")
            continue
        r = react_boxes[anchor]
        t = tardis_boxes[anchor]
        dx = abs(r["x"] - t["x"])
        dy = abs(r["y"] - t["y"])
        dw = abs(r["w"] - t["w"])
        dh = abs(r["h"] - t["h"])
        max_xy = max(max_xy, dx, dy)
        max_wh = max(max_wh, dw, dh)
        total_error += dx + dy + dw + dh
        count += 1
        geometry_rows.append(f"| `{anchor}` | {fmt(dx)} | {fmt(dy)} | {fmt(dw)} | {fmt(dh)} |")
    mae = total_error / (4 * count) if count else 0.0
    geometry_ok = max_xy <= 1.0 and max_wh <= 1.0 and mae <= 0.5

    screenshots = {}
    for stage in ("initial", "stroke", "erase", "final"):
        mismatch = pixel_mismatch(
            OUT / f"paint-react-{stage}.png",
            OUT / f"paint-tardis-{stage}.png",
            OUT / f"paint-diff-{stage}.png",
        )
        screenshots[stage] = mismatch
    screenshots_ok = all(value <= 0.01 for value in screenshots.values())

    download_ok = digest(react_download) == digest(tardis_download)

    work = ROOT / "dist" / "parity"
    work.mkdir(parents=True, exist_ok=True)
    initial_dump = native_dump(OUT / "paint-native.png", work / "paint-native.json")
    native_texts = native_text_boxes(initial_dump)
    native_rows = []
    native_max = 0.0
    for value in NATIVE_TEXTS:
        if value not in react_texts or value not in native_texts:
            continue
        r = react_texts[value]
        n = native_texts[value]
        dx = abs(r["x"] - n["x"])
        dy = abs(r["y"] - n["y"])
        dh = abs(r["h"] - n["h"])
        native_max = max(native_max, dx, dy, dh)
        native_rows.append(
            f"| {value.replace('|', '\\|')} | {fmt(dx)} | {fmt(dy)} | {fmt(dh)} |"
        )
    native_text_ok = native_max <= 3.0

    canvas = next(node for node in initial_dump["nodes"] if node["kind"] == "image")
    dot = native_dump(
        OUT / "paint-native-dot.png",
        work / "paint-native-dot.json",
        (canvas["x"] + canvas["width"] / 2, canvas["y"] + canvas["height"] / 2),
    )
    dot_texts = {node["text"] for node in dot["nodes"] if node.get("text")}
    native_dot_ok = "Stroke saved" in dot_texts and "1 undo · 0 redo" in dot_texts

    native_mismatch = pixel_mismatch(
        OUT / "paint-react-initial.png", OUT / "paint-native.png", OUT / "paint-diff-native.png"
    )
    native_pixels_ok = native_mismatch <= 0.03
    fill_ok = react_filled and tardis_filled

    all_ok = (
        behavior_ok
        and geometry_ok
        and screenshots_ok
        and download_ok
        and native_text_ok
        and native_dot_ok
        and native_pixels_ok
        and fill_ok
    )

    report = [
        "# Paint parity report",
        "",
        f"Generated by `npm run parity:paint`. Result: **{'PASS' if all_ok else 'FAIL'}**.",
        "",
        "## Checks",
        "",
        "| Check | Value | Limit | Result |",
        "|---|---:|---:|---|",
        f"| Behaviour states | {len(react_states)} steps | equal | {'pass' if behavior_ok else 'fail'} |",
        f"| Downloaded PNG bytes | {'equal' if download_ok else 'different'} | equal | {'pass' if download_ok else 'fail'} |",
        f"| Web geometry max Δxy | {fmt(max_xy)} px | 1.00 px | {'pass' if max_xy <= 1.0 else 'fail'} |",
        f"| Web geometry max Δwh | {fmt(max_wh)} px | 1.00 px | {'pass' if max_wh <= 1.0 else 'fail'} |",
        f"| Web geometry MAE | {fmt(mae)} px | 0.50 px | {'pass' if mae <= 0.5 else 'fail'} |",
        *[
            f"| Web screenshot {stage} | {value * 100:.2f}% | 1.00% | {'pass' if value <= 0.01 else 'fail'} |"
            for stage, value in screenshots.items()
        ],
        f"| Native text position max delta | {fmt(native_max)} px | 3.00 px | {'pass' if native_text_ok else 'fail'} |",
        f"| Native dot click | {'ok' if native_dot_ok else 'missing'} | 1 undo | {'pass' if native_dot_ok else 'fail'} |",
        f"| Native screenshot mismatch | {native_mismatch * 100:.2f}% | 3.00% | {'pass' if native_pixels_ok else 'fail'} |",
        f"| 1440×900 fill | React {react_filled}, Tardis {tardis_filled} | both | {'pass' if fill_ok else 'fail'} |",
        "",
        "## Behaviour",
        "",
        "| Step | Equal | React history | React hash | Tardis history | Tardis hash |",
        "|---|---|---|---|---|---|",
        *state_rows,
        "",
        "## Web geometry",
        "",
        "| Anchor | Δx | Δy | Δw | Δh |",
        "|---|---:|---:|---:|---:|",
        *geometry_rows,
        "",
        "## Native text",
        "",
        "| Text | Δx | Δy | Δh |",
        "|---|---:|---:|---:|",
        *native_rows,
        "",
        "## Artifacts",
        "",
        "- `paint-react-*.png`, `paint-tardis-*.png`, `paint-native.png`",
        "- `paint-react-download.png`, `paint-tardis-download.png`",
        "- `paint-diff-*.png`",
    ]
    (OUT / "paint.md").write_text("\n".join(report) + "\n")

    print(f"behaviour {'PASS' if behavior_ok else 'FAIL'}")
    print(f"download {'PASS' if download_ok else 'FAIL'}")
    print(f"geometry maxΔxy={fmt(max_xy)} maxΔwh={fmt(max_wh)} MAE={fmt(mae)}")
    print("screenshots", {key: f"{value * 100:.2f}%" for key, value in screenshots.items()})
    print(f"native text maxΔ={fmt(native_max)} dot={'PASS' if native_dot_ok else 'FAIL'}")
    print(f"native screenshot {native_mismatch * 100:.2f}%")
    print(f"fill {'PASS' if fill_ok else 'FAIL'}")
    if errors:
        print("console errors:", errors[:5])
    print(f"report: {OUT / 'paint.md'}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
