#!/usr/bin/env python3
"""Click README, enter EDIT, type hello and SAVE in the editor example.

Assumes the shared editor UI at its fixed 1280x800 layout. Requires X11
(XTEST) and a running editor window titled ``Tardis``.
"""
import argparse
import sys
import time

from Xlib import X, XK, display
from Xlib.ext import xtest


def find_window(window, title, dpy):
    try:
        if window.get_wm_name() == title:
            return window
    except Exception:
        pass
    try:
        prop = window.get_full_property(dpy.intern_atom("_NET_WM_NAME"), 0)
        if prop and prop.value.decode() == title:
            return window
    except Exception:
        pass
    for child in window.query_tree().children:
        found = find_window(child, title, dpy)
        if found:
            return found
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--title", default="Tardis")
    parser.add_argument("--text", default="hello")
    args = parser.parse_args()

    dpy = display.Display()
    root = dpy.screen().root
    window = None
    deadline = time.time() + 15
    while time.time() < deadline:
        window = find_window(root, args.title, dpy)
        if window:
            break
        time.sleep(0.05)
    if not window:
        print(f"window not found: {args.title}", file=sys.stderr)
        return 2

    window.raise_window()
    window.set_input_focus(X.RevertToParent, X.CurrentTime)
    dpy.sync()
    time.sleep(2)
    geometry = window.get_geometry()
    if geometry.width != 1280 or geometry.height != 800:
        print(
            f"editor window is {geometry.width}x{geometry.height}; "
            "expected 1280x800 at scale factor 1",
            file=sys.stderr,
        )
        return 3
    ox, oy = geometry.x, geometry.y

    def click(x, y):
        xtest.fake_input(dpy, X.MotionNotify, x=ox + x, y=oy + y)
        dpy.sync()
        time.sleep(0.08)
        xtest.fake_input(dpy, X.ButtonPress, 1)
        dpy.sync()
        time.sleep(0.04)
        xtest.fake_input(dpy, X.ButtonRelease, 1)
        dpy.sync()
        time.sleep(0.45)

    def type_text(text):
        for char in text:
            keycode = dpy.keysym_to_keycode(XK.string_to_keysym(char))
            if not keycode:
                raise RuntimeError(f"no keycode for {char!r}")
            xtest.fake_input(dpy, X.KeyPress, keycode)
            xtest.fake_input(dpy, X.KeyRelease, keycode)
            dpy.sync()
            time.sleep(0.06)

    click(95, 338)    # README.md in the explorer
    click(1230, 88)   # EDIT
    click(300, 100)   # textarea
    type_text(args.text)
    time.sleep(0.4)
    click(1178, 18)   # SAVE
    time.sleep(0.8)
    print("editor smoke input sent")
    return 0


if __name__ == "__main__":
    sys.exit(main())
