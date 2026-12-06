#!/usr/bin/env python3
"""Capture an X11 window by title to a PNG."""
import argparse
import json
import sys
import time

from PIL import Image
from Xlib import X, display


def find_window(window, title, dpy):
    try:
        name = window.get_wm_name()
    except Exception:
        name = None
    if name != title:
        try:
            prop = window.get_full_property(dpy.intern_atom('_NET_WM_NAME'), 0)
            name = prop.value.decode() if prop else name
        except Exception:
            pass
    if name == title:
        return window
    for child in window.query_tree().children:
        found = find_window(child, title, dpy)
        if found:
            return found
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--title', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--delay', type=float, default=0.0)
    args = parser.parse_args()

    dpy = display.Display()
    root = dpy.screen().root
    deadline = time.time() + 15
    window = None
    while time.time() < deadline:
        window = find_window(root, args.title, dpy)
        if window:
            break
        time.sleep(0.02)
    if not window:
        print(json.dumps({'error': f'window not found: {args.title}'}))
        return 2
    if args.delay:
        time.sleep(args.delay)
    geometry = window.get_geometry()
    raw = window.get_image(0, 0, geometry.width, geometry.height, X.ZPixmap, 0xFFFFFFFF)
    Image.frombytes('RGB', (geometry.width, geometry.height), raw.data, 'raw', 'BGRX').save(args.out)
    print(json.dumps({'window': window.id, 'width': geometry.width, 'height': geometry.height}))
    return 0


if __name__ == '__main__':
    sys.exit(main())
