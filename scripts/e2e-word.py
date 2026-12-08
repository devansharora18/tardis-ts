#!/usr/bin/env python3
"""Drive every working Word feature in a real Chromium session."""

from __future__ import annotations

import functools
import http.server
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "dist" / "word-e2e"
OUT = ROOT / "docs" / "e2e"
REPORT = OUT / "word.md"
INIT_SCRIPT = """
window.__printed = false;
window.print = () => { window.__printed = true; };
window.__opened = [];
window.open = (url) => { window.__opened.push(url); return null; };
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None:  # noqa: ANN002
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def serve(directory: Path) -> tuple[Server, str]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = Server(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/"


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, cwd=ROOT, check=True)


def build() -> None:
    if not (ROOT / "dist" / "bin" / "tardis-ts.js").exists():
        run(["npm", "run", "build"])
    WEB_DIR.mkdir(parents=True, exist_ok=True)
    run(
        [
            "node",
            "dist/bin/tardis-ts.js",
            "build",
            "examples/word/app.tsx",
            "--target",
            "web",
            "--out",
            str(WEB_DIR / "app.js"),
        ]
    )


class Results:
    def __init__(self) -> None:
        self.group = ""
        self.rows: list[dict[str, object]] = []
        self.groups: list[str] = []

    def start(self, group: str) -> None:
        self.group = group
        self.groups.append(group)

    def check(self, name: str, ok: bool, detail: str = "") -> bool:
        self.rows.append(
            {
                "group": self.group,
                "name": name,
                "ok": bool(ok),
                "detail": "" if ok else detail,
            }
        )
        return ok

    def eq(self, name: str, actual: object, expected: object) -> bool:
        return self.check(name, actual == expected, f"expected {expected!r}, got {actual!r}")

    def contains(self, name: str, actual: str, expected: str) -> bool:
        return self.check(name, expected in actual, f"expected {expected!r} in {actual!r}")

    def fail(self, name: str, detail: str) -> None:
        self.check(name, False, detail)

    def failures(self) -> list[dict[str, object]]:
        return [row for row in self.rows if not row["ok"]]


def open_word(page: Page, base: str) -> None:
    page.goto(base, wait_until="networkidle")
    page.wait_for_selector('[aria-label="Document page"]')
    page.wait_for_selector("#word-status")
    page.wait_for_timeout(80)


def open_fresh(browser, base: str, width: int = 1440, height: int = 900):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        permissions=["clipboard-read", "clipboard-write"],
        accept_downloads=True,
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    page.add_init_script(INIT_SCRIPT)
    open_word(page, base)
    return context, page


def click_tab(page: Page, label: str) -> None:
    page.get_by_role("tab", name=label, exact=True).click()
    page.wait_for_timeout(40)


def click_button(page: Page, label: str) -> None:
    page.get_by_role("button", name=label, exact=True).click()
    page.wait_for_timeout(50)


def status(page: Page) -> str:
    return page.locator("#word-status").inner_text().strip()


def stats(page: Page) -> str:
    return page.locator("#word-stats").inner_text().strip()


def page_box(page: Page) -> dict[str, float]:
    return page.eval_on_selector(
        '[aria-label="Document page"]',
        "(element) => element.getBoundingClientRect().toJSON()",
    )


def layout(page: Page) -> dict[str, object]:
    return page.evaluate(
        """() => {
          const root = document.querySelector('[data-tardis-ts="0"]');
          const app = root?.firstElementChild;
          const appRect = app?.getBoundingClientRect();
          const status = document.querySelector('#word-status')?.parentElement;
          const statusRect = status?.getBoundingClientRect();
          const page = document.querySelector('[aria-label="Document page"]');
          const pageRect = page?.getBoundingClientRect();
          const source = document.querySelector('[aria-label="Markdown source"]');
          const sourceRect = source?.getBoundingClientRect();
          return {
            app: appRect ? [appRect.x, appRect.y, appRect.width, appRect.height] : null,
            scrollHeight: document.documentElement.scrollHeight,
            scrollWidth: document.documentElement.scrollWidth,
            status: statusRect
              ? [statusRect.x, statusRect.y, statusRect.width, statusRect.height]
              : null,
            page: pageRect
              ? [pageRect.x, pageRect.y, pageRect.width, pageRect.height]
              : null,
            source: sourceRect
              ? [sourceRect.x, sourceRect.y, sourceRect.width, sourceRect.height]
              : null,
            search: !!document.querySelector('[aria-label="Search documents"]'),
            sourcePane: !!document.querySelector('[aria-label="Close source pane"]'),
            navClose: !!document.querySelector('[aria-label="Close navigation"]'),
            ruler: document.querySelectorAll('[aria-label="Ruler"]').length,
          };
        }"""
    )


def normalized(text: str) -> str:
    compact = re.sub(r"\s+", " ", text.replace("\u0332", "")).strip()
    return re.sub(r"\s+([,.;:])", r"\1", compact)


def page_text(page: Page) -> str:
    return normalized(page.locator('[aria-label="Document page"]').inner_text())


def source_text(page: Page) -> str:
    locator = page.locator('[aria-label="Markdown source"]')
    if locator.count() == 0:
        return ""
    return locator.inner_text()


def source_compact(page: Page) -> str:
    return re.sub(r"\s+", "", source_text(page))


def ensure_source(page: Page) -> None:
    if page.get_by_role("textbox", name="Markdown source", exact=True).count() == 0:
        page.locator("#source-toggle").click()
        page.wait_for_timeout(80)


def close_source(page: Page) -> None:
    locator = page.get_by_role("button", name="Close source pane", exact=True)
    if locator.count() > 0:
        locator.click()
        page.wait_for_timeout(60)


def set_source(page: Page, text: str) -> None:
    ensure_source(page)
    field = page.get_by_role("textbox", name="Markdown source", exact=True)
    field.click()
    page.keyboard.press("Control+a")
    page.evaluate("(value) => navigator.clipboard.writeText(value)", text)
    page.wait_for_timeout(30)
    page.keyboard.press("Control+v")
    page.wait_for_timeout(120)


def set_search(page: Page, text: str) -> None:
    field = page.get_by_role("textbox", name="Search documents", exact=True)
    field.click()
    page.keyboard.press("Control+a")
    if text:
        page.keyboard.type(text)
    else:
        page.keyboard.press("Backspace")
    page.wait_for_timeout(80)


def scenario_layout(page: Page, r: Results) -> None:
    info = layout(page)
    r.eq("app fills the viewport", info["app"], [0, 0, 1440, 900])
    r.eq("page has no vertical scroll", info["scrollHeight"], 900)
    r.eq("page has no horizontal scroll", info["scrollWidth"], 1440)
    status_box = info["status"]
    assert isinstance(status_box, list)
    r.eq("status bar bottom", round(status_box[1] + status_box[3]), 900)
    page_rect = info["page"]
    assert isinstance(page_rect, list)
    r.eq("document page width", round(page_rect[2]), 620)
    r.check("navigation is open", info["search"], str(info))
    r.eq("ruler is visible", info["ruler"], 1)
    r.eq("initial status", status(page), "Saved locally")
    r.eq("initial stats", stats(page), "Page 1 of 1 · 234 words · 2 min")
    r.eq("locale", page.locator("#word-locale").inner_text(), "English (United States)")
    r.eq("document count", page.locator('[aria-label^="Open "]').count(), 3)

    text = page_text(page)
    r.contains("heading renders", text, "Q4 Business Review")
    r.contains("paragraph renders", text, "Revenue closed at $24,196 for the quarter")
    r.check("markdown bold is parsed", "**" not in text, text[:80])
    r.eq("table renders", page.get_by_role("table", name="Document table").count(), 1)
    r.eq("table cells", page.get_by_role("cell").count(), 15)
    r.check("divider renders", page.get_by_role("separator").count() >= 1)

    page.screenshot(path=str(OUT / "word-initial.png"))


def scenario_navigation(page: Page, r: Results) -> None:
    set_search(page, "release")
    r.eq("search filters documents", page.locator('[aria-label^="Open "]').count(), 1)
    page.get_by_role("button", name="Open Release notes.md", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("document opens", status(page), "Opened Release notes.md")
    r.contains("selected document content", page_text(page), "Tardis TS 2.0")
    r.eq("selected document stats", stats(page), "Page 1 of 1 · 51 words · 1 min")

    set_search(page, "zzz")
    r.contains("empty search state", page_text(page), "Tardis TS 2.0")
    r.eq("empty search message", page.get_by_text("No matching documents", exact=True).count(), 1)
    set_search(page, "")
    r.eq("search clears", page.locator('[aria-label^="Open "]').count(), 3)

    page.get_by_label("New document").click()
    page.wait_for_timeout(100)
    r.eq("new document count", page.locator('[aria-label^="Open "]').count(), 4)
    r.eq("new document opens source", layout(page)["sourcePane"], True)
    r.contains("new document content", source_text(page), "# Untitled")
    r.eq("new document status", status(page), "New document created")

    close_source(page)
    r.contains("new document page", page_text(page), "Untitled")
    page.get_by_role("button", name="Delete Untitled.md", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("document delete", page.locator('[aria-label^="Open "]').count(), 3)
    r.eq("document delete status", status(page), "Document deleted")

    page.get_by_role("button", name="Delete Q4 Business Review.md", exact=True).click()
    page.wait_for_timeout(60)
    page.get_by_role("button", name=re.compile("Delete .*"), exact=False).first.click()
    page.wait_for_timeout(60)
    page.get_by_role("button", name=re.compile("Delete .*"), exact=False).first.click()
    page.wait_for_timeout(60)
    r.eq("last document remains", page.locator('[aria-label^="Open "]').count(), 1)
    r.eq("last document protected", status(page), "The last document cannot be deleted")


def scenario_rendering(page: Page, r: Results) -> None:
    fixture = """# Formatting

