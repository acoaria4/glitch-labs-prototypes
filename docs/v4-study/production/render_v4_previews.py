"""Render transparent hero artwork with V4's live camera, models and lights.

Run from the repository root with the local preview server on port 8089.
Requires Pillow, Playwright for Python and an installed Chrome browser.
"""

from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[3]
PREVIEW = ROOT / "v4/assets/preview"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
APP_IDS = ("expenses", "aura", "lumen")
ART_SIZE = 640
CAPTURE_DPR = 3


def render():
    # The site displays the original raster artwork. Enable the archived
    # model setup and transparent background only in this capture browser.
    hero_source = (ROOT / "v4/hero.js").read_text(encoding="utf-8")
    if hero_source.count("showModels: false,") != 1:
        raise RuntimeError("Could not locate the app artwork mode.")
    hero_source = hero_source.replace("showModels: false,", "showModels: true,")
    scene_source = (ROOT / "v4/scene.js").read_text(encoding="utf-8")
    first_frame = "    surface.update(0, selected, preview, reduced);"
    if scene_source.count(first_frame) != 1:
        raise RuntimeError("Could not locate the scene's initial render.")
    scene_source = scene_source.replace(
        first_frame, first_frame + "\n    surface.mesh.visible = surface.clouds.visible = false;"
    ).replace(
        "      width < 640 ? 1.35 : 1.6,\n      Math.sqrt(2200000 / (width * height)),\n",
        "",
    ).replace(
        # Match the desktop grain filter while supersampling geometry edges.
        "fwidth(stroke));",
        f"fwidth(stroke) * {CAPTURE_DPR:.1f});",
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--no-proxy-server", "--enable-webgl", "--use-gl=angle",
                  "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        try:
            page = browser.new_page(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=CAPTURE_DPR,
                reduced_motion="reduce",
            )
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda message: errors.append(message.text)
                    if message.type == "error" else None)
            page.route("**/v4/scene.js", lambda route: route.fulfill(
                status=200, content_type="text/javascript", body=scene_source,
            ))
            page.route("**/v4/hero.js", lambda route: route.fulfill(
                status=200, content_type="text/javascript", body=hero_source,
            ))
            page.goto("http://127.0.0.1:8089/v4/", wait_until="domcontentloaded")
            page.add_style_tag(content="""
              html, body, .world { background: transparent !important; }
              .atmosphere { display: none !important; }
              .site-header, .hero { visibility: hidden !important; }
            """)
            page.evaluate("document.fonts.ready")
            page.wait_for_function(
                "document.querySelector('.world').dataset.scene === 'live'", timeout=25000
            )
            images = {}
            for app_id in APP_IDS:
                art = page.locator(f'.app[data-app="{app_id}"] .app-art')
                bounds = art.evaluate("""element => {
                  const { x, y, width, height } = element.getBoundingClientRect();
                  return { x, y, width, height };
                }""")
                pixels = page.screenshot(clip=bounds, omit_background=True)
                with Image.open(BytesIO(pixels)) as image:
                    image = image.convert("RGBA").resize(
                        (ART_SIZE, ART_SIZE), Image.Resampling.LANCZOS
                    )
                    alpha = image.getchannel("A")
                    extent = alpha.point(lambda value: 255 if value >= 192 else 0).getbbox()
                    if not extent or alpha.getpixel((0, 0)) or alpha.getpixel((639, 639)):
                        raise RuntimeError(f"Transparent capture failed for {app_id}.")
                    if min(extent[2] - extent[0], extent[3] - extent[1]) < ART_SIZE * 0.8:
                        raise RuntimeError(f"The {app_id} model is undersized in its capture.")
                    images[app_id] = (image, extent)
            if errors:
                raise RuntimeError("\n".join(errors))
        finally:
            browser.close()

    for app_id, (image, extent) in images.items():
        path = PREVIEW / f"{app_id}-model-v2.webp"
        image.save(path, "WEBP", quality=95, method=6)
        print(f"{path.relative_to(ROOT)} | {path.stat().st_size:,} bytes | bounds {extent}")


if __name__ == "__main__":
    render()
