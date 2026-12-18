import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const packageJson = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
);
const mainPath = fileURLToPath(new URL('../desktop/main.cjs', import.meta.url));
const mainSource = readFileSync(mainPath, 'utf8');

describe('application Windows', () => {
  it('définit le point d’entrée Electron et les scripts de bureau', () => {
    expect(packageJson.main).toBe('desktop/main.cjs');
    expect(packageJson.scripts.desktop).toContain('electron .');
    expect(packageJson.scripts['dist:win']).toContain('electron-builder --win --x64');
  });

  it('crée les raccourcis sur le bureau et dans le menu Démarrer', () => {
    expect(packageJson.build.nsis).toMatchObject({
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'Clair',
    });
    expect(packageJson.build.win.icon).toBe('desktop/icon.ico');
  });

  it('isole le contenu web et charge uniquement les fichiers locaux', () => {
    expect(mainSource).toContain('contextIsolation: true');
    expect(mainSource).toContain('nodeIntegration: false');
    expect(mainSource).toContain('sandbox: true');
    expect(mainSource).toContain('loadFile');
    expect(mainSource).not.toContain('loadURL');
  });

  it('utilise une syntaxe JavaScript valide pour le processus principal', () => {
    expect(() => execFileSync(process.execPath, ['--check', mainPath])).not.toThrow();
  });
});