Plain **bold** and *italic* with `code`, <u>under</u>, and [link](https://example.com).

## Data

| Name | Value |
| --- | --- |
| Alpha | 1 |
| Beta | 2 |

- bullet one

1. number one

> quoted line

```
code block
```

---
"""
    set_source(page, fixture)
    close_source(page)
    text = page_text(page)
    for piece in [
        "Formatting",
        "Plain bold and italic with code, under, and link.",
        "Data",
        "Alpha",
        "Beta",
        "bullet one",
        "number one",
        "quoted line",
        "code block",
    ]:
        r.contains(f"renders {piece}", text, piece)

    r.eq("fixture table", page.get_by_role("table", name="Document table").count(), 1)
    r.eq("fixture table cells", page.get_by_role("cell").count(), 6)
    r.check("fixture divider", page.get_by_role("separator").count() == 1)
    r.eq("fixture link", page.get_by_role("link").count(), 1)

    code = page.locator("span").filter(has_text=re.compile("^code$")).first
    r.check(
        "inline code is monospace",
        "monospace" in code.evaluate("(element) => getComputedStyle(element).fontFamily").lower(),
        code.evaluate("(element) => getComputedStyle(element).fontFamily"),
    )
    underline = page.locator("span").filter(has_text="u̲n̲d̲e̲r̲").count()
    r.check("underline uses combining marks", underline >= 1, str(underline))

    page.get_by_role("link").first.click()
    page.wait_for_timeout(60)
    r.eq("link opens", page.evaluate("() => window.__opened"), ["https://example.com"])
    r.eq("link status", status(page), "Opened https://example.com")
    r.eq("source pane is closed", layout(page)["sourcePane"], False)


def scenario_formatting(page: Page, r: Results) -> None:
    set_source(page, "hello world")
    ensure_source(page)
    page.get_by_role("button", name="bold", exact=True).click()
    page.wait_for_timeout(50)
    r.contains("bold inserts markup", source_compact(page), "helloworld**bold**")
    page.get_by_role("button", name="italic", exact=True).click()
    page.wait_for_timeout(50)
    r.contains("italic inserts markup", source_compact(page), "*italic*")
    page.get_by_role("button", name="underline", exact=True).click()
    page.wait_for_timeout(50)
    r.contains("underline inserts markup", source_compact(page), "<u>underline</u>")
    r.eq("formatting status", status(page), "Replace the placeholder text")

    set_source(page, "hello")
    page.get_by_role("button", name="Title", exact=True).click()
    page.wait_for_timeout(60)
    r.contains("title style", source_compact(page), "#hello")
    page.get_by_role("button", name="Normal", exact=True).click()
    page.wait_for_timeout(60)
    r.check("normal removes heading", "hello" in source_compact(page) and "#hello" not in source_compact(page))
    page.get_by_role("button", name="Bullets", exact=True).click()
    page.wait_for_timeout(60)
    r.contains("bullet style", source_compact(page), "-hello")
    page.get_by_role("button", name="Numbering", exact=True).click()
    page.wait_for_timeout(60)
    r.contains("number style", source_compact(page), "1.hello")
    page.get_by_role("button", name="Quote", exact=True).click()
    page.wait_for_timeout(60)
    r.contains("quote style", source_compact(page), ">hello")

    size = page.locator("#body-size").inner_text()
    page.get_by_role("button", name="plus", exact=True).click()
    page.wait_for_timeout(40)
    r.eq("font grows", page.locator("#body-size").inner_text(), str(int(size) + 1))
    page.get_by_role("button", name="minus", exact=True).click()
    page.wait_for_timeout(40)
    r.eq("font shrinks", page.locator("#body-size").inner_text(), size)


def scenario_layout_ribbon(page: Page, r: Results) -> None:
    click_tab(page, "Layout")
    page.get_by_role("button", name="Narrow", exact=True).click()
    page.wait_for_timeout(60)
    r.eq(
        "narrow margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "34px",
    )
    r.eq("narrow status", status(page), "Narrow margins")
    page.get_by_role("button", name="Wide", exact=True).click()
    page.wait_for_timeout(60)
    r.eq(
        "wide margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "90px",
    )
    page.get_by_role("button", name="Normal", exact=True).click()
    page.wait_for_timeout(60)
    r.eq(
        "normal margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "64px",
    )

    def body_line_height() -> str:
        return page.evaluate(
            """() => {
              const span = [...document.querySelectorAll('span')].find(
                (element) => element.textContent?.trim() === 'Revenue'
              );
              return span ? getComputedStyle(span).lineHeight : '';
            }"""
        )

    page.get_by_role("button", name="1.0", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("single spacing", body_line_height(), "24px")
    page.get_by_role("button", name="1.5", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("one and a half spacing", body_line_height(), "36px")
    page.get_by_role("button", name="1.15", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("default spacing", body_line_height(), "28px")

    r.eq("layout ruler", page.get_by_role("img", name="Ruler", exact=True).count(), 1)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("layout hides ruler", page.get_by_role("img", name="Ruler", exact=True).count(), 0)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(60)


def scenario_review(page: Page, r: Results) -> None:
    click_tab(page, "Review")
    words = page.get_by_role("button", name="234 words", exact=True)
    r.eq("review words button", words.count(), 1)
    words.click()
    page.wait_for_timeout(40)
    r.eq("review words status", status(page), "234 words")
    page.get_by_role("button", name="2 min read", exact=True).click()
    page.wait_for_timeout(40)
    r.eq("review reading status", status(page), "2 minute read")
    r.eq(
        "spelling disabled",
        page.get_by_role("button", name="Spelling", exact=True).get_attribute("aria-disabled"),
        "true",
    )
    r.eq(
        "comments disabled",
        page.get_by_role("button", name="New comment", exact=True).get_attribute("aria-disabled"),
        "true",
    )


def scenario_view(page: Page, r: Results) -> None:
    click_tab(page, "View")
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("navigation hidden", layout(page)["search"], False)
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("navigation shown", layout(page)["search"], True)

    page.get_by_role("button", name="Source", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("view opens source", layout(page)["sourcePane"], True)
    r.eq("source does not overlap", source_rows_fit(page), True)
    page.get_by_role("button", name="Source", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("view closes source", layout(page)["sourcePane"], False)

    page.locator("#source-toggle").click()
    page.wait_for_timeout(60)
    r.eq("toolbar opens source", layout(page)["sourcePane"], True)
    r.eq("toolbar source status", status(page), "Markdown source open")
    page.locator("#reading-toggle").click()
    page.wait_for_timeout(60)
    r.eq("toolbar reading closes source", layout(page)["sourcePane"], False)
    r.eq("toolbar reading status", status(page), "Reading view")

    page.get_by_role("button", name="Focus mode", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("focus hides navigation", layout(page)["search"], False)
    r.eq("focus hides source", layout(page)["sourcePane"], False)
    r.eq("focus status", status(page), "Focus mode — panes hidden")


def source_rows_fit(page: Page) -> bool:
    return page.evaluate(
        """() => {
          const field = document.querySelector('[aria-label="Markdown source"]');
          if (!field) return false;
          const rows = [...field.querySelectorAll('div')].filter((element) =>
            element.style.cssText.includes('flex-direction: row') &&
            element.style.cssText.includes('min-height')
          );
          return rows.every((row) => {
            const spans = [...row.querySelectorAll('span')];
            if (spans.length === 0) return true;
            const used = Math.max(...spans.map((span) => span.getBoundingClientRect().height));
            return row.getBoundingClientRect().height + 1 >= used;
          });
        }"""
    )


def scenario_file(page: Page, r: Results) -> None:
    click_tab(page, "File")
    page.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("save status", status(page), "Saved to this device")
    page.get_by_role("button", name="Print", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("print stub", page.evaluate("() => window.__printed"), True)
    r.eq("print status", status(page), "Print dialog opened")

    click_tab(page, "Home")
    page.get_by_role("button", name="Copy all", exact=True).click()
    page.wait_for_timeout(60)
    copied = page.evaluate("() => navigator.clipboard.readText()")
    r.contains("copy all markdown", copied, "# Q4 Business Review")
    r.eq("copy all status", status(page), "Document copied")

    click_tab(page, "File")
    with page.expect_download() as download_info:
        page.get_by_role("button", name="Export .md", exact=True).click()
    download = download_info.value
    r.eq("export filename", download.suggested_filename, "Q4 Business Review.md")
    temp = Path(tempfile.mkdtemp()) / download.suggested_filename
    download.save_as(temp)
    r.eq("export content", temp.read_text(), copied)
    r.eq("export status", status(page), "Exported markdown")
    shutil.rmtree(temp.parent, ignore_errors=True)

    click_tab(page, "File")
    page.get_by_role("button", name="New", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("file new document", page.locator('[aria-label^="Open "]').count(), 4)
    r.eq("file new opens source", layout(page)["sourcePane"], True)
    close_source(page)
    page.get_by_role("button", name="Delete Untitled.md", exact=True).click()
    page.wait_for_timeout(60)

    click_tab(page, "Home")
    page.evaluate("() => navigator.clipboard.writeText('PASTED')")
    page.get_by_role("button", name="Paste", exact=True).click()
    page.wait_for_timeout(120)
    r.contains("paste opens source", source_text(page), "PASTED")
    close_source(page)


def scenario_persistence(page: Page, r: Results) -> None:
    set_source(page, "# Persisted\n\nHello from storage.")
    close_source(page)
    page.wait_for_timeout(80)
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[aria-label="Document page"]')
    page.wait_for_timeout(80)
    text = page_text(page)
    r.contains("reload keeps heading", text, "Persisted")
    r.contains("reload keeps body", text, "Hello from storage.")
    r.eq("reload keeps document count", page.locator('[aria-label^="Open "]').count(), 3)

    page.get_by_label("New document").click()
    page.wait_for_timeout(80)
    r.eq("new document persisted", page.locator('[aria-label^="Open "]').count(), 4)
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[aria-label="Document page"]')
    page.wait_for_timeout(80)
    r.eq("reload keeps new document", page.locator('[aria-label^="Open "]').count(), 4)


def scenario_ribbons(page: Page, r: Results) -> None:
    expected = {
        "File": ["New", "Save", "Print", "Export .md", "Copy all"],
        "Home": ["Paste", "Copy all", "Title", "Heading 1", "Heading 2", "Bullets", "Numbering", "Quote"],
        "Insert": ["Table", "Link", "Code block", "Divider", "Pictures", "Chart"],
        "Layout": ["Narrow", "Normal", "Wide", "1.0", "1.15", "1.5", "Ruler"],
        "Review": ["Spelling", "New comment"],
        "View": ["Navigation", "Source", "Ruler", "Focus mode"],
    }
    for tab, labels in expected.items():
        click_tab(page, tab)
        for label in labels:
            locator = page.get_by_role("button", name=label, exact=True)
            r.check(f"{tab} has {label}", locator.count() >= 1 and locator.first.is_visible())
    click_tab(page, "Insert")
    for label in ["Pictures", "Chart"]:
        r.eq(
            f"{label} disabled",
            page.get_by_role("button", name=label, exact=True).get_attribute("aria-disabled"),
            "true",
        )


def scenario_responsive(browser, base: str, r: Results) -> None:
    # fresh 800 first: navigation starts collapsed
    context = browser.new_context(
        viewport={"width": 800, "height": 600},
        permissions=["clipboard-read", "clipboard-write"],
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    page.add_init_script(INIT_SCRIPT)
    open_word(page, base)
    info = layout(page)
    r.eq("800 app fills", info["app"], [0, 0, 800, 600])
    r.eq("800 nav starts collapsed", info["search"], False)
    r.eq("800 status visible", round(info["status"][1] + info["status"][3]), 600)
    r.eq("800 no horizontal scroll", info["scrollWidth"], 800)

    click_tab(page, "View")
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("800 navigation panel", layout(page)["navClose"], True)
    page.get_by_role("button", name="Close navigation", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("800 navigation closes", layout(page)["navClose"], False)

    page.get_by_role("button", name="Source", exact=True).click()
    page.wait_for_timeout(100)
    info = layout(page)
    r.eq("800 source full width", round(info["source"][2]), 766)
    r.eq("800 source keeps status", round(info["status"][1] + info["status"][3]), 600)
    r.eq("800 source rows fit", source_rows_fit(page), True)
    page.get_by_role("button", name="Close source pane", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("800 source closes", layout(page)["sourcePane"], False)

    # mid-width source shares the row with the navigation pane
    page.set_viewport_size({"width": 1100, "height": 800})
    page.wait_for_timeout(120)
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(60)
    page.get_by_role("button", name="Source", exact=True).click()
    page.wait_for_timeout(100)
    info = layout(page)
    r.eq("1100 source keeps navigation", info["search"], True)
    r.eq("1100 source width", round(info["source"][2]), 852)
    r.eq("1100 no horizontal scroll", info["scrollWidth"], 1100)
    page.get_by_role("button", name="Close source pane", exact=True).click()
    page.wait_for_timeout(60)
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(60)

    # desktop split: page and source side by side
    page.set_viewport_size({"width": 1440, "height": 900})
    page.wait_for_timeout(150)
    click_tab(page, "Home")
    page.locator("#source-toggle").click()
    page.wait_for_timeout(100)
    info = layout(page)
    r.eq("desktop keeps page", round(info["page"][2]), 620)
    r.check("desktop keeps source", info["source"] is not None)
    r.check("desktop source starts after page", info["source"][0] > info["page"][0] + info["page"][2])
    page.screenshot(path=str(OUT / "word-source.png"))
    close_source(page)

    for width, height in [(1440, 900), (1280, 800), (1000, 700), (800, 600), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(150)
        info = layout(page)
        r.eq(f"{width}x{height} fills", info["app"], [0, 0, width, height])
        r.eq(f"{width}x{height} scroll height", info["scrollHeight"], height)
        r.eq(f"{width}x{height} scroll width", info["scrollWidth"], width)
        r.eq(f"{width}x{height} status bottom", round(info["status"][1] + info["status"][3]), height)
        r.eq(f"{width}x{height} ruler visible", info["ruler"], 1)

    page.set_viewport_size({"width": 800, "height": 600})
    page.wait_for_timeout(150)
    page.screenshot(path=str(OUT / "word-narrow.png"))
    page.set_viewport_size({"width": 1440, "height": 900})
    page.wait_for_timeout(150)
    page.screenshot(path=str(OUT / "word-final.png"))
    context.close()


def scenario_drag_source(page: Page, r: Results) -> None:
    ensure_source(page)
    field = page.get_by_role("textbox", name="Markdown source", exact=True)
    field.click()
    page.keyboard.press("Control+Home")
    page.keyboard.type("X")
    page.wait_for_timeout(80)
    r.contains("source typing updates document", page_text(page), "X# Q4 Business Review")
    r.contains("source caret status", page.locator("#source-position").inner_text(), "Ln 1")
    close_source(page)


def write_report(results: Results, started: float) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    groups = []
    for group in results.groups:
        rows = [row for row in results.rows if row["group"] == group]
        groups.append((group, len(rows), len([row for row in rows if not row["ok"]])))
    lines = [
        "# Word end-to-end",
        "",
        "Generated by `npm run e2e:word` in headless Chromium.",
        "",
        "| Scenario | Checks | Failed |",
        "|---|---:|---:|",
    ]
    for group, total, failed in groups:
        lines.append(f"| {group} | {total} | {failed} |")
    total = len(results.rows)
    failed = len(results.failures())
    lines += [
        f"| **Total** | **{total}** | **{failed}** |",
        "",
        f"Duration: {time.time() - started:.1f}s",
        "",
    ]
    if results.failures():
        lines += ["## Failures", ""]
        for row in results.failures():
            lines.append(f"- **{row['group']} / {row['name']}** — {row['detail']}")
        lines.append("")
    else:
        lines += ["All checks passed.", ""]
    lines += [
        "## Screenshots",
        "",
        "![Initial](word-initial.png)",
        "",
        "![Source](word-source.png)",
        "",
        "![Narrow](word-narrow.png)",
        "",
        "![Final](word-final.png)",
        "",
    ]
    REPORT.write_text("\n".join(lines))
    print(f"report: {REPORT}")
    print(f"{total - failed}/{total} checks passed")
    for row in results.failures():
        print(f"FAIL {row['group']} / {row['name']}: {row['detail']}")


def main() -> int:
    started = time.time()
    OUT.mkdir(parents=True, exist_ok=True)
    for stale in OUT.glob("word-failure-*.png"):
        stale.unlink()
    build()
    server, base = serve(WEB_DIR)
    results = Results()
    scenarios = [
        ("layout", scenario_layout),
        ("navigation", scenario_navigation),
        ("rendering", scenario_rendering),
        ("formatting", scenario_formatting),
        ("layout ribbon", scenario_layout_ribbon),
        ("review", scenario_review),
        ("view", scenario_view),
        ("file", scenario_file),
        ("persistence", scenario_persistence),
        ("source editing", scenario_drag_source),
        ("ribbon tabs", scenario_ribbons),
    ]
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            try:
                for group, scenario in scenarios:
                    results.start(group)
                    context, page = open_fresh(browser, base)
                    try:
                        scenario(page, results)
                    except Exception as error:  # noqa: BLE001
                        results.fail("scenario completed", f"{type(error).__name__}: {error}")
                        page.screenshot(path=str(OUT / f"word-failure-{group.replace(' ', '-')}.png"))
                    finally:
                        context.close()
                results.start("responsive")
                scenario_responsive(browser, base, results)
            finally:
                browser.close()
    finally:
        server.shutdown()
        write_report(results, started)
    return 0 if not results.failures() else 1


if __name__ == "__main__":
    sys.exit(main())
