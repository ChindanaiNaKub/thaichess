"""Train the makruk board-image square classifier and export it to ONNX.

Synthesises all training data from the client's own piece themes
(``client/src/assets/pieces``), then trains a small CNN that labels a single
square tile as one of 15 classes (empty + 7 piece types x 2 colours) and
writes ``client/public/models/makruk-ocr-square.onnx``.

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

BOARD_PALETTE = [
    ((232, 216, 184), (120, 88, 56)),
    ((208, 178, 133), (140, 108, 68)),
    ((216, 189, 128), (154, 122, 62)),
    ((196, 210, 186), (96, 118, 92)),
    ((222, 216, 196), (110, 100, 84)),
    ((240, 236, 226), (84, 84, 92)),
    ((214, 200, 168), (72, 88, 120)),
]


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
    return themes


def jitter_color(rgb: tuple[int, int, int], rng: np.random.Generator) -> tuple[int, int, int]:
    noise = rng.integers(-25, 26, size=3)
    return tuple(int(np.clip(c + noise[i], 0, 255)) for i, c in enumerate(rgb))


def make_square(cls: int, rng: np.random.Generator, theme_names: list[str], themes: dict) -> np.ndarray:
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
        piece = themes[theme][CLASSES[cls]]
        height = max(8, int(TILE * float(rng.uniform(0.80, 0.98))))
        width = max(8, int(height * piece.width / piece.height))
        piece = piece.resize((width, height), Image.LANCZOS)
        if rng.random() < 0.5:
            piece = piece.rotate(float(rng.uniform(-5, 5)), resample=Image.BICUBIC, expand=True)
        offset_x = (TILE - piece.width) // 2 + int(rng.integers(-4, 5))
        offset_y = (TILE - piece.height) // 2 + int(rng.integers(-4, 5))
        img.paste(piece, (offset_x, offset_y), piece)

    if rng.random() < 0.18:
        overlay = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
        ImageDraw.Draw(overlay).rectangle([0, 0, TILE, TILE], fill=(255, 220, 60, int(rng.integers(30, 71))))
        img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    if rng.random() < 0.25:
        img = ImageEnhance.Brightness(img).enhance(float(rng.uniform(0.8, 1.2)))
    if rng.random() < 0.25:
        img = ImageEnhance.Contrast(img).enhance(float(rng.uniform(0.8, 1.25)))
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


def generate(n_per_class: int, theme_names: list[str], themes: dict, seed: int) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    xs: list[np.ndarray] = []
    ys: list[int] = []
    for cls in range(NUM_CLASSES):
        for _ in range(n_per_class):
            xs.append(make_square(cls, rng, theme_names, themes))
            ys.append(cls)
    return np.stack(xs), np.array(ys, dtype=np.int64)


class SquareNet(nn.Module):
    def __init__(self) -> None:
        super().__init__()
        channels = [3, 32, 64, 96, 128]
        layers: list[nn.Module] = []
        for index in range(4):
            layers += [
                nn.Conv2d(channels[index], channels[index + 1], 3, padding=1),
                nn.BatchNorm2d(channels[index + 1]),
                nn.ReLU(),
                nn.MaxPool2d(2),
            ]
        self.features = nn.Sequential(*layers)
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Dropout(0.2),
            nn.Linear(128 * 3 * 3, 192),
            nn.ReLU(),
            nn.Linear(192, NUM_CLASSES),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.head(self.features(x))


def to_normalised_tensor(batch: np.ndarray) -> torch.Tensor:
    tensor = torch.from_numpy(batch).float().permute(0, 3, 1, 2) / 255.0
    return (tensor - MEAN) / STD


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=6)
    parser.add_argument("--train-per-class", type=int, default=1600)
    parser.add_argument("--val-per-class", type=int, default=100)
    parser.add_argument("--batch-size", type=int, default=128)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--export", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--checkpoint", type=Path, default=None, help="optional PyTorch state_dict output")
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    themes = load_themes()
    theme_names = sorted(themes)
    print(f"themes: {', '.join(theme_names)}")

    train_x, train_y = generate(args.train_per_class, theme_names, themes, args.seed)
    val_x, val_y = generate(args.val_per_class, theme_names, themes, args.seed + 1)
    print(f"train {train_x.shape}, val {val_x.shape}")

    X_train, Y_train = to_normalised_tensor(train_x), torch.from_numpy(train_y)
    X_val, Y_val = to_normalised_tensor(val_x), torch.from_numpy(val_y)

    model = SquareNet()
    optimiser = torch.optim.Adam(model.parameters(), lr=2e-3)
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
        print(f"epoch {epoch + 1}/{args.epochs} val square accuracy {accuracy:.4f}")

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
