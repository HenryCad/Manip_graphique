export type ScaleFactor = 1 | 2 | 4;
export type ScaleMode = 'auto' | ScaleFactor;

export interface RasterImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface SourceImage extends RasterImage {
  name: string;
  size: number;
  type: string;
}

export interface BackgroundSettings {
  enabled: boolean;
  tolerance: number;
  softness: number;
  preserveColors: boolean;
}

export interface BackgroundWorkerRequest {
  id: number;
  image: RasterImage;
  settings: BackgroundSettings;
}

export type BackgroundWorkerResponse =
  | { id: number; type: 'success'; result: RasterImage }
  | { id: number; type: 'error'; error: string };
