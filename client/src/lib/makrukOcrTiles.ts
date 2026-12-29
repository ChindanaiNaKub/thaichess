import { getOcrCellCorners, OCR_TILE_SIZE, type OcrBoardCorners } from './makrukOcr';
import { detectOcrBoardGrid } from './makrukOcrDetect';

const OCR_MAX_IMAGE_SIDE = 1200;
const OCR_DETECT_MAX_SIDE = 320;
const CHANNELS = 3;

export function detectOcrBoardCorners(source: HTMLCanvasElement): OcrBoardCorners | null {
  const scale = Math.min(1, OCR_DETECT_MAX_SIDE / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  return detectOcrBoardGrid(data, width, height);
}

export async function loadOcrImageCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, OCR_MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas;
}

export function extractOcrTiles(source: HTMLCanvasElement, corners: OcrBoardCorners): Float32Array {
  const size = OCR_TILE_SIZE;
  const channelSize = size * size;
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = size;
  tileCanvas.height = size;
  const context = tileCanvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas 2D is not available');

  const tensor = new Float32Array(64 * CHANNELS * channelSize);
  const { width, height } = source;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cell = getOcrCellCorners(corners, row, col);
      const topLeft = { x: cell.topLeft.x * width, y: cell.topLeft.y * height };
      const topRight = { x: cell.topRight.x * width, y: cell.topRight.y * height };
      const bottomLeft = { x: cell.bottomLeft.x * width, y: cell.bottomLeft.y * height };

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, size, size);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      const ux = (topRight.x - topLeft.x) / size;
      const uy = (topRight.y - topLeft.y) / size;
      const vx = (bottomLeft.x - topLeft.x) / size;
      const vy = (bottomLeft.y - topLeft.y) / size;
      const determinant = ux * vy - vx * uy;
      if (Math.abs(determinant) < 1e-6) continue;
      const a = vy / determinant;
      const b = -uy / determinant;
      const c = -vx / determinant;
      const d = ux / determinant;
      context.setTransform(
        a,
        b,
        c,
        d,
        -(a * topLeft.x + c * topLeft.y),
        -(b * topLeft.x + d * topLeft.y),
      );

      const xs = [cell.topLeft.x, cell.topRight.x, cell.bottomRight.x, cell.bottomLeft.x].map(x => x * width);
      const ys = [cell.topLeft.y, cell.topRight.y, cell.bottomRight.y, cell.bottomLeft.y].map(y => y * height);
      const sourceX = Math.max(0, Math.floor(Math.min(...xs)));
      const sourceY = Math.max(0, Math.floor(Math.min(...ys)));
      const sourceWidth = Math.max(1, Math.min(width, Math.ceil(Math.max(...xs))) - sourceX);
      const sourceHeight = Math.max(1, Math.min(height, Math.ceil(Math.max(...ys))) - sourceY);
      context.drawImage(source, sourceX, sourceY, sourceWidth, sourceHeight, sourceX, sourceY, sourceWidth, sourceHeight);

      const { data } = context.getImageData(0, 0, size, size);
      const tileOffset = (row * 8 + col) * CHANNELS * channelSize;
      for (let index = 0; index < channelSize; index += 1) {
        const pixel = index * 4;
        tensor[tileOffset + index] = (data[pixel] / 255 - 0.5) / 0.25;
        tensor[tileOffset + channelSize + index] = (data[pixel + 1] / 255 - 0.5) / 0.25;
        tensor[tileOffset + 2 * channelSize + index] = (data[pixel + 2] / 255 - 0.5) / 0.25;
      }
    }
  }

  return tensor;
}
