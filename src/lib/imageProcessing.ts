import type { BackgroundSettings, RasterImage, ScaleFactor } from '../types';

export const IMAGE_LIMITS = {
  maxInputPixels: 12_000_000,
  maxOutputPixels: 24_000_000,
  maxDimension: 12_000,
} as const;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampChannel(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

export function validateDimensions(
  width: number,
  height: number,
  scale: ScaleFactor,
): string | null {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return 'Les dimensions de l’image sont invalides.';
  }

  if (width * height > IMAGE_LIMITS.maxInputPixels) {
    return 'L’image source dépasse la limite de 12 mégapixels.';
  }

  const outputWidth = width * scale;
  const outputHeight = height * scale;

  if (outputWidth > IMAGE_LIMITS.maxDimension || outputHeight > IMAGE_LIMITS.maxDimension) {
    return 'La résolution demandée dépasse la dimension maximale de 12 000 pixels.';
  }

  if (outputWidth * outputHeight > IMAGE_LIMITS.maxOutputPixels) {
    return 'La résolution demandée dépasse la limite de 24 mégapixels. Choisissez un facteur plus petit.';
  }

  return null;
}

export function getAutomaticScale(width: number, height: number): ScaleFactor {
  if (validateDimensions(width, height, 4) === null) {
    return 4;
  }

  if (validateDimensions(width, height, 2) === null) {
    return 2;
  }

  return 1;
}

export function removeWhiteBackground(
  image: RasterImage,
  settings: BackgroundSettings,
): RasterImage {
  const output = new Uint8ClampedArray(image.data);

  if (!settings.enabled) {
    return { data: output, width: image.width, height: image.height };
  }

  const tolerance = clamp01(settings.tolerance);
  const softness = clamp01(settings.softness);

  for (let index = 0; index < output.length; index += 4) {
    const sourceAlpha = output[index + 3];

    if (sourceAlpha === 0) {
      continue;
    }

    const red = output[index];
    const green = output[index + 1];
    const blue = output[index + 2];
    const rawAlpha = (255 - Math.min(red, green, blue)) / 255;

    if (rawAlpha <= tolerance) {
      output[index + 3] = 0;
      continue;
    }

    let transparency = rawAlpha;

    if (softness > 0 && rawAlpha < tolerance + softness) {
      const position = clamp01((rawAlpha - tolerance) / softness);
      const eased = position * position * (3 - 2 * position);
      transparency *= eased;
    }

    const nextAlpha = Math.round((sourceAlpha / 255) * transparency * 255);

    if (settings.preserveColors && nextAlpha > 0) {
      const whiteContribution = 255 * (1 - rawAlpha);
      output[index] = clampChannel((red - whiteContribution) / rawAlpha);
      output[index + 1] = clampChannel((green - whiteContribution) / rawAlpha);
      output[index + 2] = clampChannel((blue - whiteContribution) / rawAlpha);
    }

    output[index + 3] = nextAlpha;
  }

  return { data: output, width: image.width, height: image.height };
}
