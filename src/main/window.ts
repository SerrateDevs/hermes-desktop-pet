/**
 * Main process window management.
 *
 * STRATEGY: Small moving window (not fullscreen).
 *
 * Instead of a giant transparent fullscreen window (which causes
 * performance issues with mouse event forwarding), we use a small
 * window sized to the pet sprite (e.g. 64×64). The main process moves
 * this window across the screen to animate the pet walking.
 *
 * When the chat opens, we create a separate chat window next to the pet.
 *
 * Benefits:
 *  - No fullscreen transparent overlay = no performance hit
 *  - Click-through is trivial: the small window is the pet, period
 *  - setIgnoreMouseEvents not needed at all in normal operation
 */

import { app, BrowserWindow, screen, shell } from 'electron';
import { join } from 'node:path';

const isDev = !app.isPackaged;

// Pet window dimensions — must match FRAME_W * SCALE in cat-sprite-config.ts
const PET_W = 80;
const PET_H = 80;

let petWindow: BrowserWindow | null = null;
let chatWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;

// ── Pet window ────────────────────────────────────────────────────

export function createPetWindow(): BrowserWindow {
  if (petWindow && !petWindow.isDestroyed()) {
    return petWindow;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  petWindow = new BrowserWindow({
    x: Math.floor(width / 2 - PET_W / 2),
    y: height - PET_H,
    width: PET_W,
    height: PET_H,
    show: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    // Core transparent window flags
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: 'Desktop Pet',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  petWindow.on('ready-to-show', () => {
    petWindow?.show();
    if (isDev) {
      petWindow?.webContents.openDevTools({ mode: 'undocked' });
    }
  });

  // Log renderer console to terminal
  petWindow.webContents.on('console-message', (_e, level, message) => {
    const tag = ['LOG', 'WARN', 'ERROR'][level] ?? 'LOG';
    console.log(`[pet-renderer:${tag}] ${message}`);
  });

  petWindow.webContents.on('render-process-gone', (_e, details) => {
    console.error('[pet-renderer:GONE]', details);
  });

  petWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    petWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    petWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  return petWindow;
}

/**
 * Move the pet window to a new position.
 * Called from the renderer via IPC to animate the pet walking.
 */
export function movePetWindow(x: number, y: number): void {
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.setPosition(Math.round(x), Math.round(y));
  }
}

/**
 * Resize the pet window (useful if sprite size changes).
 */
export function resizePetWindow(w: number, h: number): void {
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.setSize(w, h);
  }
}

// ── Chat window ───────────────────────────────────────────────────

export function createChatWindow(): BrowserWindow {
  if (chatWindow && !chatWindow.isDestroyed()) {
    return chatWindow;
  }

  // Position chat above the pet
  const petBounds = petWindow?.getNormalBounds();
  const petX = petBounds?.x ?? 100;
  const petY = petBounds?.y ?? 600;

  const chatX = Math.max(0, petX - 130); // center chat above pet
  const chatY = Math.max(0, petY - 460);

  chatWindow = new BrowserWindow({
    x: chatX,
    y: chatY,
    width: 340,
    height: 420,
    show: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: 'Desktop Pet — Chat',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  chatWindow.on('ready-to-show', () => {
    chatWindow?.show();
  });

  chatWindow.on('blur', () => {
    // Auto-close chat when user clicks elsewhere
    closeChatWindow();
  });

  chatWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    chatWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/#/chat`);
  } else {
    chatWindow.loadFile(join(__dirname, '../renderer/index.html'), {
      hash: 'chat',
    });
  }

  return chatWindow;
}

export function showChatWindow(): void {
  if (!chatWindow || chatWindow.isDestroyed()) {
    createChatWindow();
    return;
  }
  chatWindow.show();
  chatWindow.focus();
}

export function closeChatWindow(): void {
  if (chatWindow && !chatWindow.isDestroyed()) {
    chatWindow.hide();
  }
  // Notify pet renderer that chat closed
  petWindow?.webContents.send('chat:closed');
}

// ── Settings window ───────────────────────────────────────────────

export function createSettingsWindow(): BrowserWindow {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return settingsWindow;
  }

  settingsWindow = new BrowserWindow({
    width: 520,
    height: 560,
    show: false,
    frame: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    title: 'Desktop Pet — Settings',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  settingsWindow.on('ready-to-show', () => {
    settingsWindow?.show();
  });

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    settingsWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/#/settings`);
  } else {
    settingsWindow.loadFile(join(__dirname, '../renderer/index.html'), {
      hash: 'settings',
    });
  }

  return settingsWindow;
}

// ── Getters ───────────────────────────────────────────────────────

export function getPetWindow(): BrowserWindow | null {
  return petWindow;
}

export function getChatWindow(): BrowserWindow | null {
  return chatWindow;
}

export function getSettingsWindow(): BrowserWindow | null {
  return settingsWindow;
}
