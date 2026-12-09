#!/usr/bin/env python3
"""Drive the rich Word editor and every ribbon command in Chromium."""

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
    page.wait_for_selector('[aria-label="Document editor"]')
    page.wait_for_selector("#word-status")
    page.wait_for_timeout(100)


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
    page.wait_for_timeout(50)


def status(page: Page) -> str:
    return page.locator("#word-status").inner_text().strip()


def stats(page: Page) -> str:
    return page.locator("#word-stats").inner_text().strip()


def layout(page: Page) -> dict[str, object]:
    return page.evaluate(
        """() => {
          const root = document.querySelector('[data-tardis-ts="0"]');
          const app = root?.firstElementChild;
          const appRect = app?.getBoundingClientRect();
          const status = document.querySelector('#word-status')?.parentElement;
          const statusRect = status?.getBoundingClientRect();
          const doc = document.querySelector('[aria-label="Document page"]');
          const docRect = doc?.getBoundingClientRect();
          const editor = document.querySelector('[aria-label="Document editor"]');
          const editorRect = editor?.getBoundingClientRect();
          return {
            app: appRect ? [appRect.x, appRect.y, appRect.width, appRect.height] : null,
            scrollHeight: document.documentElement.scrollHeight,
            scrollWidth: document.documentElement.scrollWidth,
            status: statusRect
              ? [statusRect.x, statusRect.y, statusRect.width, statusRect.height]
              : null,
            page: docRect ? [docRect.x, docRect.y, docRect.width, docRect.height] : null,
            editor: editorRect
              ? [editorRect.x, editorRect.y, editorRect.width, editorRect.height]
              : null,
            search: !!document.querySelector('[aria-label="Search documents"]'),
            navClose: !!document.querySelector('[aria-label="Close navigation"]'),
            ruler: document.querySelectorAll('[role="img"][aria-label="Ruler"]').length,
          };
        }"""
    )


def normalized(text: str) -> str:
    compact = re.sub(r"\s+", " ", text.replace("\u0332", "")).strip()
    return re.sub(r"\s+([,.;:])", r"\1", compact)


def editor_text(page: Page) -> str:
    return normalized(page.locator('[aria-label="Document editor"]').inner_text())


def editor_html(page: Page) -> str:
    return page.eval_on_selector(
        '[aria-label="Document editor"]', "(element) => element.innerHTML"
    )


def set_editor_html(page: Page, html: str) -> None:
    page.eval_on_selector(
        '[aria-label="Document editor"]',
        """(element, value) => {
          element.innerHTML = value;
          element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
        }""",
        html,
    )
    page.wait_for_timeout(120)


def select_text(page: Page, word: str) -> bool:
    return page.evaluate(
        """(word) => {
          const editor = document.querySelector('[aria-label="Document editor"]');
          if (!editor) return false;
          const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const index = node.nodeValue.indexOf(word);
            if (index < 0) continue;
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + word.length);
            const selection = getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            editor.focus();
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
          }
          return false;
        }""",
        word,
    )


def selection_style(page: Page, prop: str) -> str:
    return page.evaluate(
        """(prop) => {
          const selection = getSelection();
          if (!selection || selection.rangeCount === 0) return '';
          let node = selection.getRangeAt(0).startContainer;
          if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
          if (!(node instanceof HTMLElement)) return '';
          return getComputedStyle(node).getPropertyValue(prop);
        }""",
        prop,
    )


def block_style(page: Page, text: str, prop: str) -> str:
    return page.evaluate(
        """([text, prop]) => {
          const editor = document.querySelector('[aria-label="Document editor"]');
          const element = [...editor.querySelectorAll('p,h1,h2,h3,li,blockquote')].find(
            (node) => node.textContent.includes(text)
          );
          return element ? getComputedStyle(element).getPropertyValue(prop) : '';
        }""",
        [text, prop],
    )


