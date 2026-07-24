from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
asset = root / 'assets' / 'landing-screen-frame-hd.png'
assert asset.exists(), 'full-screen landing frame asset must exist'

image = Image.open(asset).convert('RGBA')
assert image.size == (1024, 1536), f'unexpected frame size: {image.size}'
assert image.mode == 'RGBA'

alpha = image.getchannel('A')
center = alpha.crop((260, 340, 764, 1240))
edge_regions = [
    alpha.crop((0, 0, 1024, 250)),
    alpha.crop((0, 1280, 1024, 1536)),
    alpha.crop((0, 250, 220, 1280)),
    alpha.crop((804, 250, 1024, 1280)),
]

center_histogram = center.histogram()
center_nontransparent = sum(center_histogram[9:])
center_ratio = center_nontransparent / (center.width * center.height)
assert center_ratio < 0.01, f'center must be transparent, got {center_ratio:.3%} nontransparent pixels'

edge_nontransparent = sum(
    sum(region.histogram()[33:])
    for region in edge_regions
)
edge_pixels = sum(region.width * region.height for region in edge_regions)
edge_ratio = edge_nontransparent / edge_pixels
assert edge_ratio > 0.12, f'outer decoration is too sparse: {edge_ratio:.3%}'

print(f'PASS: full-screen frame has transparent center ({center_ratio:.3%}) and decorated edges ({edge_ratio:.3%})')
