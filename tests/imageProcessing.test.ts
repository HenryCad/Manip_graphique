import { describe, expect, it } from 'vitest';
import {
  getAutomaticScale,
  removeWhiteBackground,
  validateDimensions,
} from '../src/lib/imageProcessing';
import type { BackgroundSettings, RasterImage } from '../src/types';

const defaultSettings: BackgroundSettings = {
  enabled: true,
  tolerance: 0,
  softness: 0,
  preserveColors: true,
};

function makeImage(pixels: number[][]): RasterImage {
  return {
    data: new Uint8ClampedArray(pixels.flat()),
    width: pixels.length,
    height: 1,
  };
}

describe('removeWhiteBackground', () => {
  it('copie les pixels sans traitement lorsque la suppression est désactivée', () => {
    const source = makeImage([[255, 255, 255, 255]]);
    const result = removeWhiteBackground(source, {
      ...defaultSettings,
      enabled: false,
    });

    expect([...result.data]).toEqual([255, 255, 255, 255]);
    expect(result.data).not.toBe(source.data);
  });

  it('rend le blanc transparent et conserve le noir et les couleurs saturées', () => {
    const source = makeImage([
      [255, 255, 255, 255],
      [0, 0, 0, 255],
      [255, 0, 0, 255],
    ]);
    const result = removeWhiteBackground(source, defaultSettings);

    expect([...result.data]).toEqual([
      255, 255, 255, 0,
      0, 0, 0, 255,
      255, 0, 0, 255,
    ]);
  });

  it('supprime le bruit proche du blanc selon la tolérance', () => {
    const source = makeImage([[250, 250, 250, 255]]);
    const result = removeWhiteBackground(source, {
      ...defaultSettings,
      tolerance: 0.03,
      preserveColors: false,
    });

    expect(result.data[3]).toBe(0);
  });

  it('crée une transparence progressive avec la douceur', () => {
    const source = makeImage([[204, 204, 204, 255]]);
    const result = removeWhiteBackground(source, {
      ...defaultSettings,
      tolerance: 0.1,
      softness: 0.2,
      preserveColors: false,
    });

    expect(result.data[3]).toBe(26);
  });

  it('retire la contribution du blanc pour préserver les couleurs', () => {
    const source = makeImage([[255, 204, 204, 255]]);
    const result = removeWhiteBackground(source, defaultSettings);

    expect([...result.data]).toEqual([255, 0, 0, 51]);
  });

  it('multiplie la transparence existante sans modifier les pixels transparents', () => {
    const source = makeImage([
      [0, 0, 0, 128],
      [255, 255, 255, 128],
      [12, 34, 56, 0],
    ]);
    const result = removeWhiteBackground(source, defaultSettings);

    expect(result.data[3]).toBe(128);
    expect(result.data[7]).toBe(0);
    expect([...result.data.slice(8, 12)]).toEqual([12, 34, 56, 0]);
    expect(source.data[3]).toBe(128);
  });
});

describe('validateDimensions', () => {
  it('accepte une sortie de 24 mégapixels dans les limites', () => {
    expect(validateDimensions(1500, 1000, 4)).toBeNull();
  });

  it('refuse une sortie qui dépasse les mégapixels autorisés', () => {
    expect(validateDimensions(4000, 3000, 2)).toMatch(/24 mégapixels/);
  });

  it('refuse les dimensions invalides', () => {
    expect(validateDimensions(0, 100, 1)).toMatch(/invalides/);
  });
});

describe('getAutomaticScale', () => {
  it('choisit 4× pour une petite image', () => {
    expect(getAutomaticScale(800, 600)).toBe(4);
  });

  it('accepte la limite exacte de 24 mégapixels avec 4×', () => {
    expect(getAutomaticScale(1500, 1000)).toBe(4);
  });

  it('retombe sur 2× lorsque 4× dépasse la mémoire disponible', () => {
    expect(getAutomaticScale(2000, 1000)).toBe(2);
    expect(getAutomaticScale(3000, 2000)).toBe(2);
  });

  it('conserve la résolution originale lorsque aucun agrandissement ne respecte les limites', () => {
    expect(getAutomaticScale(4000, 3000)).toBe(1);
    expect(getAutomaticScale(12000, 100)).toBe(1);
  });
});
