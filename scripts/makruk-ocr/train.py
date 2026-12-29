"""Train the makruk board-image square classifier and export it to ONNX.

Synthesises training data from the client's own piece themes
(``client/src/assets/pieces``) and from a Facebook-puzzle style variant
(red/cream wooden pieces, ring markers, arrows and real wood textures), then
trains a small CNN that labels a single square tile as one of 15 classes
(empty + 7 piece types x 2 colours) and writes
``client/public/models/makruk-ocr-square.onnx``.

Usage (from the repository root):

    pip install torch numpy pillow opencv-python-headless onnx onnxruntime
    python scripts/makruk-ocr/train.py

The ``traditional`` theme ships as SVG; it is rasterised with ``cairosvg``
(pip install cairosvg) or the ImageMagick ``convert`` binary when available,
and skipped otherwise.
"""

from __future__ import annotations

import argparse
import io
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

REPO_ROOT = Path(__file__).resolve().parents[2]
ASSET_ROOT = REPO_ROOT / "client" / "src" / "assets" / "pieces"
DEFAULT_OUT = REPO_ROOT / "client" / "public" / "models" / "makruk-ocr-square.onnx"

PIECE_TYPES = ("Khun", "Met", "Khon", "Ma", "Ruea", "Bia", "Biangai")
COLORS = ("white", "black")
CLASSES = ["empty"] + [f"{piece}_{color}" for piece in PIECE_TYPES for color in COLORS]
NUM_CLASSES = len(CLASSES)

TILE = 96
INPUT = 48
MEAN = 0.5
STD = 0.25
RING_COLORS = [(205, 30, 24), (240, 232, 214), (40, 38, 36), (245, 245, 240), (252, 251, 246)]

BOARD_PALETTE = [
    ((232, 216, 184), (120, 88, 56)),
    ((208, 178, 133), (140, 108, 68)),
    ((216, 189, 128), (154, 122, 62)),
    ((196, 210, 186), (96, 118, 92)),
    ((222, 216, 196), (110, 100, 84)),
    ((240, 236, 226), (84, 84, 92)),
    ((214, 200, 168), (72, 88, 120)),
]

WOOD_TONES = [
    (214, 170, 112),
    (224, 182, 124),
    (232, 192, 138),
    (204, 156, 96),
    (228, 176, 104),
    (226, 154, 62),
]

FACEBOOK_SHARE = 0.4
FACEBOOK_INK = (28, 22, 18, 255)
FACEBOOK_FILLS = {
    "cream": (246, 233, 198, 255),
    "red": (205, 30, 24, 255),
    "white": (252, 251, 246, 255),
    "charcoal": (56, 58, 66, 255),
}
FB_CANVAS = 512
FB_SPRITE = 128
FACEBOOK_ASSET_ROOT = Path(__file__).resolve().parent / "facebook_pieces"
_FACEBOOK_WOOD: list[Image.Image] = []
_FACEBOOK_REAL_TILES: dict[str, list[Image.Image]] = {}


def load_facebook_wood() -> list[Image.Image]:
    global _FACEBOOK_WOOD
    if not _FACEBOOK_WOOD:
        wood_dir = FACEBOOK_ASSET_ROOT / "wood"
        if wood_dir.exists():
            _FACEBOOK_WOOD = [Image.open(path).convert("RGB") for path in sorted(wood_dir.glob("*.png"))]
    return _FACEBOOK_WOOD


def load_facebook_real_tiles() -> dict[str, list[Image.Image]]:
    global _FACEBOOK_REAL_TILES
    if not _FACEBOOK_REAL_TILES:
        root = FACEBOOK_ASSET_ROOT / "real_tiles"
        tiles: dict[str, list[Image.Image]] = {}
        if root.exists():
            for path in sorted(root.glob("*.png")):
                cls = path.stem.split("__")[0]
                tiles.setdefault(cls, []).append(Image.open(path).convert("RGB"))
        _FACEBOOK_REAL_TILES = tiles
    return _FACEBOOK_REAL_TILES


