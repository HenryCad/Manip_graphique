import type { RasterImage, ScaleFactor, SourceImage } from '../types';
import { validateDimensions } from './imageProcessing';

export const MAX_FILE_SIZE = 20 * 1024 * 1024;

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeFile(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      throw new Error('Impossible de décoder cette image. Vérifiez qu’elle est bien au format JPG ou PNG.');
    }
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;

  try {
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('Impossible de décoder cette image. Vérifiez qu’elle est bien au format JPG ou PNG.');
  }
}

export async function fileToSourceImage(file: File): Promise<SourceImage> {
  const validType = ['image/png', 'image/jpeg'].includes(file.type);
  const validExtension = /\.(png|jpe?g)$/i.test(file.name);

  if (!validType && !validExtension) {
    throw new Error('Format non pris en charge. Choisissez une image JPG ou PNG.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Le fichier dépasse la limite de 20 Mo.');
  }

  const decoded = await decodeFile(file);

  try {
    const dimensionError = validateDimensions(decoded.width, decoded.height, 1);

    if (dimensionError) {
      throw new Error(dimensionError);
    }

    const canvas = document.createElement('canvas');
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
      throw new Error('Votre navigateur ne permet pas de lire cette image.');
    }

    context.drawImage(decoded.source, 0, 0);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);

    return {
      data: imageData.data,
      width: canvas.width,
      height: canvas.height,
      name: file.name,
      size: file.size,
      type: file.type || 'image/*',
    };
  } finally {
    decoded.cleanup();
  }
}

export function rasterToCanvas(image: RasterImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Votre navigateur ne permet pas de créer le canvas de sortie.');
  }

  const pixels = new Uint8ClampedArray(image.data);
  context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
  return canvas;
}

export function resizeImage(image: RasterImage, scale: ScaleFactor): RasterImage {
  const dimensionError = validateDimensions(image.width, image.height, scale);

  if (dimensionError) {
    throw new Error(dimensionError);
  }

  if (scale === 1) {
    return {
      data: new Uint8ClampedArray(image.data),
      width: image.width,
      height: image.height,
    };
  }

  const sourceCanvas = rasterToCanvas(image);
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = image.width * scale;
  targetCanvas.height = image.height * scale;
  const context = targetCanvas.getContext('2d');

  if (!context) {
    throw new Error('Votre navigateur ne permet pas d’agrandir cette image.');
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(sourceCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
  const resized = context.getImageData(0, 0, targetCanvas.width, targetCanvas.height);

  return {
    data: resized.data,
    width: targetCanvas.width,
    height: targetCanvas.height,
  };
}

export async function exportPng(
  image: RasterImage,
  sourceName: string,
  scale: ScaleFactor,
): Promise<number> {
  const canvas = rasterToCanvas(image);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error('La création du PNG a échoué.'));
      }
    }, 'image/png');
  });

  const baseName = sourceName.replace(/\.[^.]+$/, '') || 'image';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}-transparent-${scale}x.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return blob.size;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} o`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}
