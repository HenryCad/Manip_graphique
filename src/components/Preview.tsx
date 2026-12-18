import { useEffect, useRef, useState } from 'react';
import type { RasterImage, ScaleFactor, SourceImage } from '../types';
import { Icon } from './Icon';

type PreviewMode = 'result' | 'original' | 'compare';

interface PreviewProps {
  source: SourceImage;
  result: RasterImage | null;
  processing: boolean;
  scale: ScaleFactor;
  automatic: boolean;
}

interface ImageCanvasProps {
  image: RasterImage;
  label: string;
  className?: string;
}

function ImageCanvas({ image, label, className = '' }: ImageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');

    if (context) {
      const pixels = new Uint8ClampedArray(image.data);
      context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
    }
  }, [image]);

  return <canvas ref={canvasRef} className={className} role="img" aria-label={label} />;
}

export function Preview({ source, result, processing, scale, automatic }: PreviewProps) {
  const [mode, setMode] = useState<PreviewMode>('result');
  const [compare, setCompare] = useState(50);

  useEffect(() => {
    setMode('result');
    setCompare(50);
  }, [source]);

  const displayedImage = mode === 'original' ? source : result;

  return (
    <section className="panel preview-panel" aria-label="Aperçu de l’image">
      <div className="preview-toolbar">
        <div className="preview-tabs" role="group" aria-label="Mode d’aperçu">
          <button
            type="button"
            className={mode === 'result' ? 'is-active' : ''}
            aria-pressed={mode === 'result'}
            onClick={() => setMode('result')}
            disabled={!result}
          >
            Résultat
          </button>
          <button
            type="button"
            className={mode === 'original' ? 'is-active' : ''}
            aria-pressed={mode === 'original'}
            onClick={() => setMode('original')}
          >
            Original
          </button>
          <button
            type="button"
            className={mode === 'compare' ? 'is-active' : ''}
            aria-pressed={mode === 'compare'}
            onClick={() => setMode('compare')}
            disabled={!result}
          >
            Comparer
          </button>
        </div>
        <span className="preview-scale">{automatic ? `Auto · ${scale}×` : `${scale}×`}</span>
      </div>

      <div className="preview-stage">
        {mode === 'original' && (
          <div className="canvas-stack">
            <ImageCanvas image={source} label="Image originale" />
          </div>
        )}

        {mode === 'result' && result && (
          <div className="canvas-stack">
            <ImageCanvas image={result} label="Image avec fond transparent" />
          </div>
        )}

        {mode === 'compare' && result && (
          <div className="canvas-stack compare-stack">
            <ImageCanvas image={result} label="Résultat à droite de la comparaison" />
            <div
              className="compare-original"
              style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }}
            >
              <ImageCanvas image={source} label="Original à gauche de la comparaison" className="compare-canvas" />
            </div>
            <div className="compare-line" style={{ left: `${compare}%` }}>
              <span />
            </div>
          </div>
        )}

        {!displayedImage && (
          <div className="preview-loading">
            <span className="spinner spinner-large" />
            <strong>Préparation de l’aperçu</strong>
            <span>Le traitement reste effectué sur votre appareil.</span>
          </div>
        )}

        {processing && displayedImage && (
          <div className="processing-badge" role="status">
            <span className="spinner" />
            Mise à jour…
          </div>
        )}
      </div>

      {mode === 'compare' && result && (
        <div className="compare-control">
          <span>Original</span>
          <input
            type="range"
            min="0"
            max="100"
            value={compare}
            aria-label="Position de la comparaison"
            onChange={(event) => setCompare(Number(event.target.value))}
          />
          <span>Résultat</span>
        </div>
      )}

      <div className="preview-footer">
        <span className="dimension-change">
          {source.width} × {source.height}
          <span aria-hidden="true">→</span>
          <strong>{result ? `${result.width} × ${result.height}` : '—'}</strong>
        </span>
        <span className="transparency-legend">
          <i aria-hidden="true" />
          Damier = transparence
        </span>
      </div>

      {result && (
        <div className="preview-ready">
          <Icon name="check" size={15} />
          Aperçu prêt
        </div>
      )}
    </section>
  );
}
