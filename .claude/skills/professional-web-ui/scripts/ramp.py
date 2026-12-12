#!/usr/bin/env python3
"""Generate a 50–900 color ramp from one brand hex (OKLCH lightness steps),
print CSS variables, and check the contrast pairs the skill relies on.

Usage:
  python ramp.py "#RRGGBB" --name brand
  python ramp.py "#RRGGBB" --name success
"""
import argparse
import math

STEPS = {50: .975, 100: .945, 200: .89, 300: .80, 400: .70, 500: .60, 600: .50, 700: .42, 800: .34, 900: .26}


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin_to_srgb(c):
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def hex_to_oklch(h):
    h = h.lstrip("#")
    r, g, b = (srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(A, B), math.atan2(B, A)


def oklch_to_rgb(L, C, H):
    A, B = C * math.cos(H), C * math.sin(H)
    l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
    m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
    s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return r, g, b


def in_gamut(rgb):
    return all(-1e-4 <= c <= 1 + 1e-4 for c in rgb)


def to_hex(L, C, H):
    while C > 0 and not in_gamut(oklch_to_rgb(L, C, H)):
        C -= 0.002  # reduce chroma until it fits sRGB
    return "#" + "".join(f"{round(lin_to_srgb(c) * 255):02X}" for c in oklch_to_rgb(L, max(C, 0), H))


def luminance(h):
    h = h.lstrip("#")
    r, g, b = (srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    x, y = sorted((luminance(a), luminance(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("hex")
    ap.add_argument("--name", default="accent")
    a = ap.parse_args()
    L0, C0, H = hex_to_oklch(a.hex)
    ramp = {}
    for step, L in STEPS.items():
        # light steps get less chroma so tints stay calm
        C = C0 * (0.25 if step <= 100 else 0.55 if step == 200 else 1.0)
        ramp[step] = to_hex(L, C, H)
    print(f"/* {a.name} ramp from {a.hex.upper()} */")
    for step, hx in ramp.items():
        print(f"  --{a.name}-{step}: {hx};")
    checks = [
        ("white text on 600 (filled button)", "#FFFFFF", ramp[600], 4.5),
        ("600 text on white (link)", ramp[600], "#FFFFFF", 4.5),
        ("700 text on 50 (tint badge)", ramp[700], ramp[50], 4.5),
        ("500 on white (icon / border)", ramp[500], "#FFFFFF", 3.0),
    ]
    print("\n/* contrast */")
    ok = True
    for label, fg, bg, need in checks:
        r = contrast(fg, bg)
        ok &= r >= need
        print(f"/* {label}: {r:.2f}:1 {'OK' if r >= need else 'FAIL — use a darker step'} */")
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
