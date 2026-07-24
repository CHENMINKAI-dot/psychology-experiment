"""Build a transparent outer-screen frame from the approved landing altar art."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets' / 'landing-menu-frame-hd.png'
OUTPUT = ROOT / 'assets' / 'landing-screen-frame-hd.png'

# The authored image is 1024x1536. This rectangle contains the title space,
# chroma-cleaned interior, and all three painted button slots. Clearing it
# leaves the stone rails, corner ornaments, gems, braziers, and top/bottom art.
CLEAR_BOX = (245, 280, 779, 1325)


def build_frame(source: Path = SOURCE, output: Path = OUTPUT) -> Path:
    image = Image.open(source).convert('RGBA')
    if image.size != (1024, 1536):
        raise ValueError(f'Unexpected source dimensions: {image.size}')

    pixels = image.load()
    left, top, right, bottom = CLEAR_BOX
    for y in range(top, bottom):
        for x in range(left, right):
            r, g, b, _ = pixels[x, y]
            pixels[x, y] = (r, g, b, 0)

    # Remove any barely-visible chroma remnants in the broader opening while
    # preserving opaque gold/stone pixels near the inner rim.
    for y in range(250, 1350):
        for x in range(220, 804):
            r, g, b, a = pixels[x, y]
            greenish = g > r * 1.22 and g > b * 1.14
            very_dark = max(r, g, b) < 34
            if a < 42 or (greenish and very_dark):
                pixels[x, y] = (r, g, b, 0)

    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output, optimize=True)
    return output


if __name__ == '__main__':
    result = build_frame()
    print(f'CREATED: {result}')
