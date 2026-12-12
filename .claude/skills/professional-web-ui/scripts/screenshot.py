#!/usr/bin/env python3
"""Screenshot a page at standard widths and report console errors.

Usage:
  python screenshot.py index.html                 # local file
  python screenshot.py http://localhost:3000/page --out shots --full
Requires: pip install playwright && python -m playwright install chromium
"""
import argparse
import asyncio
import pathlib

from playwright.async_api import async_playwright

VIEWPORTS = [("desktop-1440", 1440, 900), ("laptop-1024", 1024, 768), ("mobile-390", 390, 844)]


async def run(target, out, full):
    url = target if "://" in target else pathlib.Path(target).resolve().as_uri()
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, w, h in VIEWPORTS:
            page = await browser.new_page(viewport={"width": w, "height": h})
            page.on("pageerror", lambda e, n=name: errors.append(f"[{n}] {e}"))
            page.on("console", lambda m, n=name: errors.append(f"[{n}] {m.text}") if m.type == "error" else None)
            await page.goto(url, wait_until="networkidle")
            await page.wait_for_timeout(500)
            overflow = await page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            path = out / f"{name}.png"
            await page.screenshot(path=str(path), full_page=full)
            print(f"{path}{'  WARNING: horizontal overflow' if overflow else ''}")
            await page.close()
        await browser.close()
    print("console errors:" if errors else "no console errors")
    for e in errors:
        print("  " + e)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("target")
    ap.add_argument("--out", default="screenshots")
    ap.add_argument("--full", action="store_true", help="full-page screenshots")
    a = ap.parse_args()
    asyncio.run(run(a.target, a.out, a.full))
