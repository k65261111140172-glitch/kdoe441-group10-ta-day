#!/usr/bin/env python3
"""WCAG 2.x contrast checker.

Usage:
  python contrast.py "#FFFFFF" "#17B26A"            # one pair (text, background)
  python contrast.py pairs.txt                       # file: one "text bg [label]" per line
Exit code 1 if any pair fails AA for normal text (4.5:1).
"""
import sys


def _lin(c):
    c /= 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color):
    h = hex_color.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def verdict(r):
    if r >= 7:
        return "AAA"
    if r >= 4.5:
        return "AA"
    if r >= 3:
        return "AA large text / UI only"
    return "FAIL"


def main(argv):
    pairs = []
    if len(argv) == 2 and not argv[1].startswith("#"):
        with open(argv[1], encoding="utf-8") as f:
            for line in f:
                parts = line.split()
                if len(parts) >= 2 and not line.lstrip().startswith("//"):
                    pairs.append((parts[0], parts[1], " ".join(parts[2:])))
    elif len(argv) >= 3:
        pairs.append((argv[1], argv[2], " ".join(argv[3:])))
    else:
        print(__doc__)
        return 2
    failed = False
    for fg, bg, label in pairs:
        r = ratio(fg, bg)
        v = verdict(r)
        failed |= r < 4.5
        print(f"{fg} on {bg}: {r:.2f}:1  {v}  {label}".rstrip())
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
