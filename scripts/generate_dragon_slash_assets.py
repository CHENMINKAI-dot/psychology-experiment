import base64
import json
import os
import sqlite3
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

PROJECT = Path(r"C:\Users\Lenovo\Documents\毕业设计\psychology-experiment")
ASSETS = PROJECT / "assets"
LOGS = ASSETS / "_generation_logs"
RAW = ASSETS / "_generation_raw"
DB = Path(r"C:\Users\Lenovo\.cc-switch\cc-switch.db")
PROVIDER_ID = "mycodex-1784709031017"
ENDPOINT = "https://a6api.com/v1/images/generations"
MODEL = "gpt-image-2"
SIZE = "1536x1024"
QUALITY = "medium"
CHROMA = (0, 255, 0)

ASSET_SPECS = [
    {
        "raw_name": "dragon-slash-arc-hd-chroma.png",
        "final_name": "dragon-slash-arc-hd.png",
        "prompt": (
            "A single enormous diagonal sword-slash energy arc for a dark fantasy high-density pixel-art boss battle overlay, "
            "front-facing composition, no character visible and no physical sword visible. The slash sweeps from upper-left "
            "foreground toward lower-right across the center, with a white-hot pale-gold core, translucent blue-violet afterimage, "
            "subtle orange sparks and thin fragmented energy trails. Dense intricate painterly pixel-art detail matching a colossal "
            "purple-black dragon boss scene. The asset must read as one decisive iaijutsu-style cut, not a small beam, not a magic "
            "circle, not a lightning bolt. The main slash should span about 80 percent of the canvas width and remain isolated from "
            "all edges. Place the entire effect on a perfectly flat uniform pure chroma green #00FF00 background. No shadows or "
            "green reflections. No warrior, no person, no hand, no arm, no sword blade, no sword hilt, no creature, no scenery, "
            "no UI, no letters, no logo, no watermark. 3:2 landscape overlay asset."
        ),
    },
    {
        "raw_name": "dragon-slash-impact-hd-chroma.png",
        "final_name": "dragon-slash-impact-hd.png",
        "prompt": (
            "A centered impact burst for one decisive sword slash hitting a colossal front-facing dragon, dark fantasy high-density "
            "pixel-art VFX overlay, but do not show the dragon, a character, or a physical sword. A short white-gold cross-cut at the "
            "center slightly above the canvas midpoint, red-orange sparks, tiny black-purple debris, a thin expanding circular shockwave "
            "and a brief hot core. The effect should occupy roughly the central 45 percent of the canvas and fade quickly toward the "
            "edges. Place the entire isolated effect on a perfectly flat uniform pure chroma green #00FF00 background. No green glow "
            "or green reflections. No warrior, no person, no arm, no hand, no sword, no creature body, no scenery, no UI, no text, "
            "no logo, no watermark. 3:2 landscape overlay asset."
        ),
    },
]


def load_key():
    if not DB.exists():
        raise RuntimeError(f"cc-switch database not found: {DB}")
    with sqlite3.connect(DB) as connection:
        row = connection.execute(
            "select settings_config from providers where id=?", (PROVIDER_ID,)
        ).fetchone()
    if not row:
        raise RuntimeError(f"provider not found: {PROVIDER_ID}")
    config = json.loads(row[0])
    key = config.get("auth", {}).get("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("provider OPENAI_API_KEY is missing")
    return key


def generate(spec, key):
    payload = {
        "model": MODEL,
        "prompt": spec["prompt"],
        "size": SIZE,
        "quality": QUALITY,
        "n": 1,
    }
    request = urllib.request.Request(
        ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=900) as response:
            raw_response = response.read()
    except urllib.error.HTTPError as error:
        raw_response = error.read()
        error_path = LOGS / (spec["raw_name"] + ".error.json")
        error_path.write_bytes(raw_response)
        raise RuntimeError(
            f"image generation failed with HTTP {error.code}; response saved to {error_path}"
        ) from error

    response_object = json.loads(raw_response)
    item = (response_object.get("data") or [{}])[0]
    raw_path = RAW / spec["raw_name"]
    if item.get("b64_json"):
        raw_path.write_bytes(base64.b64decode(item["b64_json"]))
    elif item.get("url"):
        with urllib.request.urlopen(item["url"], timeout=900) as image_response:
            raw_path.write_bytes(image_response.read())
    else:
        raise RuntimeError("image response contained neither b64_json nor url")

    log = {
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "model": MODEL,
        "quality": QUALITY,
        "size": SIZE,
        "endpoint": ENDPOINT,
        "raw_output": str(raw_path),
        "final_output": str(ASSETS / spec["final_name"]),
        "prompt": spec["prompt"],
        "response_item_keys": list(item.keys()),
    }
    (LOGS / (spec["final_name"] + ".json")).write_text(
        json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return raw_path


def remove_chroma(source, destination):
    image = Image.open(source).convert("RGBA")
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            dominance = green - max(red, blue)
            if green > 4 and dominance > 5:
                removal = min(255, max(0, int((dominance - 5) * 8.0)))
                new_alpha = min(alpha, 255 - removal)
                despilled_green = min(green, max(red, blue) + 14)
                pixels[x, y] = (red, despilled_green, blue, new_alpha)
    image.save(destination, "PNG", optimize=True)


def validate(path):
    image = Image.open(path).convert("RGBA")
    if image.size != (1536, 1024):
        raise RuntimeError(f"unexpected image dimensions for {path.name}: {image.size}")
    alpha = image.getchannel("A")
    minimum, maximum = alpha.getextrema()
    transparent_pixels = sum(1 for value in alpha.tobytes() if value < 16)
    ratio = transparent_pixels / (image.width * image.height)
    if minimum == 255 or ratio < 0.25:
        raise RuntimeError(
            f"insufficient transparent background for {path.name}: alpha={minimum}-{maximum}, transparent_ratio={ratio:.3f}"
        )
    return {
        "path": str(path),
        "size": image.size,
        "alpha_range": (minimum, maximum),
        "transparent_ratio": round(ratio, 4),
        "bytes": path.stat().st_size,
    }


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    LOGS.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    key = load_key()
    selected_specs = ASSET_SPECS
    if len(sys.argv) > 1:
        requested = set(sys.argv[1:])
        selected_specs = [spec for spec in ASSET_SPECS if spec["final_name"] in requested]
        if len(selected_specs) != len(requested):
            known = ", ".join(spec["final_name"] for spec in ASSET_SPECS)
            raise RuntimeError(f"unknown requested asset; available: {known}")
    print(f"Generating {len(selected_specs)} GPTImage2 slash overlays at {SIZE}, quality={QUALITY}.")
    print("The local API key will not be displayed or stored in generation logs.")
    results = []
    for index, spec in enumerate(selected_specs, 1):
        print(f"[{index}/{len(selected_specs)}] {spec['final_name']}")
        raw_path = generate(spec, key)
        final_path = ASSETS / spec["final_name"]
        remove_chroma(raw_path, final_path)
        result = validate(final_path)
        results.append(result)
        print(json.dumps(result, ensure_ascii=False))
    print(json.dumps({"success": True, "results": results}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
