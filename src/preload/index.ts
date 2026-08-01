/**
 * Preload script — secure bridge between main and renderer.
 *
 * Exposes a minimal, typed API via contextBridge. The renderer never
 * touches Node APIs directly; everything goes through here.
 */

import { contextBridge, ipcRenderer } from 'electron';
import {
  IPC,
  type AppSettings,
  type SendMessagePayload,
  type MessageUpdatePayload,
  type PetState,
} from '../shared/types';

const api = {
  // ── Chat ──────────────────────────────────────────────────────
  sendMessage: (payload: SendMessagePayload) =>
    ipcRenderer.invoke(IPC.SEND_MESSAGE, payload),

  /**
   * Listen for message updates (assistant reply, errors).
   * Only relevant in the chat window.
   */
  onMessageUpdate: (callback: (update: MessageUpdatePayload) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, update: MessageUpdatePayload) =>
      callback(update);
    ipcRenderer.on(IPC.ON_MESSAGE, handler);
    return () => ipcRenderer.removeListener(IPC.ON_MESSAGE, handler);
  },

  /**
   * Listen for pet state changes (thinking, idle, etc).
   * Used by both pet and chat windows.
   */
  onStateChange: (callback: (state: PetState) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: PetState) =>
      callback(state);
    ipcRenderer.on(IPC.ON_STATE_CHANGE, handler);
    return () => ipcRenderer.removeListener(IPC.ON_STATE_CHANGE, handler);
  },

  /** Open the chat window */
  openChat: () => ipcRenderer.send('chat:open'),
  /** Close the chat window */
  closeChat: () => ipcRenderer.send('chat:close'),
  /** Open the settings window */
  openSettings: () => ipcRenderer.send('settings:open'),

  /**
   * Called when chat window is closed externally (blur).
   * Only listened in the pet window.
   */
  onChatClosed: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('chat:closed', handler);
    return () => ipcRenderer.removeListener('chat:closed', handler);
  },

  /**
   * Called when the pet should wake up (from tray menu, etc).
   */
  onWakeUp: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('pet:wake', handler);
    return () => ipcRenderer.removeListener('pet:wake', handler);
  },

  /** Show the native context menu (right-click) */
  showContextMenu: () => ipcRenderer.send('pet:showMenu'),

  /**
   * Called when a native menu action is dispatched to the renderer
   * (e.g. 'pause', 'resume', 'wake').
   */
  onMenuAction: (callback: (action: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, action: string) => callback(action);
    ipcRenderer.on('pet:menuAction', handler);
    return () => ipcRenderer.removeListener('pet:menuAction', handler);
  },

  // ── Settings ──────────────────────────────────────────────────
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke(IPC.GET_SETTINGS),
  setSettings: (settings: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke(IPC.SET_SETTINGS, settings),

  // ── Movement & app control ────────────────────────────────────
  /** Move the pet window to screen coordinates (x, y) */
  movePet: (x: number, y: number) => ipcRenderer.send('pet:move', x, y),
  /** Quit the entire application */
  quitApp: () => ipcRenderer.send('app:quit'),
  /** Restart the behavior cycle (wake up, start walking) */
  wakeUp: () => ipcRenderer.send('pet:wakeUp'),

  // ── Pet state (cross-window) ──────────────────────────────────
  setPetState: (state: PetState) => ipcRenderer.send(IPC.SET_PET_STATE, state),
  onPetState: (callback: (state: PetState) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: PetState) =>
      callback(state);
    ipcRenderer.on(IPC.ON_PET_STATE, handler);
    return () => ipcRenderer.removeListener(IPC.ON_PET_STATE, handler);
  },
};

export type PetApi = typeof api;

contextBridge.exposeInMainWorld('pet', api);
