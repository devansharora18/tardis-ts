#!/usr/bin/env python3
"""Drive every working spreadsheet feature in a real Chromium session."""

from __future__ import annotations

import functools
import http.server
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
WEB_DIR = ROOT / "dist" / "sheet-e2e"
OUT = ROOT / "docs" / "e2e"
REPORT = OUT / "spreadsheet.md"
VIEWPORT = {"width": 1440, "height": 900}
INIT_SCRIPT = """
window.__printed = false;
window.print = () => { window.__printed = true; };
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
            "examples/spreadsheet/app.tsx",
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
        return self.check(
            name,
            actual == expected,
            f"expected {expected!r}, got {actual!r}",
        )

    def contains(self, name: str, actual: str, expected: str) -> bool:
        return self.check(
            name,
            expected in actual,
            f"expected {expected!r} in {actual!r}",
        )

    def fail(self, name: str, detail: str) -> None:
        self.check(name, False, detail)

    def failures(self, group: str | None = None) -> list[dict[str, object]]:
        return [
            row
            for row in self.rows
            if not row["ok"] and (group is None or row["group"] == group)
        ]


def cell(page: Page, ref: str):
    return page.locator(f'[role="gridcell"][aria-label="{ref}"]')


def cell_text(page: Page, ref: str) -> str:
    locator = cell(page, ref)
    if locator.count() == 0:
        return ""
    return locator.first.inner_text().strip()


def select(page: Page, from_ref: str, to_ref: str) -> None:
    cell(page, from_ref).click()
    page.keyboard.down("Shift")
    cell(page, to_ref).click()
    page.keyboard.up("Shift")
    page.wait_for_timeout(40)


def click_button(page: Page, label: str) -> None:
    page.get_by_role("button", name=label, exact=True).click()
    page.wait_for_timeout(40)


def click_tab(page: Page, label: str) -> None:
    page.get_by_role("tab", name=label, exact=True).click()
    page.wait_for_timeout(40)


def click_sheet(page: Page, name: str) -> None:
    page.locator(f'[role="tab"][aria-label="Sheet {name}"]').click()
    page.wait_for_timeout(40)


def status(page: Page) -> str:
    return page.locator("#sheet-status").inner_text().strip()


def stats(page: Page) -> str:
    return page.locator("#sheet-stats").inner_text().strip()


def name_box(page: Page) -> str:
    return page.locator("#name-box").inner_text().strip()


def formula_text(page: Page) -> str:
    return page.locator("#formula-bar").inner_text().strip()


def style(page: Page, ref: str, prop: str) -> str:
    return page.eval_on_selector(
        f'[role="gridcell"][aria-label="{ref}"]',
        "(element, property) => getComputedStyle(element).getPropertyValue(property)",
        prop,
    ).strip()


def text_style(page: Page, ref: str, prop: str) -> str:
    return page.eval_on_selector(
        f'[role="gridcell"][aria-label="{ref}"] span',
        "(element, property) => getComputedStyle(element).getPropertyValue(property)",
        prop,
    ).strip()


def edit_cell(page: Page, ref: str, value: str) -> None:
    cell(page, ref).click()
    page.keyboard.press("F2")
    page.wait_for_timeout(30)
    page.keyboard.press("Control+a")
    page.keyboard.type(value)
    page.keyboard.press("Enter")
    page.wait_for_timeout(50)


def edit_formula(page: Page, ref: str, value: str) -> None:
    cell(page, ref).click()
    page.locator("#formula-bar").click()
    page.keyboard.press("Control+a")
    page.keyboard.type(value)
    page.keyboard.press("Enter")
    page.wait_for_timeout(50)


def layout(page: Page) -> dict[str, object]:
    return page.evaluate(
        """() => {
          const root = document.querySelector('[data-tardis-ts="0"]');
          const app = root?.firstElementChild;
          const appRect = app?.getBoundingClientRect();
          const status = document.querySelector('#sheet-status')?.parentElement;
          const statusRect = status?.getBoundingClientRect();
          const grid = document.querySelector('#sheet-grid')?.getBoundingClientRect();
          const formula = document.querySelector('#formula-bar')?.getBoundingClientRect();
          return {
            scrollHeight: document.documentElement.scrollHeight,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            innerHeight: window.innerHeight,
            app: appRect ? [appRect.x, appRect.y, appRect.width, appRect.height] : null,
            status: statusRect
              ? [statusRect.x, statusRect.y, statusRect.width, statusRect.height]
              : null,
            grid: grid ? [grid.x, grid.y, grid.width, grid.height] : null,
            formula: formula
              ? [formula.x, formula.y, formula.width, formula.height]
              : null,
            cells: document.querySelectorAll('[role="gridcell"]').length,
          };
        }"""
    )


def open_sheet(page: Page, base: str) -> None:
    page.goto(base, wait_until="networkidle")
    page.wait_for_selector('[role="gridcell"][aria-label="A1"]')
    page.wait_for_selector("#sheet-status")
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
    open_sheet(page, base)
    return context, page


def scenario_layout(page: Page, r: Results) -> None:
    info = layout(page)
    r.eq("app fills the viewport", info["app"], [0, 0, 1440, 900])
    r.eq("page does not scroll vertically", info["scrollHeight"], 900)
    r.eq("page does not scroll horizontally", info["scrollWidth"], 1440)
    status_box = info["status"]
    assert isinstance(status_box, list)
    r.eq("status bar bottom edge", round(status_box[1] + status_box[3]), 900)
    grid_box = info["grid"]
    assert isinstance(grid_box, list)
    r.check("grid leaves room for the status bar", grid_box[1] + grid_box[3] <= 877)
    r.check("grid is virtualized", 200 <= info["cells"] <= 400, str(info["cells"]))
    formula_box = info["formula"]
    assert isinstance(formula_box, list)
    r.check(
        "formula bar fits",
        formula_box[0] + formula_box[2] <= 1440,
        str(formula_box),
    )
    r.eq("formula bar width", round(formula_box[2]), 1190)
    edge = page.evaluate(
        """() => {
          const grid = document.querySelector('#sheet-grid').getBoundingClientRect();
          const last = document
            .querySelector('[role="gridcell"][aria-label="J2"]')
            .getBoundingClientRect();
          return Math.round(grid.right - 1 - last.right);
        }"""
    )
    r.check("ten columns fill the grid", 0 <= edge <= 2, f"right gap {edge}px")
    r.eq("initial status", status(page), "Ready")
    r.eq("initial name box", name_box(page), "A1")
    r.eq("initial formula bar", formula_text(page), "Item")
    r.eq("sheet count", page.locator("#sheet-count").inner_text(), "2 sheets")
    r.eq(
        "sheet tabs",
        page.locator('[role="tab"][aria-label^="Sheet "]').all_inner_texts(),
        ["Q4 Budget", "Assumptions"],
    )

    expected = {
        "A1": "Item",
        "B2": "120",
        "C2": "49.5",
        "D2": "$5,940.00",
        "E2": "$3,682.80",
        "F2": "$2,257.20",
        "G2": "38.0%",
        "B8": "506",
        "D8": "$24,196.50",
        "E8": "$15,001.83",
        "F8": "$9,194.67",
        "G8": "38.0%",
        "D10": "$28,551.87",
        "G10": "40.0%",
        "A13": "Unit price held flat through Q1. Services margin assumes 62% delivery cost.",
    }
    for ref, value in expected.items():
        r.eq(f"seed {ref}", cell_text(page, ref), value)

    page.screenshot(path=str(OUT / "spreadsheet-initial.png"))


def scenario_navigation(page: Page, r: Results) -> None:
    cell(page, "C3").click()
    r.eq("click selects a cell", name_box(page), "C3")
    r.eq("click loads the formula bar", formula_text(page), "39")

    page.keyboard.press("ArrowRight")
    r.eq("arrow right", name_box(page), "D3")
    page.keyboard.press("ArrowDown")
    r.eq("arrow down", name_box(page), "D4")
    page.keyboard.press("PageDown")
    r.eq("page down", name_box(page), "D24")
    page.keyboard.press("PageUp")
    r.eq("page up", name_box(page), "D4")
    page.keyboard.press("Home")
    r.eq("home", name_box(page), "A4")
    page.keyboard.press("End")
    r.eq("end", name_box(page), "J4")
    page.keyboard.press("Shift+Tab")
    r.eq("shift tab", name_box(page), "I4")

    cell(page, "B2").click()
    for _ in range(3):
        page.keyboard.press("Shift+ArrowDown")
    page.wait_for_timeout(40)
    r.eq("shift range", name_box(page), "B2:B5")
    r.contains("range stats count", stats(page), "Count: 4")
    r.contains("range stats sum", stats(page), "Sum: 474")

    page.get_by_role("button", name="Select row 3", exact=True).click()
    r.eq("row header range", name_box(page), "A3:J3")
    r.eq("row selection status", status(page), "Row 3 selected")
    page.get_by_role("button", name="Select column C", exact=True).click()
    r.eq("column header range", name_box(page), "C1:C13")
    r.eq("column selection status", status(page), "Column C selected")
    page.get_by_role("button", name="Select used range", exact=True).click()
    r.eq("select all range", name_box(page), "A1:J13")
    r.eq("select all status", status(page), "Used range selected")

    start = cell(page, "B2").bounding_box()
    middle = cell(page, "C3").bounding_box()
    end = cell(page, "C4").bounding_box()
    assert start and middle and end
    page.mouse.move(start["x"] + start["width"] / 2, start["y"] + start["height"] / 2)
    page.mouse.down()
    page.mouse.move(middle["x"] + middle["width"] / 2, middle["y"] + middle["height"] / 2, steps=4)
    page.wait_for_timeout(50)
    r.eq("drag updates before release", name_box(page), "B2:C3")
    page.mouse.move(end["x"] + end["width"] / 2, end["y"] + end["height"] / 2, steps=4)
    page.wait_for_timeout(50)
    r.eq("drag extends before release", name_box(page), "B2:C4")
    page.mouse.up()
    page.wait_for_timeout(40)
    r.eq("drag selection", name_box(page), "B2:C4")
    r.eq(
        "drag does not select text",
        page.evaluate("() => window.getSelection()?.toString() ?? ''"),
        "",
    )

    cell(page, "B2").click()
    page.keyboard.press("Control+a")
    r.eq("control a selection", name_box(page), "A1:J13")
    cell(page, "B2").click()
    click_button(page, "Bold")
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(30)
    r.eq("arrows work after a ribbon command", name_box(page), "B3")
    page.keyboard.press("ArrowUp")
    page.wait_for_timeout(30)
    r.eq("arrows return to the active cell", name_box(page), "B2")

    # Scrolling virtualizes rows and keyboard movement reveals the active cell.
    grid = page.locator("#sheet-grid").bounding_box()
    assert grid
    page.mouse.move(grid["x"] + grid["width"] / 2, grid["y"] + grid["height"] / 2)
    page.mouse.wheel(0, 2700)
    page.wait_for_timeout(120)
    visible = page.evaluate(
        """() => {
          const grid = document.querySelector('#sheet-grid').getBoundingClientRect();
          return [...document.querySelectorAll('[role="gridcell"]')]
            .filter((element) => {
              const rect = element.getBoundingClientRect();
              return (
                rect.y >= grid.y + 26 &&
                rect.y + rect.height <= grid.bottom - 2 &&
                element.getAttribute('aria-label')?.startsWith('A')
              );
            })
            .map((element) => element.getAttribute('aria-label'));
        }"""
    )
    r.check("scrolling mounts later rows", bool(visible) and visible[0] != "A1", str(visible[:2]))
    r.check("scrolling stays virtualized", layout(page)["cells"] <= 400)
    assert visible
    page.get_by_role("gridcell", name=visible[0], exact=True).click()
    page.keyboard.press("PageDown")
    page.wait_for_timeout(80)
    selected = name_box(page)
    r.eq("page down moves twenty rows", selected, f"A{int(visible[0][1:]) + 20}")
    visible_after = page.evaluate(
        """(ref) => {
          const grid = document.querySelector('#sheet-grid').getBoundingClientRect();
          const element = document.querySelector(`[role="gridcell"][aria-label="${ref}"]`);
          if (!element) return false;
          const rect = element.getBoundingClientRect();
          return rect.y >= grid.y + 26 && rect.y + rect.height <= grid.bottom - 2;
        }""",
        selected,
    )
    r.check("keyboard reveals the active cell", visible_after)
    page.mouse.wheel(0, -4000)
    page.wait_for_timeout(120)
    r.check("scrolling back restores row one", cell(page, "A1").count() == 1)


def scenario_editing(page: Page, r: Results) -> None:
    edit_cell(page, "B2", "77")
    r.eq("in-cell edit", cell_text(page, "B2"), "77")
    r.eq("enter moves down", name_box(page), "B3")
    r.eq("edit status", status(page), "B2 saved")

    cell(page, "B3").click()
    page.keyboard.type("9")
    page.wait_for_timeout(40)
    r.check("typing starts an in-cell edit", page.locator('[role="textbox"][aria-label="B3"]').count() == 1)
    page.keyboard.press("Escape")
    page.wait_for_timeout(40)
    r.eq("escape cancels the edit", cell_text(page, "B3"), "86")
    r.eq("escape closes the editor", page.locator('[role="textbox"][aria-label="B3"]').count(), 0)

    cell(page, "C2").dblclick()
    page.wait_for_timeout(50)
    r.check("double click edits", page.locator('[role="textbox"][aria-label="C2"]').count() == 1)
    page.keyboard.press("Control+a")
    page.keyboard.type("50")
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    r.eq("double click commits", cell_text(page, "C2"), "50")
    r.eq("dependents recalculate", cell_text(page, "D2"), "$3,850.00")

    cell(page, "C2").dblclick()
    page.wait_for_timeout(40)
    page.keyboard.type("oops")
    page.keyboard.press("Escape")
    page.wait_for_timeout(40)
    r.eq("double click escape", cell_text(page, "C2"), "50")

    cell(page, "B3").click()
    page.keyboard.press("F2")
    page.keyboard.press("Control+a")
    page.keyboard.type("42")
    page.keyboard.press("Tab")
    page.wait_for_timeout(50)
    r.eq("tab commits the edit", cell_text(page, "B3"), "42")
    r.eq("tab moves right", name_box(page), "C3")
    page.keyboard.press("Shift+Tab")
    page.wait_for_timeout(50)
    r.eq("shift tab moves left", name_box(page), "B3")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)

    edit_formula(page, "D2", "=B2*C2+1")
    r.eq("formula bar edit", cell_text(page, "D2"), "$3,851.00")
    r.eq("formula bar moved down", name_box(page), "D3")
    r.eq("formula bar status", status(page), "D2 saved")

    cell(page, "B9").click()
    page.keyboard.type("=1/0")
    page.keyboard.press("Enter")
    page.wait_for_timeout(50)
    r.eq("formula errors render", cell_text(page, "B9"), "#ERROR!")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.eq("undo clears the error", cell_text(page, "B9"), "")

    cell(page, "B2").click()
    page.keyboard.press("Delete")
    page.wait_for_timeout(50)
    r.eq("delete clears a cell", cell_text(page, "B2"), "")
    r.eq("delete recalculates", cell_text(page, "D2"), "$1.00")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.eq("undo restores the cell", cell_text(page, "B2"), "77")

    select(page, "B2", "C2")
    page.keyboard.press("Delete")
    page.wait_for_timeout(50)
    r.eq("delete clears a range", [cell_text(page, "B2"), cell_text(page, "C2")], ["", ""])
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.eq("undo restores the range", [cell_text(page, "B2"), cell_text(page, "C2")], ["77", "50"])

    page.screenshot(path=str(OUT / "spreadsheet-editing.png"))


def scenario_formatting(page: Page, r: Results) -> None:
    cell(page, "B2").click()
    click_button(page, "Bold")
    r.eq("bold", text_style(page, "B2", "font-weight"), "600")
    click_button(page, "Bold")
    r.eq("bold toggles off", text_style(page, "B2", "font-weight"), "400")

    click_button(page, "Italic")
    r.eq("italic", text_style(page, "B2", "font-style"), "italic")
    click_button(page, "Underline")
    r.check("underline", "\u0332" in cell_text(page, "B2"), repr(cell_text(page, "B2")))

    click_button(page, "Fill #ffc000")
    r.eq("fill", style(page, "B2", "background-color"), "rgb(255, 192, 0)")
    click_button(page, "No fill")
    cell(page, "D6").click()
    r.eq("no fill", style(page, "B2", "background-color"), "rgb(255, 255, 255)")

    cell(page, "C2").click()
    click_button(page, "Align center")
    r.eq("align center", style(page, "C2", "align-items"), "center")
    click_button(page, "Align right")
    r.eq("align right", style(page, "C2", "align-items"), "flex-end")
    click_button(page, "Align left")
    r.eq("align left", style(page, "C2", "align-items"), "flex-start")

    click_button(page, "$")
    r.eq("currency format", cell_text(page, "C2"), "$49.50")
    click_button(page, "%")
    r.eq("percent format", cell_text(page, "C2"), "4,950.0%")
    click_button(page, ",")
    r.eq("whole number format", cell_text(page, "C2"), "50")
    decimals = page.locator('[role="button"][aria-label=".0"]')
    decimals.nth(0).click()
    page.wait_for_timeout(40)
    r.eq("increase decimals", cell_text(page, "C2"), "49.5")
    decimals.nth(1).click()
    page.wait_for_timeout(40)
    r.eq("decrease decimals", cell_text(page, "C2"), "50")
    r.contains("number format status", status(page), "Formatted C2")

    cell(page, "A2").click()
    click_button(page, "Header")
    r.eq("header fill", style(page, "A2", "background-color"), "rgb(16, 124, 65)")
    r.eq("header text", text_style(page, "A2", "color"), "rgb(255, 255, 255)")
    r.eq("header bold", text_style(page, "A2", "font-weight"), "600")
    r.eq("header align", style(page, "A2", "align-items"), "center")
    cell(page, "B2").click()
    before_total = style(page, "B2", "background-color")
    click_button(page, "Total")
    r.check(
        "total fill",
        style(page, "B2", "background-color") not in (before_total, "rgb(255, 255, 255)"),
        style(page, "B2", "background-color"),
    )
    r.eq("total bold", text_style(page, "B2", "font-weight"), "600")

    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.eq("format undo", text_style(page, "B2", "font-weight"), "400")

    cell(page, "B2").click()
    before_fill = style(page, "B2", "background-color")
    click_button(page, "Fill")
    r.check(
        "fill command",
        style(page, "B2", "background-color") != before_fill,
        style(page, "B2", "background-color"),
    )
    select(page, "B2", "C2")
    click_button(page, "Clear")
    r.eq("clear range", [cell_text(page, "B2"), cell_text(page, "C2")], ["", ""])
    r.eq("clear status", status(page), "Cleared B2:C2")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.check(
        "clear undo",
        cell_text(page, "B2") != "" and cell_text(page, "C2") != "",
        f"{cell_text(page, 'B2')!r} / {cell_text(page, 'C2')!r}",
    )

    page.screenshot(path=str(OUT / "spreadsheet-formatting.png"))


def scenario_aggregates(page: Page, r: Results) -> None:
    select(page, "B2", "B6")
    click_tab(page, "Formulas")
    click_button(page, "AVERAGE")
    r.eq("average value", cell_text(page, "B7"), "101.2")
    r.eq("average formula", formula_text(page), "=AVERAGE(B2:B6)")
    r.eq("average status", status(page), "AVERAGE inserted at B7")

    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    select(page, "B2", "B6")
    click_button(page, "MIN")
    r.eq("min value", cell_text(page, "B7"), "32")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    select(page, "B2", "B6")
    click_button(page, "MAX")
    r.eq("max value", cell_text(page, "B7"), "214")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    select(page, "B2", "B6")
    click_button(page, "COUNT")
    r.eq("count value", cell_text(page, "B7"), "5")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    select(page, "B2", "B6")
    click_button(page, "AutoSum")
    r.eq("autosum value", cell_text(page, "B7"), "506")
    r.eq("autosum formula", formula_text(page), "=SUM(B2:B6)")

    click_button(page, "Recalculate")
    r.eq("recalculate status", status(page), "Formulas are live and recalculated")

    cell(page, "D2").click()
    click_button(page, "Show formulas")
    r.eq("show formulas", cell_text(page, "D2"), "=B2*C2")
    r.eq("show formulas status", status(page), "Showing formulas")
    click_button(page, "Show formulas")
    r.eq("hide formulas", cell_text(page, "D2"), "$5,940.00")
    r.eq("hide formulas status", status(page), "Showing results")

    select(page, "B2", "B6")
    r.eq("selection stats", stats(page), "Average: 101.2   Count: 5   Sum: 506")


def scenario_sort_duplicates(page: Page, r: Results) -> None:
    select(page, "A1", "J6")
    click_button(page, "Sort A→Z")
    r.eq("sort ascending first row", cell_text(page, "A2"), "Services")
    r.eq("sort ascending payload", cell_text(page, "B2"), "32")
    r.eq("sort ascending revenue", cell_text(page, "D2"), "$4,800.00")
    r.eq("sort keeps header", cell_text(page, "A1"), "Item")
    r.eq("sort status", status(page), "Sorted A1:J6 A to Z")
    cell(page, "D2").click()
    r.eq("sort keeps formulas relative", formula_text(page), "=B2*C2")

    select(page, "A1", "J6")
    click_tab(page, "Data")
    click_button(page, "Sort Z→A")
    r.eq("sort descending first row", cell_text(page, "A2"), "Widget Pro")
    r.eq("sort descending revenue", cell_text(page, "D2"), "$5,940.00")
    r.eq("sort descending status", status(page), "Sorted A1:J6 Z to A")

    select(page, "A1", "J6")
    click_button(page, "Remove duplicates")
    r.eq("dedupe reports none", status(page), "No duplicate rows found")

    select(page, "A2", "J2")
    page.keyboard.press("Control+c")
    page.wait_for_timeout(80)
    cell(page, "A7").click()
    page.keyboard.press("Control+v")
    page.wait_for_timeout(80)
    r.eq("duplicate pasted", cell_text(page, "A7"), "Widget Pro")
    select(page, "A1", "J7")
    click_button(page, "Remove duplicates")
    r.eq("duplicate removed", status(page), "Removed 1 duplicate row(s)")
    r.eq("duplicate row empty", cell_text(page, "A7"), "")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(80)
    r.eq("dedupe undo", cell_text(page, "A7"), "Widget Pro")

    click_tab(page, "Home")
    select(page, "A1", "J6")
    click_button(page, "Sort A→Z")
    r.eq("home sort still works", cell_text(page, "A2"), "Services")


def scenario_clipboard(page: Page, r: Results) -> None:
    cell(page, "B2").click()
    page.keyboard.press("Control+c")
    page.wait_for_timeout(80)
    r.eq("copy status", status(page), "Copied B2")
    r.eq("clipboard value", page.evaluate("() => navigator.clipboard.readText()"), "120")

    cell(page, "B4").click()
    page.keyboard.press("Control+v")
    page.wait_for_timeout(80)
    r.eq("paste value", cell_text(page, "B4"), "120")
    r.eq("paste recalculates", cell_text(page, "D4"), "$2,970.00")
    r.eq("paste status", status(page), "Pasted 1 row(s)")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(60)
    r.eq("paste undo", cell_text(page, "B4"), "214")

    select(page, "B2", "B3")
    page.keyboard.press("Control+c")
    page.wait_for_timeout(80)
    r.eq("multi-cell clipboard", page.evaluate("() => navigator.clipboard.readText()"), "120\n86")
    cell(page, "B9").click()
    page.keyboard.press("Control+v")
    page.wait_for_timeout(80)
    r.eq("multi-cell paste", [cell_text(page, "B9"), cell_text(page, "B10")], ["120", "86"])
    page.keyboard.press("Control+z")
    page.wait_for_timeout(60)
    r.eq("multi-cell undo", [cell_text(page, "B9"), cell_text(page, "B10")], ["", ""])

    cell(page, "D2").click()
    page.keyboard.press("Control+c")
    page.wait_for_timeout(80)
    r.eq("formula copies as text", page.evaluate("() => navigator.clipboard.readText()"), "=B2*C2")

    cell(page, "B2").click()
    page.keyboard.press("Control+x")
    page.wait_for_timeout(80)
    r.eq("cut clears the source", cell_text(page, "B2"), "")
    r.eq("cut status", status(page), "Cut B2")
    cell(page, "B9").click()
    page.keyboard.press("Control+v")
    page.wait_for_timeout(80)
    r.eq("cut pastes the value", cell_text(page, "B9"), "120")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(60)
    page.keyboard.press("Control+z")
    page.wait_for_timeout(60)
    r.eq("cut undo", [cell_text(page, "B2"), cell_text(page, "B9")], ["120", ""])

    click_tab(page, "File")
    click_button(page, "Copy summary")
    summary = page.evaluate("() => navigator.clipboard.readText()")
    r.contains("summary title", summary, "Tardis Sheet — Q4 Budget")
    r.contains("summary size", summary, "100,000 rows × 10 columns")
    r.contains("summary selection", summary, "Selection: A1")
    r.eq("summary status", status(page), "Summary copied")


def scenario_undo(page: Page, r: Results) -> None:
    click_button(page, "Undo")
    r.eq("empty undo", status(page), "Nothing to undo")
    click_button(page, "Redo")
    r.eq("empty redo", status(page), "Nothing to redo")

    edit_cell(page, "B2", "5")
    r.eq("edited value", cell_text(page, "B2"), "5")
    page.keyboard.press("Control+z")
    page.wait_for_timeout(50)
    r.eq("keyboard undo", cell_text(page, "B2"), "120")
    r.eq("keyboard undo status", status(page), "Undo")
    page.keyboard.press("Control+y")
    page.wait_for_timeout(50)
    r.eq("keyboard redo", cell_text(page, "B2"), "5")
    r.eq("keyboard redo status", status(page), "Redo")

    click_button(page, "Undo")
    r.eq("button undo", cell_text(page, "B2"), "120")
    click_button(page, "Redo")
    r.eq("button redo", cell_text(page, "B2"), "5")

    for _ in range(3):
        click_button(page, "Bold")
    for _ in range(3):
        click_button(page, "Undo")
    r.eq("multi-step undo", cell_text(page, "B2"), "5")
    r.eq("multi-step undo restores weight", style(page, "B2", "font-weight"), "400")


def scenario_sheets(page: Page, r: Results) -> None:
    page.get_by_role("button", name="Add sheet", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("add sheet status", status(page), "Added Sheet3")
    r.eq("added tab", page.locator('[role="tab"][aria-label="Sheet Sheet3"]').count(), 1)
    r.eq("sheet count after add", page.locator("#sheet-count").inner_text(), "3 sheets")
    r.eq("new sheet is active", page.locator('[role="tab"][aria-label="Sheet Sheet3"]').get_attribute("aria-selected"), "true")
    r.eq("new sheet is blank", cell_text(page, "A1"), "")

    edit_cell(page, "A1", "Hello")
    page.get_by_role("button", name="Add sheet", exact=True).click()
    page.wait_for_timeout(60)
    r.eq("second added tab", page.locator('[role="tab"][aria-label="Sheet Sheet4"]').count(), 1)

    click_sheet(page, "Q4 Budget")
    r.eq("switch sheet data", cell_text(page, "B2"), "120")
    r.eq("switch sheet status", status(page), "Switched to Q4 Budget")
    click_button(page, "Next sheet")
    r.eq("next sheet", status(page), "Switched to Assumptions")
    r.eq("assumptions percent", cell_text(page, "B2"), "12%")
    click_button(page, "Previous sheet")
    r.eq("previous sheet", status(page), "Switched to Q4 Budget")

    click_sheet(page, "Sheet4")
    click_button(page, "Delete sheet")
    r.eq("delete sheet status", status(page), "Sheet deleted")
    r.eq("deleted tab", page.locator('[role="tab"][aria-label="Sheet Sheet4"]').count(), 0)
    click_button(page, "Delete sheet")
    click_button(page, "Delete sheet")
    r.eq("one sheet remains", page.locator("#sheet-count").inner_text(), "1 sheet")
    r.eq("delete disabled at one sheet", page.get_by_role("button", name="Delete sheet", exact=True).get_attribute("aria-disabled"), "true")

    click_tab(page, "File")
    click_button(page, "New")
    r.eq("new workbook tab", page.locator('[role="tab"][aria-label="Sheet Sheet1"]').count(), 1)
    r.eq("new workbook status", status(page), "New workbook — Undo restores the previous one")
    click_button(page, "Undo")
    r.eq("new workbook undo", page.locator('[role="tab"][aria-label="Sheet Q4 Budget"]').count(), 1)


def scenario_persistence(page: Page, r: Results) -> None:
    click_tab(page, "File")
    click_button(page, "Save")
    r.eq("save status", status(page), "Workbook saved to this device")

    edit_cell(page, "B2", "999")
    click_tab(page, "File")
    click_button(page, "Save")
    r.eq("save edited status", status(page), "Workbook saved to this device")
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[role="gridcell"][aria-label="B2"]')
    page.wait_for_timeout(80)
    r.eq("reload keeps saved data", cell_text(page, "B2"), "999")

    click_tab(page, "File")
    click_button(page, "New")
    r.eq("new clears the workbook", page.locator("#sheet-count").inner_text(), "1 sheet")
    r.eq("new workbook blank", cell_text(page, "A1"), "")
    click_tab(page, "File")
    click_button(page, "Open")
    r.eq("open restores the workbook", page.locator("#sheet-count").inner_text(), "2 sheets")
    r.eq("open restores saved data", cell_text(page, "B2"), "999")
    r.eq("open status", status(page), "Workbook opened")


def scenario_persistence_empty(browser, base: str, r: Results) -> None:
    context, page = open_fresh(browser, base)
    try:
        click_tab(page, "File")
        click_button(page, "Open")
        r.eq("open without a save", status(page), "No saved workbook found")
    finally:
        context.close()


def scenario_csv(page: Page, r: Results) -> None:
    click_tab(page, "File")
    with page.expect_download() as download_info:
        click_button(page, "Export CSV")
    download = download_info.value
    r.eq("csv filename", download.suggested_filename, "q4-budget.csv")
    temp = Path(tempfile.mkdtemp()) / download.suggested_filename
    download.save_as(temp)
    lines = temp.read_text().splitlines()
    r.eq("csv row count", len(lines), 13)
    r.eq(
        "csv header",
        lines[0],
        '"Item","Units","Unit Price","Revenue","Cost","Margin","Margin %","Status","Owner","Region"',
    )
    r.contains("csv formatted values", lines[1], '"$5,940.00"')
    r.contains("csv formula results", lines[1], '"38.0%"')
    r.eq("csv export status", status(page), "Exported CSV")
    shutil.rmtree(temp.parent, ignore_errors=True)

    click_button(page, "Print")
    r.eq("print stub called", page.evaluate("() => window.__printed"), True)
    r.eq("print status", status(page), "Print dialog opened")


def scenario_view(page: Page, r: Results) -> None:
    click_tab(page, "View")
    click_button(page, "Formula bar")
    r.eq("formula bar hidden", page.locator("#formula-bar").count(), 0)
    r.eq("formula bar hidden status", status(page), "Formula bar hidden")
    r.check("grid grows without formula bar", layout(page)["grid"][3] > 600)
    click_button(page, "Formula bar")
    r.eq("formula bar shown", page.locator("#formula-bar").count(), 1)
    r.eq("formula bar shown status", status(page), "Formula bar shown")

    cell(page, "B2").click()
    before = style(page, "D4", "border-top-color")
    click_button(page, "Gridlines")
    r.eq("gridlines hidden status", status(page), "Gridlines hidden")
    after = style(page, "D4", "border-top-color")
    r.check("gridlines disappear", before != after, f"{before} vs {after}")
    click_button(page, "Gridlines")
    r.eq("gridlines shown status", status(page), "Gridlines shown")

    click_button(page, "Headings")
    r.eq("headings hidden status", status(page), "Headings hidden")
    r.eq("column headings gone", page.get_by_role("button", name="Select column A", exact=True).count(), 0)
    r.eq("row headings gone", page.get_by_role("button", name="Select row 1", exact=True).count(), 0)
    click_button(page, "Headings")
    r.eq("headings shown status", status(page), "Headings shown")
    r.eq("column headings return", page.get_by_role("button", name="Select column A", exact=True).count(), 1)

    click_button(page, "100%")
    r.eq("zoom status", status(page), "Zoom is fixed at 100% in this build")


def scenario_ribbons(page: Page, r: Results) -> None:
    expected = {
        "File": ["New", "Open", "Save", "Export CSV", "Copy summary", "Print"],
        "Home": ["Paste", "Cut", "Copy", "Bold", "Italic", "Underline", "AutoSum", "Undo", "Redo"],
        "Insert": ["Table", "New sheet"],
        "Formulas": ["AutoSum", "AVERAGE", "MIN", "MAX", "COUNT", "Show formulas", "Recalculate"],
        "Data": ["Sort A→Z", "Sort Z→A", "Remove duplicates"],
        "View": ["Gridlines", "Formula bar", "Headings", "100%"],
    }
    for tab, buttons in expected.items():
        click_tab(page, tab)
        for label in buttons:
            locator = page.get_by_role("button", name=label, exact=True)
            r.check(f"{tab} has {label}", locator.count() == 1 and locator.first.is_visible())

    click_tab(page, "Home")
    home_active = page.get_by_role("tab", name="Home", exact=True).evaluate(
        """(element) => {
          const style = getComputedStyle(element);
          const label = getComputedStyle(element.querySelector('span'));
          return [style.backgroundColor, style.borderColor, label.color, label.fontWeight];
        }"""
    )
    file_inactive = page.get_by_role("tab", name="File", exact=True).evaluate(
        "(element) => getComputedStyle(element).backgroundColor"
    )
    click_tab(page, "File")
    file_active = page.get_by_role("tab", name="File", exact=True).evaluate(
        """(element) => {
          const style = getComputedStyle(element);
          const label = getComputedStyle(element.querySelector('span'));
          return [style.backgroundColor, style.borderColor, label.color, label.fontWeight];
        }"""
    )
    r.eq("selected tab style is shared", file_active, home_active)
    r.eq("inactive file tab is quiet", file_inactive, "rgba(0, 0, 0, 0)")
    r.check("selected tabs have a tint", home_active[0] != "rgba(0, 0, 0, 0)", str(home_active))

    click_tab(page, "Insert")
    for label in ["Chart", "Picture", "Comment"]:
        locator = page.get_by_role("button", name=label, exact=True)
        r.eq(f"{label} is disabled", locator.get_attribute("aria-disabled"), "true")
        locator.evaluate("(element) => element.click()")
        page.wait_for_timeout(30)
    r.eq("disabled insert did not change status", status(page), "Ready")

    click_tab(page, "Data")
    for label in ["Filter", "Text to columns"]:
        locator = page.get_by_role("button", name=label, exact=True)
        r.eq(f"{label} is disabled", locator.get_attribute("aria-disabled"), "true")

    click_tab(page, "Home")
    cell(page, "B2").click()
    click_tab(page, "Insert")
    click_button(page, "Table")
    r.eq("insert table styles the cell", style(page, "B2", "background-color"), "rgb(16, 124, 65)")
    click_button(page, "New sheet")
    r.eq("insert new sheet", page.locator("#sheet-count").inner_text(), "3 sheets")


def scenario_resize(browser, base: str, r: Results) -> None:
    context, page = open_fresh(browser, base)
    try:
        for width, height, ribbon in [
            (1440, 900, 82),
            (1280, 800, 82),
            (800, 600, 164),
            (1000, 700, 164),
            (1440, 900, 82),
        ]:
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(150)
            info = layout(page)
            r.eq(f"{width}x{height} fills width", info["app"], [0, 0, width, height])
            r.eq(f"{width}x{height} scroll height", info["scrollHeight"], height)
            status_box = info["status"]
            assert isinstance(status_box, list)
            r.eq(f"{width}x{height} status bottom", round(status_box[1] + status_box[3]), height)
            grid_box = info["grid"]
            assert isinstance(grid_box, list)
            r.check(f"{width}x{height} grid height", grid_box[3] >= 140, str(grid_box[3]))
            formula_box = info["formula"]
            assert isinstance(formula_box, list)
            r.eq(f"{width}x{height} formula bar width", round(formula_box[2]), width - 250)
            r.check(
                f"{width}x{height} formula bar fits",
                formula_box[0] + formula_box[2] <= width,
                str(formula_box),
            )
            edge = page.evaluate(
                """() => {
                  const grid = document.querySelector('#sheet-grid').getBoundingClientRect();
                  const last = document
                    .querySelector('[role="gridcell"][aria-label="J2"]')
                    .getBoundingClientRect();
                  return Math.round(grid.right - 1 - last.right);
                }"""
            )
            r.check(f"{width}x{height} columns fill the grid", 0 <= edge <= 2, f"right gap {edge}px")
            redo = page.get_by_role("button", name="Redo", exact=True).bounding_box()
            assert redo
            r.check(
                f"{width}x{height} ribbon row",
                (redo["y"] >= 145) == (ribbon == 164),
                f"redo y={redo['y']}",
            )
            r.check(
                f"{width}x{height} redo visible",
                redo["x"] >= 0
                and redo["x"] + redo["width"] <= width
                and redo["y"] + redo["height"] <= height,
                str(redo),
            )
            cell(page, "B2").click()
            r.eq(f"{width}x{height} cells clickable", name_box(page), "B2")

        page.set_viewport_size({"width": 800, "height": 600})
        page.wait_for_timeout(150)
        page.screenshot(path=str(OUT / "spreadsheet-narrow.png"))
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(150)
        page.screenshot(path=str(OUT / "spreadsheet-final.png"))
    finally:
        context.close()


def write_report(results: Results, started: float) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    groups = []
    for group in results.groups:
        rows = [row for row in results.rows if row["group"] == group]
        failed = [row for row in rows if not row["ok"]]
        groups.append((group, len(rows), len(failed)))

    lines = [
        "# Spreadsheet end-to-end",
        "",
        "Generated by `npm run e2e:sheet` in headless Chromium.",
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
        "![Initial](spreadsheet-initial.png)",
        "",
        "![Editing](spreadsheet-editing.png)",
        "",
        "![Formatting](spreadsheet-formatting.png)",
        "",
        "![Narrow](spreadsheet-narrow.png)",
        "",
        "![Final](spreadsheet-final.png)",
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
    for stale in OUT.glob("spreadsheet-failure-*.png"):
        stale.unlink()
    build()
    server, base = serve(WEB_DIR)
    results = Results()
    scenarios = [
        ("layout", scenario_layout),
        ("navigation", scenario_navigation),
        ("editing", scenario_editing),
        ("formatting", scenario_formatting),
        ("aggregates", scenario_aggregates),
        ("sort and duplicates", scenario_sort_duplicates),
        ("clipboard", scenario_clipboard),
        ("undo and redo", scenario_undo),
        ("sheets", scenario_sheets),
        ("persistence", scenario_persistence),
        ("csv and print", scenario_csv),
        ("view toggles", scenario_view),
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
                        page.screenshot(path=str(OUT / f"spreadsheet-failure-{group.replace(' ', '-')}.png"))
                    finally:
                        context.close()
                results.start("persistence without save")
                scenario_persistence_empty(browser, base, results)
                results.start("resize")
                scenario_resize(browser, base, results)
            finally:
                browser.close()
    finally:
        server.shutdown()
        write_report(results, started)

    return 0 if not results.failures() else 1


if __name__ == "__main__":
    sys.exit(main())
