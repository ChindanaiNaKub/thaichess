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
  tiles cropped from the reference puzzle images (`real_tiles/`, including
  `empty__*` tiles with move rings and grid borders).
- `client/src/lib/makrukOcr.ts` holds the decoding, legality repair and FEN
  logic; `makrukOcrDetect.ts` finds the 8x8 board grid from the grid lines so
  the import dialog can crop automatically (manual corner handles remain as a
  fallback); `makrukOcrTiles.ts` cuts the 64 tiles out of the uploaded image
  (canvas-based, fully client-side); `makrukOcrModel.ts` runs the ONNX with
  `onnxruntime-web` and preloads and warms the model when the dialog opens.

## Retrain / regenerate the model

```bash
pip install torch numpy pillow opencv-python-headless onnx onnxruntime onnxscript cairosvg
python scripts/makruk-ocr/train.py
```

`cairosvg` is only needed to rasterise the `traditional` SVG piece set; the
script also falls back to ImageMagick's `convert` binary and skips any theme it
cannot rasterise.

Useful flags: `--epochs 6`, `--train-per-class 1600`, `--input-size 48`,
`--channels 32,64,96,128`, `--fc 192`, `--facebook-share 0.4`, `--seed 1`,
`--export <path>`, `--checkpoint <path>`.

The classifier input is a 48×48 RGB tile normalised as `(value / 255 - 0.5) / 0.25`.
The 15 output class order is `empty, Khun_white, Khun_black, Met_white, Met_black,
Khon_white, Khon_black, Ma_white, Ma_black, Ruea_white, Ruea_black, Bia_white,
Bia_black, Biangai_white, Biangai_black`.

## Notes

- Everything runs in the browser; uploaded images never leave the device.
- Board localisation is automatic (grid-line detection) and falls back to four
  draggable corner handles when no regular grid is found.
- Low-confidence squares are highlighted in the review dialog for the user to
  fix before applying the position to the board.
