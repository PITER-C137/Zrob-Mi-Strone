#!/usr/bin/env python3
"""Renderuje slajdy posta do JPG 1080x1350.

Użycie:  python3 ig/render.py ig/posts/2026-12-15-nazwa-posta
Renderuje każdy plik slide-N.html w folderze do slide-N.jpg (JPEG, bo Instagram API przyjmuje tylko JPEG).
"""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

CHROME_CANDIDATES = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]


async def render(folder: pathlib.Path):
    slides = sorted(folder.glob("slide-*.html"), key=lambda p: int(p.stem.split("-")[1]))
    if not slides:
        sys.exit(f"Brak plików slide-*.html w {folder}")
    exe = next((c for c in CHROME_CANDIDATES if pathlib.Path(c).exists()), None)
    async with async_playwright() as p:
        browser = await p.chromium.launch(**({"executable_path": exe} if exe else {}))
        page = await browser.new_page(viewport={"width": 1080, "height": 1350})
        for s in slides:
            await page.goto(s.resolve().as_uri())
            await page.evaluate("document.fonts.ready")
            await page.wait_for_timeout(250)
            out = s.with_suffix(".jpg")
            await page.screenshot(path=str(out), type="jpeg", quality=92)
            print(out)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(render(pathlib.Path(sys.argv[1])))
