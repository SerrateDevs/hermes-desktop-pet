/**
 * Main process entry point.
 *
 * - Creates a transparent, always-on-top, full-screen window for the pet
 * - Sets up system tray
 * - Handles IPC for chat (calls Hermes API server) and settings
 * - Manages click-through state
 */

import { app, ipcMain, shell } from 'electron';
import { join } from 'node:path';
import {
  createPetWindow,
  getPetWindow,
  getChatWindow,
  createSettingsWindow,
  showChatWindow,
  closeChatWindow,
  movePetWindow,
} from './window';
import { createTray } from './tray';
import { chatCompletion, type ChatTurn } from './hermes-client';
import { getSettings, setSettings } from './settings-store';
import { setupPetContextMenu } from './pet-menu';
import {
  IPC,
  type SendMessagePayload,
  type MessageUpdatePayload,
  type PetState,
} from '../shared/types';

// Single-instance lock — prevent multiple pet instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let activeAbortController: AbortController | null = null;

app.whenReady().then(() => {
  // ── Create windows and tray ────────────────────────────────────

  createPetWindow();
  createTray(
    () => {
      const win = getPetWindow();
      if (win) {
        win.show();
        win.focus();
      }
    },
    () => createSettingsWindow(),
    () => app.quit(),
  );

  // ── IPC: Chat ──────────────────────────────────────────────────

  ipcMain.handle(IPC.SEND_MESSAGE, async (event, payload: SendMessagePayload) => {
    const settings = getSettings();
    const { hermes } = settings;

    if (!hermes.baseUrl) {
      return {
        id: cryptoRandomId(),
        done: true,
        error: 'Nenhuma URL do Hermes configurada. Abra Settings.',
      } satisfies MessageUpdatePayload;
    }

    // Build the message array for the OpenAI-compatible endpoint
    const messages: ChatTurn[] = [
      {
        role: 'system',
        content:
          'Você é um assistente desktop pet. Responda de forma útil e concisa. ' +
          'Você tem acesso a ferramentas (terminal, arquivos, web) através do Hermes Agent.',
      },
      ...payload.history,
      { role: 'user', content: payload.message },
    ];

    // Cancel any previous in-flight request
    if (activeAbortController) {
      activeAbortController.abort();
    }
    activeAbortController = new AbortController();

    const replyId = cryptoRandomId();

    // Notify renderer: pet enters "thinking" state
    broadcastToPet(IPC.ON_STATE_CHANGE, 'thinking' satisfies PetState);

    try {
      const assistantText = await chatCompletion(
        hermes,
        messages,
        activeAbortController.signal,
      );

      broadcastToChat(IPC.ON_MESSAGE, {
        id: replyId,
        content: assistantText,
        done: true,
      } satisfies MessageUpdatePayload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isAbort = err instanceof Error && err.name === 'AbortError';

      broadcastToChat(IPC.ON_MESSAGE, {
        id: replyId,
        done: true,
        error: isAbort ? 'Cancelado.' : msg,
      } satisfies MessageUpdatePayload);
    } finally {
      activeAbortController = null;
      broadcastToPet(IPC.ON_STATE_CHANGE, 'idle' satisfies PetState);
    }

    return { id: replyId, done: true };
  });

  // ── IPC: Settings ──────────────────────────────────────────────

  ipcMain.handle(IPC.GET_SETTINGS, () => getSettings());

  ipcMain.handle(IPC.SET_SETTINGS, (_event, settings) => setSettings(settings));

  // ── IPC: Pet / click-through ───────────────────────────────────

  ipcMain.on(IPC.SET_PET_STATE, (_event, state: PetState) => {
    const petWin = getPetWindow();
    if (petWin && !petWin.isDestroyed()) {
      petWin.webContents.send(IPC.ON_PET_STATE, state);
    }
  });

  // Renderer requests pet window move (for walking animation)
  ipcMain.on('pet:move', (_event, x: number, y: number) => {
    movePetWindow(x, y);
  });

  // Renderer requests chat open/close
  ipcMain.on('chat:open', () => showChatWindow());
  ipcMain.on('chat:close', () => closeChatWindow());

  // App lifecycle
  ipcMain.on('app:quit', () => app.quit());

  // Settings window request from renderer
  ipcMain.on('settings:open', () => createSettingsWindow());

  // Pet context menu (right-click)
  setupPetContextMenu();

  // Listen for menu actions dispatched to the renderer
  // (handled in renderer via 'pet:menuAction')

  // Wake up: forward to pet renderer so it exits sleeping state
  ipcMain.on('pet:wakeUp', () => {
    const petWin = getPetWindow();
    if (petWin && !petWin.isDestroyed()) {
      petWin.webContents.send('pet:wake');
    }
  });
});

// Tray app: don't quit when windows close. The pet window is always alive
// (hidden, not destroyed), so this typically doesn't fire — but if it does,
// we just do nothing instead of calling app.quit().
app.on('window-all-closed', () => {
  // Intentionally empty — app lives in the tray.
});

// On second instance, focus the existing pet window
app.on('second-instance', () => {
  const win = getPetWindow();
  if (win) {
    win.show();
    win.focus();
  }
});

// Open external links in default browser (for all web contents)
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
});

// ── Helpers ────────────────────────────────────────────────────────

function cryptoRandomId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Send an IPC message to the pet window's renderer */
function broadcastToPet(channel: string, data: unknown): void {
  const win = getPetWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, data);
  }
}

/** Send an IPC message to the chat window's renderer */
function broadcastToChat(channel: string, data: unknown): void {
  const win = getChatWindow();
  if (win && !win.isDestroyed() && win.isVisible()) {
    win.webContents.send(channel, data);
  }
}
