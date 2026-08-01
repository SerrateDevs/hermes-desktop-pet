/**
 * System tray icon and context menu.
 */

import { Tray, Menu, nativeImage, app } from 'electron';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

let tray: Tray | null = null;

/**
 * 16x16 PNG — a simple semi-transparent green circle on transparent bg.
 * Generated at build time and embedded as base64 so there's always an icon
 * even in a fresh clone without any asset files.
 *
 * This is a pre-encoded transparent PNG with a small dot in the center.
 */
const TRAY_FALLBACK_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAQklEQVR4nO3OQQ0AIBADwYJ/' +
  'k4afIBpJYzJZf5/7u5MmTZIkSZIkSZIkSZIkSZIkSZIkSZIkSZIkSZIkSZIkSZLsL20AAO8wDw' +
  'AAAABJRU5ErkJggg==';

function resolveIcon(): Electron.NativeImage {
  const isWin = process.platform === 'win32';
  const fromScript = (() => {
    try {
      if (typeof __dirname === 'string' && __dirname) return __dirname;
    } catch {
      /* ignore */
    }
    return '';
  })();

  const base = [fromScript, process.cwd(), process.resourcesPath || ''];
  const exts = isWin ? ['ico', 'png'] : ['png', 'ico'];
  const offsets = [
    ['..', '..', 'resources'],
    ['..', 'resources'],
    ['resources'],
  ];

  for (const ext of exts) {
    for (const root of base) {
      if (!root) continue;
      for (const off of offsets) {
        const p = join(root, ...off, `icon.${ext}`);
        if (existsSync(p)) {
          const img = nativeImage.createFromPath(p);
          if (!img.isEmpty()) return img;
        }
      }
    }
  }

  // Fallback: base64 encoded PNG (16x16 transparent + green dot)
  return nativeImage.createFromBuffer(Buffer.from(TRAY_FALLBACK_BASE64, 'base64'));
}

export function createTray(
  onShowClick: () => void,
  onSettingsClick: () => void,
  onQuitClick: () => void,
): Tray {
  if (tray) return tray;

  const icon = resolveIcon();
  tray = new Tray(icon);
  tray.setToolTip('Desktop Pet');

  const menu = Menu.buildFromTemplate([
    { label: 'Show Pet', click: onShowClick },
    { type: 'separator' },
    { label: 'Settings...', click: onSettingsClick },
    { type: 'separator' },
    { label: 'Quit', click: onQuitClick },
  ]);
  tray.setContextMenu(menu);

  tray.on('click', onShowClick);

  return tray;
}

export function destroyTray(): void {
  tray?.destroy();
  tray = null;
}

// Keep app reference alive for the type checker — tray lifecycle is tied to app.
void app;
