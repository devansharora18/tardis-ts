#!/usr/bin/env python3
"""Drive the React todo oracle and the Tardis port through the same scenario.

Web comparison runs both apps in the same Chromium. Native comparison uses the
headless scene dump and PNG. Thresholds live in docs/DECISIONS.md.
"""

from __future__ import annotations

import functools
import http.server
import json
import re
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
REACT_DIR = ROOT / "dist" / "react-todo-reference"
TARDIS_DIR = ROOT / "dist" / "tardis-todo-web"
NATIVE_BUNDLE = ROOT / "dist" / "tardis-todo-native" / "app.js"
NATIVE_BIN = ROOT / "native" / "target" / "release" / "tardis-ts-native"
OUT = ROOT / "docs" / "parity"

ANCHORS = [
    "app-root",
    "views-panel",
    "queue-panel",
    "session-panel",
    "views-all",
    "views-open",
    "views-done",
    "shown-count",
    "task-field",
    "add-button",
    "percent-value",
    "task-row-1",
    "task-check-1",
    "task-text-1",
    "task-row-2",
    "task-status-2",
    "task-delete-1",
    "task-footer",
    "session-progress",
    "in-view",
    "footer-done",
]

NATIVE_TEXTS = [
    "tardis://todo",
    "examples/react-todo",
    "views",
    "all",
    "03",
    "3 tasks",
    "2 open",
    "local state only",
    "Tardis Todo",
    "Today",
    "3 shown",
    "Read the TSX guide",
    "Ship it to the web host",
    "next",
    "3 of 3 tasks",
    "session",
    "completion",
    "note",
    "3 of 3 in view",
    "useState · useMemo",
    "1 / 3 done",
    "800 × 600",
]

