#!/usr/bin/env python3
"""Measure keystroke-to-paint latency on an X11 window.

The app must display a status line that changes after every keystroke. This
script focuses the textarea, injects keys through XTEST, and polls a small
region containing the status line until its pixels change.
"""
import argparse
import json
import statistics
import sys
import time

from Xlib import X, XK, display
from Xlib.ext import xtest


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


def pixels(root, x, y, width, height):
    image = root.get_image(x, y, width, height, X.ZPixmap, 0xFFFFFFFF)
    return bytes(image.data)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--title', required=True)
    parser.add_argument('--click-x', type=int, default=100)
    parser.add_argument('--click-y', type=int, default=100)
    parser.add_argument('--sample-x', type=int, default=20)
    parser.add_argument('--sample-y', type=int, default=198)
    parser.add_argument('--sample-w', type=int, default=220)
    parser.add_argument('--sample-h', type=int, default=30)
    parser.add_argument('--keys', type=int, default=30)
    parser.add_argument('--clicks', type=int, default=0)
    parser.add_argument('--min-diff', type=int, default=4)
    args = parser.parse_args()

    dpy = display.Display()
    root = dpy.screen().root
    window = None
    deadline = time.time() + 15
    while time.time() < deadline:
        window = find_window(root, args.title, dpy)
        if window:
            break
        time.sleep(0.1)
    if not window:
        print(json.dumps({'error': f'window not found: {args.title}'}))
        return 2

    window.raise_window()
    window.set_input_focus(X.RevertToParent, X.CurrentTime)
    dpy.sync()
    geometry = window.get_geometry()
    ox, oy = geometry.x, geometry.y

    def click():
        xtest.fake_input(dpy, X.MotionNotify, x=ox + args.click_x, y=oy + args.click_y)
        dpy.sync()
        time.sleep(0.1)
        xtest.fake_input(dpy, X.ButtonPress, 1)
        dpy.sync()
        time.sleep(0.05)
        xtest.fake_input(dpy, X.ButtonRelease, 1)
        dpy.sync()

    click()
    window.set_input_focus(X.RevertToParent, X.CurrentTime)
    dpy.sync()
    time.sleep(0.4)

    sx, sy = ox + args.sample_x, oy + args.sample_y

    def key(char):
        keycode = dpy.keysym_to_keycode(XK.string_to_keysym(char))
        if not keycode:
            raise RuntimeError(f'no keycode for {char}')
        xtest.fake_input(dpy, X.KeyPress, keycode)
        xtest.fake_input(dpy, X.KeyRelease, keycode)
        dpy.sync()

    def fast_click():
        xtest.fake_input(dpy, X.MotionNotify, x=ox + args.click_x, y=oy + args.click_y)
        xtest.fake_input(dpy, X.ButtonPress, 1)
        xtest.fake_input(dpy, X.ButtonRelease, 1)
        dpy.sync()

    def wait_for_change(baseline, started):
        stop = started + 0.5
        while time.perf_counter() < stop:
            current = pixels(root, sx, sy, args.sample_w, args.sample_h)
            if current != baseline:
                diff = sum(1 for a, b in zip(current, baseline) if a != b)
                if diff > args.min_diff:
                    return (time.perf_counter() - started) * 1000
        return None

    if args.clicks > 0:
        latencies = []
        missed = 0
        for _ in range(args.clicks):
            baseline = pixels(root, sx, sy, args.sample_w, args.sample_h)
            started = time.perf_counter()
            fast_click()
            found = wait_for_change(baseline, started)
            if found is None:
                missed += 1
            else:
                latencies.append(found)
            time.sleep(0.12)
        latencies.sort()
        summary = {
            'title': args.title,
            'mode': 'click',
            'clicks': args.clicks,
            'samples': len(latencies),
            'missed': missed,
            'median_ms': round(statistics.median(latencies), 2) if latencies else None,
            'p95_ms': round(latencies[min(len(latencies) - 1, int(len(latencies) * 0.95))], 2) if latencies else None,
            'min_ms': round(min(latencies), 2) if latencies else None,
            'max_ms': round(max(latencies), 2) if latencies else None,
            'latencies_ms': [round(value, 2) for value in latencies],
        }
        print(json.dumps(summary))
        return 0

    for index in range(3):
        key(chr(ord('a') + index))
        time.sleep(0.12)
    time.sleep(0.3)

    latencies = []
    missed = 0
    for index in range(args.keys):
        baseline = pixels(root, sx, sy, args.sample_w, args.sample_h)
        char = chr(ord('a') + (index % 26))
        started = time.perf_counter()
        key(char)
        found = wait_for_change(baseline, started)
        if found is None:
            missed += 1
        else:
            latencies.append(found)
        time.sleep(0.12)

    latencies.sort()
    summary = {
        'title': args.title,
        'keys': args.keys,
        'samples': len(latencies),
        'missed': missed,
        'median_ms': round(statistics.median(latencies), 2) if latencies else None,
        'p95_ms': round(latencies[min(len(latencies) - 1, int(len(latencies) * 0.95))], 2) if latencies else None,
        'min_ms': round(min(latencies), 2) if latencies else None,
        'max_ms': round(max(latencies), 2) if latencies else None,
        'latencies_ms': [round(value, 2) for value in latencies],
    }
    print(json.dumps(summary))
    return 0


if __name__ == '__main__':
    sys.exit(main())
