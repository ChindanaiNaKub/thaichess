const MAX_STORED_BYTES = 2_000_000;

const ATTEMPTS = [
  { dimension: 1920, quality: 0.82 },
  { dimension: 1600, quality: 0.74 },
  { dimension: 1280, quality: 0.68 },
  { dimension: 1024, quality: 0.6 },
] as const;

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image_load_failed'));
    image.src = source;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('image_read_failed'));
    reader.readAsDataURL(file);
  });
}

function drawScaled(image: HTMLImageElement, dimension: number, quality: number): string {
  const longestSide = Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height);
  const scale = longestSide > 0 ? Math.min(1, dimension / longestSide) : 1;
  const width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas_unavailable');
  context.drawImage(image, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Reads a picked background image, downscales it and re-encodes it so the
 * result stays small enough for localStorage.
 */
export async function readBackdropImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('unsupported_file');

  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);

  let smallest = '';
  for (const attempt of ATTEMPTS) {
    const encoded = drawScaled(image, attempt.dimension, attempt.quality);
    if (encoded.length <= MAX_STORED_BYTES) return encoded;
    smallest = encoded;
  }

  return smallest;
}
