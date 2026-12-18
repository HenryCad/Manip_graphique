import { useEffect, useRef, useState } from 'react';
import { ControlSlider } from './components/ControlSlider';
import { FileUpload } from './components/FileUpload';
import { Icon } from './components/Icon';
import { Preview } from './components/Preview';
import {
  exportPng,
  fileToSourceImage,
  formatBytes,
  resizeImage,
} from './lib/imageIO';
import { getAutomaticScale, validateDimensions } from './lib/imageProcessing';
import type {
  BackgroundSettings,
  BackgroundWorkerResponse,
  RasterImage,
  ScaleFactor,
  ScaleMode,
  SourceImage,
} from './types';

const DEFAULT_BACKGROUND: BackgroundSettings = {
  enabled: true,
  tolerance: 0.06,
  softness: 0.12,
  preserveColors: true,
};

const SCALE_OPTIONS: { value: ScaleMode; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 1, label: 'Original' },
  { value: 2, label: 'Recommandé' },
  { value: 4, label: 'Maximum' },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}

export default function App() {
  const [source, setSource] = useState<SourceImage | null>(null);
  const [settings, setSettings] = useState<BackgroundSettings>(DEFAULT_BACKGROUND);
  const [scaleMode, setScaleMode] = useState<ScaleMode>('auto');
  const scale: ScaleFactor = scaleMode === 'auto'
    ? source
      ? getAutomaticScale(source.width, source.height)
      : 2
    : scaleMode;
  const [transparentImage, setTransparentImage] = useState<RasterImage | null>(null);
  const [result, setResult] = useState<RasterImage | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadRequestRef = useRef(0);
  const workerRequestRef = useRef(0);

  async function handleFile(file: File) {
    const requestId = ++loadRequestRef.current;
    setIsReading(true);
    setError(null);
    setNotice(null);

    try {
      const nextSource = await fileToSourceImage(file);

      if (requestId !== loadRequestRef.current) {
        return;
      }

      setSource(nextSource);
      setTransparentImage(null);
      setResult(null);
      setSettings(DEFAULT_BACKGROUND);
      setScaleMode('auto');
    } catch (fileError) {
      if (requestId === loadRequestRef.current) {
        setError(errorMessage(fileError));
      }
    } finally {
      if (requestId === loadRequestRef.current) {
        setIsReading(false);
      }
    }
  }

  useEffect(() => {
    if (!source) {
      return;
    }

    let cancelled = false;
    let worker: Worker | null = null;
    setIsProcessing(true);
    setError(null);
    setNotice(null);

    const timer = window.setTimeout(() => {
      const requestId = ++workerRequestRef.current;
      worker = new Worker(new URL('./workers/background.worker.ts', import.meta.url), {
        type: 'module',
      });

      worker.onmessage = (event: MessageEvent<BackgroundWorkerResponse>) => {
        if (cancelled || requestId !== workerRequestRef.current) {
          return;
        }

        worker?.terminate();

        if (event.data.type === 'error') {
          setError(event.data.error);
          setTransparentImage(null);
          setResult(null);
          setIsProcessing(false);
          return;
        }

        setTransparentImage(event.data.result);
      };

      worker.onerror = (event) => {
        if (cancelled) {
          return;
        }

        worker?.terminate();
        setError(event.message || 'Le traitement de l’image a échoué.');
        setTransparentImage(null);
        setResult(null);
        setIsProcessing(false);
      };

      const pixels = source.data.slice();
      worker.postMessage(
        {
          id: requestId,
          image: {
            data: pixels,
            width: source.width,
            height: source.height,
          },
          settings,
        },
        [pixels.buffer],
      );
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [source, settings]);

  useEffect(() => {
    if (!transparentImage) {
      return;
    }

    let cancelled = false;
    const dimensionError = validateDimensions(
      transparentImage.width,
      transparentImage.height,
      scale,
    );

    if (dimensionError) {
      setError(dimensionError);
      setResult(null);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    const timer = window.setTimeout(() => {
      try {
        const resized = resizeImage(transparentImage, scale);

        if (!cancelled) {
          setResult(resized);
          setError(null);
          setIsProcessing(false);
        }
      } catch (resizeError) {
        if (!cancelled) {
          setError(errorMessage(resizeError));
          setResult(null);
          setIsProcessing(false);
        }
      }
    }, 40);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [transparentImage, scale]);

  function updateBackground<K extends keyof BackgroundSettings>(
    key: K,
    value: BackgroundSettings[K],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function resetSettings() {
    setSettings(DEFAULT_BACKGROUND);
    setScaleMode('auto');
    setError(null);
    setNotice(null);
  }

  async function handleExport() {
    if (!source || !result) {
      return;
    }

    setIsExporting(true);
    setError(null);
    setNotice(null);

    try {
      const size = await exportPng(result, source.name, scale);
      setNotice(`PNG exporté · ${formatBytes(size)}`);
    } catch (exportError) {
      setError(errorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  }

  const dimensionError = source
    ? validateDimensions(source.width, source.height, scale)
    : null;
  const canExport = Boolean(result && !isProcessing && !isExporting && !dimensionError);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" aria-label="Clair">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">clair</span>
          <span className="brand-divider" />
          <span className="brand-description">Studio d’image</span>
        </div>
        <div className="topbar-actions">
          <span className="local-badge">
            <Icon name="lock" size={14} />
            100 % local
          </span>
          <button
            className="button button-secondary button-small"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isReading}
          >
            <Icon name="image" size={17} />
            {source ? 'Nouvelle image' : 'Ouvrir une image'}
          </button>
        </div>
      </header>

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        accept="image/png,image/jpeg,.png,.jpg,.jpeg"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void handleFile(file);
          }
          event.target.value = '';
        }}
      />

      {error && (
        <div className="toast toast-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Fermer l’erreur">
            <Icon name="close" size={17} />
          </button>
        </div>
      )}

      {notice && (
        <div className="toast toast-success" role="status">
          <Icon name="check" size={18} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Fermer la notification">
            <Icon name="close" size={17} />
          </button>
        </div>
      )}

      {!source ? (
        <main className="landing">
          <section className="hero-copy">
            <p className="eyebrow"><span />Transparence & résolution</p>
            <h1>Le fond blanc s’efface.<br /><em>Votre image reste.</em></h1>
            <p className="hero-description">
              Créez des PNG transparents et agrandissez vos images sans les envoyer
              sur un serveur. Simple, précis, confidentiel.
            </p>
          </section>

          <FileUpload
            busy={isReading}
            onBrowse={() => fileInputRef.current?.click()}
            onFile={(file) => void handleFile(file)}
          />

          <section className="feature-grid" aria-label="Fonctionnalités">
            <article>
              <span className="feature-number">01</span>
              <div>
                <h2>Transparence réglable</h2>
                <p>Tolérance et contours doux pour un détourage net.</p>
              </div>
            </article>
            <article>
              <span className="feature-number">02</span>
              <div>
                <h2>Résolution automatique</h2>
                <p>Le mode Auto choisit le meilleur facteur 2× ou 4× pour votre image.</p>
              </div>
            </article>
            <article>
              <span className="feature-number">03</span>
              <div>
                <h2>Vos images restent à vous</h2>
                <p>Aucun envoi, aucun compte, aucun stockage en ligne.</p>
              </div>
            </article>
          </section>
        </main>
      ) : (
        <main className="workspace">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow"><span />ESPACE DE TRAVAIL</p>
              <h1>Réglez. Comparez. Exportez.</h1>
            </div>
            <button className="button button-quiet" type="button" onClick={resetSettings}>
              <Icon name="reset" size={17} />
              Réinitialiser
            </button>
          </div>

          <div className="workspace-grid">
            <aside className="panel controls-panel">
              <section className="source-summary">
                <span className="source-icon"><Icon name="file" size={22} /></span>
                <div className="source-meta">
                  <strong title={source.name}>{source.name}</strong>
                  <span>{source.width} × {source.height} px · {formatBytes(source.size)}</span>
                </div>
                <button type="button" onClick={() => fileInputRef.current?.click()}>
                  Remplacer
                </button>
              </section>

              <section className="control-section">
                <div className="section-heading">
                  <span className="step-number">01</span>
                  <div>
                    <h2>Fond blanc</h2>
                    <p>Rendre le blanc transparent</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={settings.enabled}
                      aria-label="Supprimer le fond blanc"
                      onChange={(event) => updateBackground('enabled', event.target.checked)}
                    />
                    <span />
                  </label>
                </div>

                <div className="background-controls">
                  <ControlSlider
                    id="tolerance"
                    label="Tolérance"
                    value={settings.tolerance * 100}
                    min={0}
                    max={30}
                    step={1}
                    displayValue={`${Math.round(settings.tolerance * 100)} %`}
                    hint="Absorbe les blancs légèrement grisés et le bruit JPG."
                    disabled={!settings.enabled}
                    onChange={(value) => updateBackground('tolerance', value / 100)}
                  />
                  <ControlSlider
                    id="softness"
                    label="Douceur des contours"
                    value={settings.softness * 100}
                    min={0}
                    max={30}
                    step={1}
                    displayValue={`${Math.round(settings.softness * 100)} %`}
                    hint="Adoucit la transition entre le fond et le sujet."
                    disabled={!settings.enabled}
                    onChange={(value) => updateBackground('softness', value / 100)}
                  />
                  <label className={`check-row${!settings.enabled ? ' is-disabled' : ''}`}>
                    <input
                      type="checkbox"
                      checked={settings.preserveColors}
                      disabled={!settings.enabled}
                      onChange={(event) => updateBackground('preserveColors', event.target.checked)}
                    />
                    <span className="custom-checkbox"><Icon name="check" size={14} /></span>
                    <span>
                      <strong>Préserver les couleurs</strong>
                      <small>Réduit les halos blancs autour du sujet.</small>
                    </span>
                  </label>
                </div>
              </section>

              <section className="control-section resolution-section">
                <div className="section-heading">
                  <span className="step-number">02</span>
                  <div>
                    <h2>Résolution</h2>
                    <p>Agrandir avec lissage haute qualité</p>
                  </div>
                </div>

                <div className="scale-options" role="group" aria-label="Facteur d’agrandissement">
                  {SCALE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={scaleMode === option.value ? 'is-active' : ''}
                      aria-pressed={scaleMode === option.value}
                      onClick={() => setScaleMode(option.value)}
                    >
                      <strong className={option.value === 'auto' ? 'auto-label' : ''}>
                        {option.value === 'auto' ? 'Auto' : `${option.value}×`}
                      </strong>
                      <span>{option.label}</span>
                    </button>
                  ))}
                </div>

                <div className="output-summary">
                  <Icon name="expand" size={20} />
                  <div>
                    <span>
                      {scaleMode === 'auto' ? `Dimensions de sortie · Auto ${scale}×` : 'Dimensions de sortie'}
                    </span>
                    <strong>{source.width * scale} × {source.height * scale} px</strong>
                  </div>
                </div>
                {scaleMode === 'auto' && (
                  <p className={`auto-scale-note${scale === 1 ? ' is-limit' : ''}`}>
                    {scale === 1
                      ? 'Limites atteintes : résolution originale conservée.'
                      : `Facteur ${scale}× choisi automatiquement pour cette image.`}
                  </p>
                )}
                {dimensionError && <p className="inline-error">{dimensionError}</p>}
              </section>

              <div className="export-section">
                <button
                  className="button button-primary export-button"
                  type="button"
                  disabled={!canExport}
                  onClick={() => void handleExport()}
                >
                  {isExporting ? <span className="spinner" /> : <Icon name="download" size={19} />}
                  {isExporting ? 'Création du PNG…' : 'Exporter en PNG'}
                </button>
                <p><Icon name="lock" size={13} /> Transparence conservée · aucun envoi</p>
              </div>
            </aside>

            <Preview
              source={source}
              result={result}
              processing={isProcessing}
              scale={scale}
              automatic={scaleMode === 'auto'}
            />
          </div>
        </main>
      )}

      <footer className="footer">
        <span><Icon name="shield" size={15} /> Traitement dans votre navigateur</span>
        <span>JPG · PNG · Export PNG transparent</span>
      </footer>
    </div>
  );
}