STATE_JS = """
() => {
  const text = (id) => document.querySelector('#' + id)?.innerText?.trim() ?? '';
  const field = document.querySelector('#task-field');
  let draft = '';
  if (field) {
    if (field.tagName === 'INPUT') draft = field.value;
    else {
      const value = field.innerText || '';
      draft = value.trim() === 'add a task, press Add' ? '' : value;
    }
  }
  const selected = document.querySelector('[aria-selected="true"]');
  return {
    shown: text('shown-count'),
    done: text('done-stat'),
    open: text('open-stat'),
    total: text('total-stat'),
    percent: text('percent-value'),
    filter: selected ? selected.id : '',
    tasks: [...document.querySelectorAll('[id^="task-text-"]')].map((e) => e.innerText.trim()),
    footer: text('footer-done'),
    inview: text('in-view'),
    next: text('next-text'),
    draft,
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
    run(["node", "scripts/build-react-todo.mjs"])
    run(
        [
            "node",
            "dist/bin/tardis-ts.js",
            "build",
            "examples/react-todo/app.tsx",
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
            "examples/react-todo/app.tsx",
            "--target",
            "native",
            "--out",
            str(NATIVE_BUNDLE),
        ]
    )
    if not NATIVE_BIN.exists():
        run(["cargo", "build", "--release", "--manifest-path", "native/Cargo.toml"])


def normalized(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def state(page: Page) -> dict:
    return page.evaluate(STATE_JS)


def read_geometry(page: Page) -> dict:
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


def drive(page: Page, url: str, prefix: str) -> tuple[list[dict], dict, dict]:
    page.goto(url, wait_until="networkidle")
    page.wait_for_selector("#app-root")
    states: list[dict] = []
    states.append({"step": "initial", **state(page)})
    geometry = read_geometry(page)
    texts = react_text_boxes(page)
    page.locator("#app-root").screenshot(path=str(OUT / f"{prefix}.png"))

    page.click("#views-open")
    states.append({"step": "open", **state(page)})
    page.click("#task-check-2")
    states.append({"step": "toggle", **state(page)})
    page.click("#views-done")
    states.append({"step": "done", **state(page)})
    page.click("#views-all")
    page.click("#task-field")
    page.keyboard.type("write the parity report")
    states.append({"step": "typed", **state(page)})
    page.click("#add-button")
    states.append({"step": "added", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"{prefix}-added.png"))
    page.click("#task-delete-4")
    states.append({"step": "deleted", **state(page)})
    page.click("#views-open")
    states.append({"step": "open2", **state(page)})
    page.click("#views-all")
    for id in (3, 2, 1):
        page.click(f"#task-delete-{id}")
    states.append({"step": "deleted-all", **state(page)})
    page.click("#task-field")
    page.keyboard.type(
        "a very long task text that should still fit inside the row and wrap only when it has to"
    )
    page.click("#add-button")
    states.append({"step": "readded", **state(page)})
    page.locator("#app-root").screenshot(path=str(OUT / f"{prefix}-readded.png"))
    page.click("#task-check-5")
    states.append({"step": "done100", **state(page)})
    return states, geometry, texts


def active_id(page: Page) -> str:
    return page.evaluate(
        """() => {
          const el = document.activeElement;
          if (!el) return '';
          if (el.tagName === 'TEXTAREA' && el.getAttribute('aria-hidden') === 'true') {
            return 'task-field';
          }
          return el.id || el.tagName.toLowerCase();
        }"""
    )


def keyboard_run(page: Page, url: str) -> tuple[list[str], list[dict]]:
    page.goto(url, wait_until="networkidle")
    page.wait_for_selector("#app-root")
    order = []
    for _ in range(9):
        page.keyboard.press("Tab")
        order.append(active_id(page))
    states = []
    page.focus("#views-open")
    page.keyboard.press("Enter")
    states.append({"step": "key-open", **state(page)})
    page.focus("#task-check-2")
    page.keyboard.press("Space")
    states.append({"step": "key-toggle", **state(page)})
    page.focus("#views-all")
    page.keyboard.press("Enter")
    states.append({"step": "key-all", **state(page)})
    return order, states


def centered(page: Page, url: str) -> bool:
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
    return (
        rect["w"] == 800
        and rect["h"] == 600
        and abs(rect["x"] + rect["w"] / 2 - 720) <= 1
        and abs(rect["y"] + rect["h"] / 2 - 450) <= 1
    )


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


def native_dump() -> dict:
    dump = ROOT / "dist" / "parity" / "native.json"
    dump.parent.mkdir(parents=True, exist_ok=True)
    run(
        [
            str(NATIVE_BIN),
            "--headless",
            "--bundle",
            str(NATIVE_BUNDLE),
            "--width",
            "800",
            "--height",
            "600",
            "--out",
            str(OUT / "tardis-native.png"),
            "--dump",
            str(dump),
        ]
    )
    return json.loads(dump.read_text())


def react_text_boxes(page: Page) -> dict:
    return page.evaluate(
        """(strings) => {
          const all = [...document.querySelectorAll('*')];
          const out = {};
          for (const value of strings) {
            const matches = all.filter(
              (e) => e.children.length === 0 && e.textContent === value
            );
            if (matches.length === 1) {
              const r = matches[0].getBoundingClientRect();
              out[value] = { x: r.x, y: r.y, w: r.width, h: r.height };
            }
          }
          return out;
        }""",
        NATIVE_TEXTS,
    )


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


def fmt(value: float) -> str:
    return f"{value:.2f}"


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
            react_states, react_geometry, react_texts = drive(
                react_page, f"http://127.0.0.1:{react_port}/", "react"
            )
            tardis_states, tardis_geometry, _ = drive(
                tardis_page, f"http://127.0.0.1:{tardis_port}/", "tardis"
            )
            react_keys, react_key_states = keyboard_run(
                react_page, f"http://127.0.0.1:{react_port}/"
            )
            tardis_keys, tardis_key_states = keyboard_run(
                tardis_page, f"http://127.0.0.1:{tardis_port}/"
            )
            react_centered = centered(react_page, f"http://127.0.0.1:{react_port}/")
            tardis_centered = centered(
                tardis_page, f"http://127.0.0.1:{tardis_port}/"
            )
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
            f"| {left['step']} | {'yes' if same else 'no'} | "
            f"{left['shown']} · {left['done']}/{left['total']} · {left['percent']} | "
            f"{right['shown']} · {right['done']}/{right['total']} · {right['percent']} |"
        )

    centering_ok = react_centered and tardis_centered
    keyboard_ok = react_keys == tardis_keys
    keyboard_state_ok = react_key_states == tardis_key_states
    keyboard_rows = []
    for index, (left, right) in enumerate(zip(react_keys, tardis_keys), start=1):
        keyboard_rows.append(f"| {index} | `{left}` | `{right}` | {'yes' if left == right else 'no'} |")
    for left, right in zip(react_key_states, tardis_key_states):
        same = left == right
        keyboard_state_ok = keyboard_state_ok and same
        keyboard_rows.append(
            f"| {left['step']} | {left['shown']} · {left['done']}/{left['total']} | "
            f"{right['shown']} · {right['done']}/{right['total']} | {'yes' if same else 'no'} |"
        )

    geometry_rows = []
    max_xy = 0.0
    max_wh = 0.0
    total_error = 0.0
    count = 0
    for anchor in ANCHORS:
        if anchor not in react_geometry or anchor not in tardis_geometry:
            geometry_rows.append(f"| `{anchor}` | missing | | | | |")
            continue
        r = react_geometry[anchor]
        t = tardis_geometry[anchor]
        dx = abs(r["x"] - t["x"])
        dy = abs(r["y"] - t["y"])
        dw = abs(r["w"] - t["w"])
        dh = abs(r["h"] - t["h"])
        max_xy = max(max_xy, dx, dy)
        max_wh = max(max_wh, dw, dh)
        total_error += dx + dy + dw + dh
        count += 1
        geometry_rows.append(
            f"| `{anchor}` | {fmt(dx)} | {fmt(dy)} | {fmt(dw)} | {fmt(dh)} |"
        )
    mae = total_error / (4 * count) if count else 0.0
    geometry_ok = max_xy <= 1.0 and max_wh <= 1.0 and mae <= 0.5

    web_mismatch = pixel_mismatch(
        OUT / "react.png", OUT / "tardis.png", OUT / "diff-web.png"
    )
    web_readded_mismatch = pixel_mismatch(
        OUT / "react-readded.png",
        OUT / "tardis-readded.png",
        OUT / "diff-web-readded.png",
    )
    web_pixels_ok = web_mismatch <= 0.01 and web_readded_mismatch <= 0.01

    dump = native_dump()
    native_texts = native_text_boxes(dump)
    native_rows = []
    native_max = 0.0
    for value in NATIVE_TEXTS:
        if value not in react_texts or value not in native_texts:
            continue
        r = react_texts[value]
        n = native_texts[value]
        dx = abs(r["x"] - n["x"])
        dy = abs(r["y"] - n["y"])
        dw = abs(r["w"] - n["w"])
        dh = abs(r["h"] - n["h"])
        native_max = max(native_max, dx, dy, dw, dh)
        native_rows.append(
            f"| {value.replace('|', '\\|')} | {fmt(dx)} | {fmt(dy)} | {fmt(dw)} | {fmt(dh)} |"
        )
    native_text_ok = native_max <= 2.0

    native_mismatch = pixel_mismatch(
        OUT / "react.png", OUT / "tardis-native.png", OUT / "diff-native.png"
    )
    native_pixels_ok = native_mismatch <= 0.03

    all_ok = (
        behavior_ok
        and centering_ok
        and keyboard_ok
        and keyboard_state_ok
        and geometry_ok
        and web_pixels_ok
        and native_text_ok
        and native_pixels_ok
    )
    report = [
        "# Todo parity report",
        "",
        f"Generated by `npm run parity:todo`. Result: **{'PASS' if all_ok else 'FAIL'}**.",
        "",
        "## Checks",
        "",
        "| Check | Value | Limit | Result |",
        "|---|---:|---:|---|",
        f"| Behaviour vectors | {len(react_states)} steps | equal | {'pass' if behavior_ok else 'fail'} |",
        f"| 1440×900 centering | React {react_centered}, Tardis {tardis_centered} | both | {'pass' if centering_ok else 'fail'} |",
        f"| Keyboard focus order | {len(react_keys)} stops | equal | {'pass' if keyboard_ok else 'fail'} |",
        f"| Keyboard activation | {len(react_key_states)} steps | equal | {'pass' if keyboard_state_ok else 'fail'} |",
        f"| Web geometry max Δxy | {fmt(max_xy)} px | 1.00 px | {'pass' if max_xy <= 1.0 else 'fail'} |",
        f"| Web geometry max Δwh | {fmt(max_wh)} px | 1.00 px | {'pass' if max_wh <= 1.0 else 'fail'} |",
        f"| Web geometry MAE | {fmt(mae)} px | 0.50 px | {'pass' if mae <= 0.5 else 'fail'} |",
        f"| Web screenshot mismatch (initial) | {web_mismatch * 100:.2f}% | 1.00% | {'pass' if web_mismatch <= 0.01 else 'fail'} |",
        f"| Web screenshot mismatch (long task) | {web_readded_mismatch * 100:.2f}% | 1.00% | {'pass' if web_readded_mismatch <= 0.01 else 'fail'} |",
        f"| Native text max delta | {fmt(native_max)} px | 2.00 px | {'pass' if native_text_ok else 'fail'} |",
        f"| Native screenshot mismatch | {native_mismatch * 100:.2f}% | 3.00% | {'pass' if native_pixels_ok else 'fail'} |",
        "",
        "## Behaviour",
        "",
        "| Step | Equal | React | Tardis |",
        "|---|---|---|---|",
        *state_rows,
        "",
        "## Keyboard",
        "",
        "| Stop / action | React | Tardis | Equal |",
        "|---|---|---|---|",
        *keyboard_rows,
        "",
        "## Web geometry",
        "",
        "| Anchor | Δx | Δy | Δw | Δh |",
        "|---|---:|---:|---:|---:|",
        *geometry_rows,
        "",
        "## Native text",
        "",
        "| Text | Δx | Δy | Δw | Δh |",
        "|---|---:|---:|---:|---:|",
        *native_rows,
        "",
        "## Artifacts",
        "",
        "- `react.png`, `tardis.png`, `tardis-native.png`",
        "- `diff-web.png`, `diff-native.png`",
    ]
    (OUT / "todo.md").write_text("\n".join(report) + "\n")

    print(f"behaviour {'PASS' if behavior_ok else 'FAIL'}")
    print(f"centering {'PASS' if centering_ok else 'FAIL'}")
    print(f"keyboard focus {'PASS' if keyboard_ok else 'FAIL'}")
    print(f"keyboard activation {'PASS' if keyboard_state_ok else 'FAIL'}")
    print(f"web geometry maxΔxy={fmt(max_xy)} maxΔwh={fmt(max_wh)} MAE={fmt(mae)}")
    print(f"web screenshot {web_mismatch * 100:.2f}% initial, {web_readded_mismatch * 100:.2f}% long-task")
    print(f"native text maxΔ={fmt(native_max)}")
    print(f"native screenshot {native_mismatch * 100:.2f}%")
    if errors:
        print("console errors:", errors[:5])
    print(f"report: {OUT / 'todo.md'}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