def set_search(page: Page, text: str) -> None:
    field = page.get_by_role("textbox", name="Search documents", exact=True)
    field.click()
    page.keyboard.press("Control+a")
    if text:
        page.keyboard.type(text)
    else:
        page.keyboard.press("Backspace")
    page.wait_for_timeout(100)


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
    r.eq("document page width", round(page_rect[2]), 700)
    r.check("rich editor is mounted", info["editor"] is not None)
    r.eq("navigation is open", info["search"], True)
    r.eq("ruler is visible", info["ruler"], 1)
    r.eq("initial status", status(page), "Saved locally")
    r.eq("initial stats", stats(page), "Page 1 of 1 · 234 words · 2 min")
    r.eq("locale", page.locator("#word-locale").inner_text(), "English (United States)")
    titles = page.eval_on_selector_all(
        '[aria-label^="Open "]',
        "(elements) => elements.map((element) => element.getAttribute('aria-label'))",
    )
    r.eq("document count", len(titles), 3)
    r.check("docx titles", all(title.endswith(".docx") for title in titles), str(titles))
    r.eq("no read mode", page.get_by_role("button", name="Reading view", exact=True).count(), 0)
    r.eq("no source mode", page.get_by_role("button", name="Edit source", exact=True).count(), 0)

    text = editor_text(page)
    r.contains("heading renders", text, "Q4 Business Review")
    r.contains("paragraph renders", text, "Revenue closed at $24,196 for the quarter")
    r.eq("seed table", page.locator('[aria-label="Document editor"] table').count(), 1)
    r.eq("seed table rows", page.locator('[aria-label="Document editor"] tr').count(), 5)
    r.eq("inline bold", page.locator('[aria-label="Document editor"] strong').count() >= 2, True)

    for label in ["Bold", "Italic", "Underline", "Sans", "Serif", "Mono"]:
        r.check(f"home has {label}", page.get_by_role("button", name=label, exact=True).count() == 1)
    r.eq("color palette", page.locator('[aria-label^="Text color "]').count(), 8)
    page.screenshot(path=str(OUT / "word-initial.png"))


def scenario_direct_edit(page: Page, r: Results) -> None:
    editor = page.locator('[aria-label="Document editor"]')
    editor.click()
    page.keyboard.press("Control+End")
    page.keyboard.press("Enter")
    page.keyboard.type("Direct edit works.")
    page.wait_for_timeout(150)
    r.contains("typing updates the page", editor_text(page), "Direct edit works.")
    r.eq("typing saves", status(page), "Saved locally")

    page.keyboard.press("Control+z")
    page.wait_for_timeout(120)
    r.check(
        "browser undo removes the text",
        "Direct edit works." not in editor_text(page),
        editor_text(page)[-80:],
    )
    page.keyboard.press("Control+y")
    page.wait_for_timeout(120)
    r.contains("browser redo restores the text", editor_text(page), "Direct edit works.")

    r.contains("status word count updates", stats(page), "words")
    r.eq("source pane stays gone", page.get_by_label("Markdown source").count(), 0)


