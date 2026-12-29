# Makruk OCR — square classifier trainer

The web app's "Import from image" feature (analysis board editor) recognises a
makruk position from a photo or screenshot using a small CNN that classifies
each of the 64 squares into 15 classes (empty, plus 7 piece types × 2 colours).

This folder contains the script that produces the model:

- `train.py` synthesises training tiles from the client's own piece themes
  (`client/src/assets/pieces`) plus a Facebook-puzzle style variant
  (red/cream wooden pieces, rings, arrows, coordinates and photo frames),
  trains the CNN, and exports a single-file ONNX to
  `client/public/models/makruk-ocr-square.onnx`.
- `facebook_pieces/` holds the style references used by the generator:
  piece sprites (`*.png`), empty wood tiles (`wood/`) and labelled real
  tiles cropped from the reference puzzle images (`real_tiles/`).
- `client/src/lib/makrukOcr.ts` holds the decoding, legality repair and FEN
  logic; `makrukOcrTiles.ts` cuts the 64 tiles out of the uploaded image
  (canvas-based, fully client-side); `makrukOcrModel.ts` runs the ONNX with
  `onnxruntime-web`.

## Retrain / regenerate the model

```bash
pip install torch numpy pillow opencv-python-headless onnx onnxruntime onnxscript cairosvg
python scripts/makruk-ocr/train.py
```

`cairosvg` is only needed to rasterise the `traditional` SVG piece set; the
script also falls back to ImageMagick's `convert` binary and skips any theme it
cannot rasterise.

Useful flags: `--epochs 6`, `--train-per-class 1600`, `--seed 1`,
`--export <path>`, `--checkpoint <path>`.

The classifier input is a 48×48 RGB tile normalised as `(value / 255 - 0.5) / 0.25`.
The 15 output class order is `empty, Khun_white, Khun_black, Met_white, Met_black,
Khon_white, Khon_black, Ma_white, Ma_black, Ruea_white, Ruea_black, Bia_white,
Bia_black, Biangai_white, Biangai_black`.

## Notes

- Everything runs in the browser; uploaded images never leave the device.
- Board localisation is manual (four draggable corner handles on the preview).
  Automatic board detection is a later step.
- Low-confidence squares are highlighted in the review dialog for the user to
  fix before applying the position to the board.
