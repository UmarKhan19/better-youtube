"""Generate extension icons (16/32/48/128) from the popup play mark.

Run from the repo root: python3 tools/generate-icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

RED = (255, 0, 51, 255)  # matches --ext-primary-color in popup/style.css
WHITE = (255, 255, 255, 255)
BASE = 512  # draw big, then downscale for smooth edges
OUT = Path(__file__).resolve().parent.parent / "icons"


def draw_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    radius = 0.22 * BASE
    draw.rounded_rectangle([0, 0, BASE - 1, BASE - 1], radius=radius, fill=RED)
    # Centered right-pointing triangle, matching the popup header SVG.
    cx, cy = BASE * 0.54, BASE * 0.5
    half_w, half_h = BASE * 0.19, BASE * 0.27
    draw.polygon(
        [(cx - half_w, cy - half_h), (cx - half_w, cy + half_h), (cx + half_w, cy)],
        fill=WHITE,
    )
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 128):
        path = OUT / f"icon-{size}.png"
        draw_icon(size).save(path)
        print(path)


if __name__ == "__main__":
    main()