def scenario_formatting(page: Page, r: Results) -> None:
    set_editor_html(page, "<p>Format me now</p>")
    r.check("select format", select_text(page, "Format"))
    page.get_by_role("button", name="Bold", exact=True).click()
    page.wait_for_timeout(100)
    r.check("bold applies", int(selection_style(page, "font-weight") or 400) >= 600, selection_style(page, "font-weight"))
    r.check("bold markup", "<b>" in editor_html(page) or "strong" in editor_html(page))

    select_text(page, "me")
    page.get_by_role("button", name="Sans", exact=True).click()
    page.wait_for_timeout(100)
    r.contains("font family", selection_style(page, "font-family"), "Arial")

    select_text(page, "now")
    page.get_by_role("button", name="Increase font size", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("font size", selection_style(page, "font-size"), "18px")
    r.eq("font size readout", page.locator("#word-font-size").inner_text(), "18")

    select_text(page, "now")
    page.get_by_role("button", name="Text color #c00000", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("text color", selection_style(page, "color"), "rgb(192, 0, 0)")

    select_text(page, "now")
    page.get_by_role("button", name="Align center", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("alignment", block_style(page, "Format me now", "text-align"), "center")

    set_editor_html(page, "<p>Alpha</p><p>Beta</p>")
    select_text(page, "Alpha")
    page.get_by_role("button", name="Bullets", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("bullets", page.locator('[aria-label="Document editor"] ul li').count(), 1)

    set_editor_html(page, "<p>Chapter</p>")
    select_text(page, "Chapter")
    page.get_by_role("button", name="Title", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("title style", page.locator('[aria-label="Document editor"] h1').count(), 1)
    r.contains("title text", editor_text(page), "Chapter")

    set_editor_html(page, "<p><b>Bold</b> <span style='color: rgb(192, 0, 0)'>red</span></p>")
    select_text(page, "Bold")
    page.get_by_role("button", name="Clear formatting", exact=True).click()
    page.wait_for_timeout(80)
    r.check("clear formatting", "<b>" not in editor_html(page), editor_html(page))


def scenario_insert(page: Page, r: Results) -> None:
    click_tab(page, "Insert")
    page.locator('[aria-label="Document editor"]').click()
    page.keyboard.press("Control+End")
    page.get_by_role("button", name="Table", exact=True).click()
    page.wait_for_timeout(120)
    r.eq("insert table", page.locator('[aria-label="Document editor"] table').count(), 2)

    page.get_by_role("button", name="Link", exact=True).click()
    page.wait_for_timeout(100)
    r.check(
        "insert link",
        page.locator('[aria-label="Document editor"] a[href="https://example.com"]').count() >= 1,
    )

    page.get_by_role("button", name="Code block", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("insert code block", page.locator('[aria-label="Document editor"] pre').count(), 1)

    page.get_by_role("button", name="Divider", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("insert divider", page.locator('[aria-label="Document editor"] hr').count(), 2)


def scenario_layout_ribbon(page: Page, r: Results) -> None:
    click_tab(page, "Layout")
    page.get_by_role("button", name="Narrow", exact=True).click()
    page.wait_for_timeout(80)
    r.eq(
        "narrow margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "34px",
    )
    r.eq("narrow status", status(page), "Narrow margins")
    page.get_by_role("button", name="Wide", exact=True).click()
    page.wait_for_timeout(80)
    r.eq(
        "wide margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "90px",
    )
    page.get_by_role("button", name="Normal", exact=True).click()
    page.wait_for_timeout(80)
    r.eq(
        "normal margins",
        page.eval_on_selector('[aria-label="Document page"]', "(e) => getComputedStyle(e).paddingLeft"),
        "64px",
    )

    page.get_by_role("button", name="1.0", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("single spacing", block_style(page, "Revenue closed", "line-height"), "24px")
    page.get_by_role("button", name="1.5", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("one and a half spacing", block_style(page, "Revenue closed", "line-height"), "36px")
    page.get_by_role("button", name="1.15", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("default spacing", block_style(page, "Revenue closed", "line-height"), "28px")

    r.eq("layout ruler", page.get_by_role("img", name="Ruler", exact=True).count(), 1)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("layout hides ruler", page.get_by_role("img", name="Ruler", exact=True).count(), 0)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(80)


def scenario_navigation(page: Page, r: Results) -> None:
    set_search(page, "release")
    r.eq("search filters documents", page.locator('[aria-label^="Open "]').count(), 1)
    page.get_by_role("button", name="Open Release notes.docx", exact=True).click()
    page.wait_for_timeout(120)
    r.eq("document opens", status(page), "Opened Release notes.docx")
    r.contains("selected document content", editor_text(page), "Tardis TS 2.0")
    r.eq("selected document stats", stats(page), "Page 1 of 1 · 51 words · 1 min")

    set_search(page, "zzz")
    r.eq("empty search message", page.get_by_text("No matching documents", exact=True).count(), 1)
    set_search(page, "")
    r.eq("search clears", page.locator('[aria-label^="Open "]').count(), 3)

    page.get_by_label("New document").click()
    page.wait_for_timeout(120)
    r.eq("new document count", page.locator('[aria-label^="Open "]').count(), 4)
    r.contains("new document content", editor_text(page), "Start writing")
    r.eq("new document status", status(page), "New document created")
    r.eq("new document title", page.locator('[aria-label="Document editor"]').count(), 1)

    page.get_by_role("button", name="Delete Untitled.docx", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("document delete", page.locator('[aria-label^="Open "]').count(), 3)
    r.eq("document delete status", status(page), "Document deleted")

    page.get_by_role("button", name="Delete Q4 Business Review.docx", exact=True).click()
    page.wait_for_timeout(80)
    page.get_by_role("button", name=re.compile("Delete .*"), exact=False).first.click()
    page.wait_for_timeout(80)
    page.get_by_role("button", name=re.compile("Delete .*"), exact=False).first.click()
    page.wait_for_timeout(80)
    r.eq("last document remains", page.locator('[aria-label^="Open "]').count(), 1)
    r.eq("last document protected", status(page), "The last document cannot be deleted")


def scenario_review(page: Page, r: Results) -> None:
    click_tab(page, "Review")
    words = page.get_by_role("button", name="234 words", exact=True)
    r.eq("review words button", words.count(), 1)
    words.click()
    page.wait_for_timeout(50)
    r.eq("review words status", status(page), "234 words")
    page.get_by_role("button", name="2 min read", exact=True).click()
    page.wait_for_timeout(50)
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
    page.wait_for_timeout(80)
    r.eq("navigation hidden", layout(page)["search"], False)
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("navigation shown", layout(page)["search"], True)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("view hides ruler", page.get_by_role("img", name="Ruler", exact=True).count(), 0)
    page.get_by_role("button", name="Ruler", exact=True).click()
    page.wait_for_timeout(80)
    page.get_by_role("button", name="Focus mode", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("focus hides navigation", layout(page)["search"], False)
    r.eq("focus status", status(page), "Focus mode — panes hidden")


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
    r.contains("copy all text", copied, "Q4 Business Review")
    r.eq("copy all status", status(page), "Document copied")

    click_tab(page, "File")
    with page.expect_download() as download_info:
        page.get_by_role("button", name="Export .doc", exact=True).click()
    download = download_info.value
    r.eq("export filename", download.suggested_filename, "Q4 Business Review.doc")
    temp = Path(tempfile.mkdtemp()) / download.suggested_filename
    download.save_as(temp)
    exported = temp.read_text()
    r.contains("export content", exported, "<h1>Q4 Business Review</h1>")
    r.contains("export is word html", exported, "<html>")
    r.eq("export status", status(page), "Exported Word document")
    shutil.rmtree(temp.parent, ignore_errors=True)

    click_tab(page, "Home")
    page.locator('[aria-label="Document editor"]').click()
    page.keyboard.press("Control+End")
    page.evaluate("() => navigator.clipboard.writeText('PASTED')")
    page.get_by_role("button", name="Paste", exact=True).click()
    page.wait_for_timeout(150)
    r.contains("paste inserts text", editor_text(page), "PASTED")

    click_tab(page, "File")
    page.get_by_role("button", name="New", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("file new document", page.locator('[aria-label^="Open "]').count(), 4)
    r.contains("file new content", editor_text(page), "Start writing")


def scenario_persistence(page: Page, r: Results) -> None:
    set_editor_html(page, "<h1>Persisted</h1><p>Hello <strong>storage</strong>.</p>")
    r.contains("edit persisted in page", editor_text(page), "Hello storage.")
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[aria-label="Document editor"]')
    page.wait_for_timeout(120)
    r.contains("reload keeps heading", editor_text(page), "Persisted")
    r.contains("reload keeps body", editor_text(page), "Hello storage.")
    r.eq("reload keeps bold", page.locator('[aria-label="Document editor"] strong').count(), 1)
    r.eq("reload keeps document count", page.locator('[aria-label^="Open "]').count(), 3)

    page.get_by_label("New document").click()
    page.wait_for_timeout(100)
    r.eq("new document persisted", page.locator('[aria-label^="Open "]').count(), 4)
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[aria-label="Document editor"]')
    page.wait_for_timeout(100)
    r.eq("reload keeps new document", page.locator('[aria-label^="Open "]').count(), 4)


def scenario_ribbons(page: Page, r: Results) -> None:
    expected = {
        "File": ["New", "Save", "Print", "Export .doc", "Copy all"],
        "Home": [
            "Paste",
            "Copy all",
            "Bold",
            "Italic",
            "Underline",
            "Clear formatting",
            "Sans",
            "Serif",
            "Mono",
            "Decrease font size",
            "Increase font size",
            "Align left",
            "Align center",
            "Align right",
            "Bullets",
            "Numbering",
            "Quote",
            "Normal",
            "Title",
            "Heading 1",
            "Heading 2",
            "Undo",
            "Redo",
        ],
        "Insert": ["Table", "Link", "Code block", "Divider", "Pictures", "Chart"],
        "Layout": ["Narrow", "Normal", "Wide", "1.0", "1.15", "1.5", "Ruler"],
        "Review": ["Spelling", "New comment"],
        "View": ["Navigation", "Ruler", "Focus mode"],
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
    r.eq("800 page width", round(info["page"][2]), 700)
    r.check("800 editor visible", info["editor"] is not None)

    click_tab(page, "View")
    page.get_by_role("button", name="Navigation", exact=True).click()
    page.wait_for_timeout(100)
    r.eq("800 navigation panel", layout(page)["navClose"], True)
    page.get_by_role("button", name="Close navigation", exact=True).click()
    page.wait_for_timeout(80)
    r.eq("800 navigation closes", layout(page)["navClose"], False)

    for width, height in [(1440, 900), (1280, 800), (1000, 700), (800, 600), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(160)
        info = layout(page)
        r.eq(f"{width}x{height} fills", info["app"], [0, 0, width, height])
        r.eq(f"{width}x{height} scroll height", info["scrollHeight"], height)
        r.eq(f"{width}x{height} scroll width", info["scrollWidth"], width)
        r.eq(f"{width}x{height} status bottom", round(info["status"][1] + info["status"][3]), height)
        r.eq(f"{width}x{height} page width", round(info["page"][2]), 700)
        r.eq(f"{width}x{height} ruler visible", info["ruler"], 1)

    page.set_viewport_size({"width": 800, "height": 600})
    page.wait_for_timeout(160)
    page.screenshot(path=str(OUT / "word-narrow.png"))
    page.set_viewport_size({"width": 1440, "height": 900})
    page.wait_for_timeout(160)
    page.screenshot(path=str(OUT / "word-final.png"))
    context.close()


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
        "Desktop runs the same web bundle in the native WebView "
        "(`examples/word/tardis.json`); this report covers the browser host.",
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
        ("direct editing", scenario_direct_edit),
        ("formatting", scenario_formatting),
        ("insert", scenario_insert),
        ("layout ribbon", scenario_layout_ribbon),
        ("navigation", scenario_navigation),
        ("review", scenario_review),
        ("view", scenario_view),
        ("file", scenario_file),
        ("persistence", scenario_persistence),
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