def _fb_stroke() -> int:
    return max(3, int(FB_CANVAS * 0.018))


def _draw_facebook_piece(piece: str, fill: tuple[int, int, int, int]) -> Image.Image:
    """Draws a flat outlined piece in the red/cream wooden style of Thai puzzle posts."""
    canvas = Image.new("RGBA", (FB_CANVAS, FB_CANVAS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    unit = FB_CANVAS / 100.0
    stroke = _fb_stroke()

    def box(x0: float, y0: float, x1: float, y1: float) -> list[float]:
        return [x0 * unit, y0 * unit, x1 * unit, y1 * unit]

    def ellipse(x0: float, y0: float, x1: float, y1: float) -> None:
        draw.ellipse(box(x0, y0, x1, y1), fill=fill, outline=FACEBOOK_INK, width=stroke)

    def rect(x0: float, y0: float, x1: float, y1: float, radius: float = 3) -> None:
        draw.rounded_rectangle(box(x0, y0, x1, y1), radius=radius * unit, fill=fill, outline=FACEBOOK_INK, width=stroke)

    def polygon(points: list[tuple[float, float]]) -> None:
        draw.polygon([(x * unit, y * unit) for x, y in points], fill=fill, outline=FACEBOOK_INK, width=stroke)

    def line(points: list[tuple[float, float]]) -> None:
        draw.line([(x * unit, y * unit) for x, y in points], fill=FACEBOOK_INK, width=stroke)

    if piece in ("Khun", "Met"):
        polygon([(30, 79), (70, 79), (79, 94), (21, 94)])
        rect(29, 72, 71, 82, radius=4)
        rect(42, 62, 58, 76, radius=2)
        if piece == "Khun":
            ellipse(24, 28, 76, 72)
            rect(39, 22, 61, 34, radius=4)
            ellipse(35, 8, 65, 30)
            polygon([(50, 0), (43, 16), (57, 16)])
        else:
            ellipse(27, 34, 73, 72)
            rect(42, 26, 58, 38, radius=4)
            ellipse(43, 14, 57, 30)
            polygon([(50, 3), (45, 16), (55, 16)])
    elif piece == "Khon":
        polygon([(28, 84), (72, 84), (78, 94), (22, 94)])
        polygon([(50, 5), (66, 26), (70, 86), (30, 86), (34, 26)])
        line([(36, 66), (64, 66)])
    elif piece == "Ma":
        polygon([
            (30, 94), (66, 94), (66, 82), (64, 68), (72, 58), (70, 46), (62, 38),
            (64, 24), (66, 8), (54, 12), (48, 26), (38, 22), (28, 32), (30, 44),
            (38, 52), (36, 62), (30, 72), (26, 84),
        ])
        draw.ellipse(box(41, 31, 47, 37), fill=FACEBOOK_INK)
    elif piece == "Ruea":
        rect(22, 80, 78, 94, radius=4)
        polygon([(10, 68), (24, 58), (76, 58), (90, 68), (84, 78), (16, 78)])
        rect(30, 44, 70, 60, radius=4)
        rect(38, 34, 62, 46, radius=3)
    elif piece == "Biangai":
        rect(27, 82, 73, 94, radius=4)
        ellipse(21, 52, 79, 88)
        polygon([(50, 17), (32, 58), (68, 58)])
        line([(37, 52), (63, 52)])
    else:  # Bia
        rect(27, 82, 73, 94, radius=4)
        ellipse(21, 52, 79, 88)
        polygon([(50, 41), (42, 58), (58, 58)])

    return canvas.resize((FB_SPRITE, FB_SPRITE), Image.LANCZOS)


def _recolor_facebook_sprite(image: Image.Image, mode: str) -> Image.Image:
    arr = np.array(image.convert("RGBA"))
    rgb = arr[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    spread = rgb.max(-1) - rgb.min(-1)
    if mode == "white":
        fill = (spread > 22) & (rgb.max(-1) > 120)
        luminance = rgb.mean(-1)
        level = np.clip(luminance + 45, 0, 255)
        rgb[fill] = np.stack([level, level, level], -1)[fill]
    else:
        fill = (r > g + 30) & (r > b + 30)
        luminance = rgb.mean(-1)
        level = np.clip(luminance * 0.28, 18, 78)
        rgb[fill] = np.stack([level * 0.92, level * 0.95, np.clip(level * 1.08, 0, 255)], -1)[fill]
    return Image.fromarray(np.dstack([rgb.astype(np.uint8), arr[..., 3]]), "RGBA")


def build_facebook_theme(mono: bool = False) -> dict[str, Image.Image]:
    pieces: dict[str, Image.Image] = {}
    for piece in PIECE_TYPES:
        for color in COLORS:
            path = FACEBOOK_ASSET_ROOT / f"{piece}_{color}.png"
            if path.exists():
                image = Image.open(path).convert("RGBA")
            else:
                fallback = "cream" if color == "white" else "red"
                image = _draw_facebook_piece(piece, FACEBOOK_FILLS[fallback])
            if mono:
                image = _recolor_facebook_sprite(image, "white" if color == "white" else "charcoal")
            pieces[f"{piece}_{color}"] = image
    return pieces


def _degrade_tile(img: Image.Image, rng: np.random.Generator) -> np.ndarray:
    img = _shift_tile(img, rng)
    if rng.random() < 0.18:
        overlay = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
        ImageDraw.Draw(overlay).rectangle([0, 0, TILE, TILE], fill=(255, 220, 60, int(rng.integers(30, 71))))
        img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    if rng.random() < 0.3:
        img = ImageEnhance.Brightness(img).enhance(float(rng.uniform(0.72, 1.32)))
    if rng.random() < 0.3:
        img = ImageEnhance.Contrast(img).enhance(float(rng.uniform(0.75, 1.3)))
    if rng.random() < 0.2:
        img = img.filter(ImageFilter.GaussianBlur(float(rng.uniform(0.3, 1.0))))

    resample = Image.LANCZOS if rng.random() < 0.5 else Image.BILINEAR
    arr = np.asarray(img.resize((INPUT, INPUT), resample))

    if rng.random() < 0.3:
        arr = np.clip(arr.astype(np.int16) + int(rng.integers(-14, 15)), 0, 255).astype(np.uint8)
    if rng.random() < 0.15:
        tint = np.float32([rng.uniform(0.9, 1.1), 1.0, rng.uniform(0.9, 1.1)])
        arr = np.clip(arr.astype(np.float32) * tint, 0, 255).astype(np.uint8)
    if rng.random() < 0.35:
        small = int(rng.choice([18, 22, 26, 30]))
        arr = np.asarray(Image.fromarray(arr).resize((small, small), Image.BILINEAR).resize((INPUT, INPUT), Image.BICUBIC))
    if rng.random() < 0.3:
        buffer = io.BytesIO()
        Image.fromarray(arr).save(buffer, "JPEG", quality=int(rng.integers(35, 81)))
        arr = np.asarray(Image.open(buffer).convert("RGB"))
    return arr


def _paste_piece(img: Image.Image, piece: Image.Image, rng: np.random.Generator, scale_range: tuple[float, float]) -> None:
    height = max(8, int(TILE * float(rng.uniform(*scale_range))))
    width = max(8, int(height * piece.width / piece.height))
    scaled = piece.resize((width, height), Image.LANCZOS)
    if rng.random() < 0.5:
        scaled = scaled.rotate(float(rng.uniform(-5, 5)), resample=Image.BICUBIC, expand=True)
    offset_x = (TILE - scaled.width) // 2 + int(rng.integers(-4, 5))
    offset_y = (TILE - scaled.height) // 2 + int(rng.integers(-4, 5))
    img.paste(scaled, (offset_x, offset_y), scaled)


def _draw_grid_borders(img: Image.Image, rng: np.random.Generator) -> None:
    draw = ImageDraw.Draw(img)
    grid_color = tuple(int(rng.integers(20, 70)) for _ in range(3))
    thickness = int(rng.integers(1, 4))
    for edge in range(4):
        if rng.random() > 0.85:
            continue
        if edge == 0:
            draw.rectangle([0, 0, TILE, thickness - 1], fill=grid_color)
        elif edge == 1:
            draw.rectangle([0, TILE - thickness, TILE, TILE], fill=grid_color)
        elif edge == 2:
            draw.rectangle([0, 0, thickness - 1, TILE], fill=grid_color)
        else:
            draw.rectangle([TILE - thickness, 0, TILE, TILE], fill=grid_color)


def _draw_ring_marker(img: Image.Image, rng: np.random.Generator) -> None:
    draw = ImageDraw.Draw(img)
    outer_color = RING_COLORS[int(rng.integers(len(RING_COLORS)))]
    inner_color = RING_COLORS[int(rng.integers(len(RING_COLORS)))]
    center_x = TILE / 2 + float(rng.uniform(-8, 8))
    center_y = TILE / 2 + float(rng.uniform(-8, 8))
    radius = TILE * float(rng.uniform(0.2, 0.4))
    outer_width = max(2, int(rng.integers(3, 9)))
    draw.ellipse(
        [center_x - radius, center_y - radius, center_x + radius, center_y + radius],
        outline=outer_color,
        width=outer_width,
    )
    if rng.random() < 0.7:
        middle = radius * float(rng.uniform(0.55, 0.78))
        draw.ellipse(
            [center_x - middle, center_y - middle, center_x + middle, center_y + middle],
            outline=inner_color,
            width=max(2, int(rng.integers(2, 6))),
        )
    if rng.random() < 0.6:
        dot = radius * float(rng.uniform(0.22, 0.42))
        draw.ellipse(
            [center_x - dot, center_y - dot, center_x + dot, center_y + dot],
            fill=outer_color,
        )


def _shift_tile(img: Image.Image, rng: np.random.Generator) -> Image.Image:
    if rng.random() >= 0.5:
        return img
    dx = float(rng.uniform(-TILE * 0.08, TILE * 0.08))
    dy = float(rng.uniform(-TILE * 0.08, TILE * 0.08))
    edge = tuple(int(c) for c in img.getpixel((1, 1)))
    return img.transform(
        (TILE, TILE),
        Image.AFFINE,
        (1, 0, -dx, 0, 1, -dy),
        resample=Image.BICUBIC,
        fillcolor=edge,
    )


def _make_facebook_square(cls: int, rng: np.random.Generator, theme_name: str, themes: dict) -> np.ndarray:
    wood_patches = load_facebook_wood()
    if wood_patches and rng.random() < 0.6:
        patch = wood_patches[int(rng.integers(len(wood_patches)))]
        if rng.random() < 0.5:
            patch = patch.transpose(Image.FLIP_LEFT_RIGHT)
        if rng.random() < 0.3:
            patch = patch.transpose(Image.FLIP_TOP_BOTTOM)
        img = patch.resize((TILE, TILE), Image.LANCZOS)
        if rng.random() < 0.5:
            img = ImageEnhance.Brightness(img).enhance(float(rng.uniform(0.9, 1.08)))
        if rng.random() < 0.4:
            img = ImageEnhance.Color(img).enhance(float(rng.uniform(0.85, 1.1)))
        if rng.random() < 0.7:
            _draw_grid_borders(img, rng)
    else:
        tone = WOOD_TONES[int(rng.integers(len(WOOD_TONES)))]
        base = tuple(int(np.clip(c + int(rng.integers(-12, 13)), 0, 255)) for c in tone)
        img = Image.new("RGB", (TILE, TILE), base)
        draw = ImageDraw.Draw(img)
        horizontal = rng.random() < 0.25
        for _ in range(int(rng.integers(8, 22))):
            delta = int(rng.integers(-22, 24))
            color = tuple(int(np.clip(c + delta, 0, 255)) for c in base)
            if horizontal:
                y = int(rng.integers(0, TILE))
                draw.line([(0, y), (TILE, y)], fill=color, width=int(rng.integers(1, 4)))
            else:
                x = int(rng.integers(0, TILE))
                draw.line([(x, 0), (x, TILE)], fill=color, width=int(rng.integers(1, 4)))
        _draw_grid_borders(img, rng)
    draw = ImageDraw.Draw(img)

    real_tiles = load_facebook_real_tiles().get(CLASSES[cls], [])
    real_probability = 0.4 if cls != 0 else 0.35
    if real_tiles and rng.random() < real_probability:
        chosen = real_tiles[int(rng.integers(len(real_tiles)))]
        if rng.random() < 0.5:
            chosen = chosen.rotate(
                float(rng.uniform(-3.5, 3.5)),
                resample=Image.BICUBIC,
                fillcolor=tuple(int(c) for c in chosen.getpixel((1, 1))),
            )
        if rng.random() < 0.5:
            chosen = ImageEnhance.Brightness(chosen).enhance(float(rng.uniform(0.88, 1.1)))
        if rng.random() < 0.4:
            chosen = ImageEnhance.Contrast(chosen).enhance(float(rng.uniform(0.9, 1.15)))
        return _degrade_tile(chosen, rng)

    if cls != 0:
        piece = themes[theme_name][CLASSES[cls]]
        height = max(8, int(TILE * float(rng.uniform(0.5, 0.85))))
        width = max(8, int(height * piece.width / piece.height))
        piece = piece.resize((width, height), Image.LANCZOS)
        if rng.random() < 0.5:
            piece = piece.rotate(float(rng.uniform(-6, 6)), resample=Image.BICUBIC, expand=True)
        offset_x = (TILE - piece.width) // 2 + int(rng.integers(-8, 9))
        offset_y = (TILE - piece.height) // 2 + int(rng.integers(-6, 14))
        shadow = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
        shadow_alpha = piece.split()[3].point(lambda value: int(value * 0.28))
        shadow.paste((0, 0, 0, 255), (offset_x + 2, offset_y + 4), shadow_alpha)
        img = Image.alpha_composite(img.convert("RGBA"), shadow).convert("RGB")
        img.paste(piece, (offset_x, offset_y), piece)
    else:
        if rng.random() < 0.5:
            _draw_ring_marker(img, rng)
        if rng.random() < 0.25:
            _draw_ring_marker(img, rng)

    if rng.random() < 0.07:
        arrow = (72, 168, 84)
        edge = int(rng.integers(4))
        if edge == 0:
            start = (float(rng.uniform(0, TILE)), 0.0)
        elif edge == 1:
            start = (float(rng.uniform(0, TILE)), float(TILE))
        elif edge == 2:
            start = (0.0, float(rng.uniform(0, TILE)))
        else:
            start = (float(TILE), float(rng.uniform(0, TILE)))
        end = (TILE / 2 + float(rng.uniform(-10, 10)), TILE / 2 + float(rng.uniform(-10, 10)))
        draw.line([start, end], fill=arrow, width=int(rng.integers(5, 9)))
        draw.ellipse([end[0] - 6, end[1] - 6, end[0] + 6, end[1] + 6], fill=arrow)

    return _degrade_tile(img, rng)


def rasterize_svg(svg_path: Path, tmp_dir: Path) -> Image.Image | None:
    png_path = tmp_dir / (svg_path.stem + ".png")
    try:
        import cairosvg

        cairosvg.svg2png(url=str(svg_path), write_to=str(png_path), output_width=253, output_height=444)
        return Image.open(png_path).convert("RGBA")
    except Exception:
        pass
    if shutil.which("convert"):
        result = subprocess.run(
            ["convert", "-background", "none", "-density", "200", str(svg_path), "-resize", "253x444!", str(png_path)],
            capture_output=True,
        )
        if result.returncode == 0 and png_path.exists():
            return Image.open(png_path).convert("RGBA")
    return None


def load_themes() -> dict[str, dict[str, Image.Image]]:
    themes: dict[str, dict[str, Image.Image]] = {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for theme_dir in sorted(p for p in ASSET_ROOT.iterdir() if p.is_dir()):
            pieces: dict[str, Image.Image] = {}
            for piece in PIECE_TYPES:
                for color in COLORS:
                    webp = theme_dir / f"{piece}_{color}.webp"
                    svg = theme_dir / f"{piece}_{color}.svg"
                    image = None
                    if webp.exists():
                        image = Image.open(webp).convert("RGBA")
                    elif svg.exists():
                        image = rasterize_svg(svg, tmp_dir)
                    if image is None:
                        pieces = {}
                        break
                    pieces[f"{piece}_{color}"] = image
                if not pieces:
                    break
            if pieces:
                themes[theme_dir.name] = pieces
            else:
                print(f"skip theme '{theme_dir.name}' (no rasterisable assets)")
    themes["facebook"] = build_facebook_theme()
    themes["facebook-mono"] = build_facebook_theme(mono=True)
    return themes


def jitter_color(rgb: tuple[int, int, int], rng: np.random.Generator) -> tuple[int, int, int]:
    noise = rng.integers(-25, 26, size=3)
    return tuple(int(np.clip(c + noise[i], 0, 255)) for i, c in enumerate(rgb))


def _make_site_square(cls: int, rng: np.random.Generator, theme_names: list[str], themes: dict) -> np.ndarray:
    light, dark = BOARD_PALETTE[int(rng.integers(len(BOARD_PALETTE)))]
    bg = jitter_color(light if rng.random() < 0.5 else dark, rng)
    img = Image.new("RGB", (TILE, TILE), bg)

    if rng.random() < 0.6:
        draw = ImageDraw.Draw(img)
        grid_color = tuple(int(np.clip(c + int(rng.integers(-30, 31)), 0, 255)) for c in bg)
        thickness = int(rng.integers(1, 4))
        if rng.random() < 0.5:
            y = 0 if rng.random() < 0.5 else TILE - thickness
            draw.rectangle([0, y, TILE, y + thickness - 1], fill=grid_color)
        else:
            x = 0 if rng.random() < 0.5 else TILE - thickness
            draw.rectangle([x, 0, x + thickness - 1, TILE], fill=grid_color)

    if cls != 0:
        theme = theme_names[int(rng.integers(len(theme_names)))]
        _paste_piece(img, themes[theme][CLASSES[cls]], rng, (0.80, 0.98))

    return _degrade_tile(img, rng)


def make_square(
    cls: int,
    rng: np.random.Generator,
    theme_names: list[str],
    themes: dict,
    facebook_share: float = FACEBOOK_SHARE,
) -> np.ndarray:
    is_facebook = rng.random() < facebook_share
    if is_facebook:
        names = [name for name in theme_names if name.startswith("facebook")]
        return _make_facebook_square(cls, rng, names[int(rng.integers(len(names)))], themes)
    site_names = [name for name in theme_names if not name.startswith("facebook")]
    return _make_site_square(cls, rng, site_names, themes)


def generate(
    n_per_class: int,
    theme_names: list[str],
    themes: dict,
    seed: int,
    facebook_share: float = FACEBOOK_SHARE,
) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    xs: list[np.ndarray] = []
    ys: list[int] = []
    for cls in range(NUM_CLASSES):
        for _ in range(n_per_class):
            xs.append(make_square(cls, rng, theme_names, themes, facebook_share))
            ys.append(cls)
    return np.stack(xs), np.array(ys, dtype=np.int64)


class SquareNet(nn.Module):
    def __init__(self, channels: list[int], input_size: int, fc: int) -> None:
        super().__init__()
        layers: list[nn.Module] = []
        for index in range(len(channels) - 1):
            layers += [
                nn.Conv2d(channels[index], channels[index + 1], 3, padding=1),
                nn.BatchNorm2d(channels[index + 1]),
                nn.ReLU(),
                nn.MaxPool2d(2),
            ]
        self.features = nn.Sequential(*layers)
        pooled = input_size // (2 ** (len(channels) - 1))
        flat = channels[-1] * pooled * pooled
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Dropout(0.2),
            nn.Linear(flat, fc),
            nn.ReLU(),
            nn.Linear(fc, NUM_CLASSES),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.head(self.features(x))


def to_normalised_tensor(batch: np.ndarray) -> torch.Tensor:
    tensor = torch.from_numpy(batch).float().permute(0, 3, 1, 2) / 255.0
    return (tensor - MEAN) / STD


def main() -> None:
    global INPUT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=6)
    parser.add_argument("--train-per-class", type=int, default=1600)
    parser.add_argument("--val-per-class", type=int, default=100)
    parser.add_argument("--batch-size", type=int, default=128)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--input-size", type=int, default=INPUT)
    parser.add_argument("--channels", type=str, default="32,64,96,128")
    parser.add_argument("--fc", type=int, default=192)
    parser.add_argument("--facebook-share", type=float, default=FACEBOOK_SHARE)
    parser.add_argument("--export", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--checkpoint", type=Path, default=None, help="optional PyTorch state_dict output")
    args = parser.parse_args()

    INPUT = args.input_size
    channels = [3, *(int(part) for part in args.channels.split(","))]
    torch.manual_seed(args.seed)
    themes = load_themes()
    theme_names = sorted(themes)
    print(f"themes: {', '.join(theme_names)}")

    train_x, train_y = generate(
        args.train_per_class, theme_names, themes, args.seed, facebook_share=args.facebook_share
    )
    val_x, val_y = generate(args.val_per_class, theme_names, themes, args.seed + 1)
    val_fb_x, val_fb_y = generate(
        max(25, args.val_per_class // 4),
        theme_names,
        themes,
        args.seed + 2,
        facebook_share=1.0,
    )
    print(f"train {train_x.shape}, val {val_x.shape}, val facebook {val_fb_x.shape}")

    X_train, Y_train = to_normalised_tensor(train_x), torch.from_numpy(train_y)
    X_val, Y_val = to_normalised_tensor(val_x), torch.from_numpy(val_y)
    X_val_fb, Y_val_fb = to_normalised_tensor(val_fb_x), torch.from_numpy(val_fb_y)

    model = SquareNet(channels=channels, input_size=INPUT, fc=args.fc)
    optimiser = torch.optim.Adam(model.parameters(), lr=2e-3)
    best_score = -1.0
    best_state = None
    for epoch in range(args.epochs):
        model.train()
        order = torch.randperm(len(X_train))
        for start in range(0, len(X_train), args.batch_size):
            idx = order[start:start + args.batch_size]
            loss = F.cross_entropy(model(X_train[idx]), Y_train[idx])
            optimiser.zero_grad()
            loss.backward()
            optimiser.step()
        model.eval()
        with torch.no_grad():
            accuracy = (model(X_val).argmax(1) == Y_val).float().mean().item()
            fb_accuracy = (model(X_val_fb).argmax(1) == Y_val_fb).float().mean().item()
        print(f"epoch {epoch + 1}/{args.epochs} val square accuracy {accuracy:.4f} (facebook {fb_accuracy:.4f})")
        score = (accuracy + fb_accuracy) / 2
        if score > best_score:
            best_score = score
            best_state = {name: tensor.detach().clone() for name, tensor in model.state_dict().items()}

    if best_state is not None:
        model.load_state_dict(best_state)

    if args.checkpoint:
        args.checkpoint.parent.mkdir(parents=True, exist_ok=True)
        torch.save(model.state_dict(), args.checkpoint)

    args.export.parent.mkdir(parents=True, exist_ok=True)
    model.eval()
    dummy = torch.zeros(1, 3, INPUT, INPUT)
    torch.onnx.export(
        model,
        dummy,
        str(args.export),
        input_names=["input"],
        output_names=["logits"],
        dynamic_axes={"input": {0: "batch"}, "logits": {0: "batch"}},
        opset_version=17,
    )
    import onnx

    exported = onnx.load(str(args.export))
    onnx.save_model(exported, str(args.export), save_as_external_data=False)
    external_data = args.export.with_name(args.export.name + '.data')
    if external_data.exists():
        external_data.unlink()
    print(f"exported ONNX to {args.export} ({args.export.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
