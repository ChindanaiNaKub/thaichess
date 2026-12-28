export const AVATAR_OUTPUT_SIZE = 256;
export const AVATAR_MAX_SOURCE_BYTES = 5 * 1024 * 1024;
export const AVATAR_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export type AvatarImageErrorCode = 'type' | 'size' | 'decode' | 'encode';

export class AvatarImageError extends Error {
  code: AvatarImageErrorCode;

  constructor(code: AvatarImageErrorCode) {
    super(code);
    this.name = 'AvatarImageError';
    this.code = code;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }
      reject(new AvatarImageError('decode'));
    };
    reader.onerror = () => reject(new AvatarImageError('decode'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new AvatarImageError('decode'));
    image.src = src;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      canvas.toBlob((jpegBlob) => {
        if (jpegBlob) {
          resolve(jpegBlob);
          return;
        }
        reject(new AvatarImageError('encode'));
      }, 'image/jpeg', 0.86);
    }, 'image/webp', 0.86);
  });
}

export async function createAvatarBlob(file: File): Promise<Blob> {
  if (!(AVATAR_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    throw new AvatarImageError('type');
  }

  if (file.size > AVATAR_MAX_SOURCE_BYTES) {
    throw new AvatarImageError('size');
  }

  const image = await loadImageElement(await readFileAsDataUrl(file));
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) {
    throw new AvatarImageError('decode');
  }

  const side = Math.min(width, height);
  const offsetX = Math.floor((width - side) / 2);
  const offsetY = Math.floor((height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_OUTPUT_SIZE;
  canvas.height = AVATAR_OUTPUT_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new AvatarImageError('encode');
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, offsetX, offsetY, side, side, 0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE);

  return encodeCanvas(canvas);
}
