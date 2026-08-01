/**
 * Native context menu for the pet.
 *
 * Uses Electron's Menu.popup() which renders an OS-native menu that
 * floats above everything — not clipped by the tiny 80x80 pet window.
 *
 * The renderer sends 'pet:showMenu' via IPC; main builds the menu,
 * shows it at cursor position, and dispatches the selected action.
 */

import { Menu, ipcMain } from 'electron';
import { showChatWindow, closeChatWindow, getPetWindow, createSettingsWindow } from './window';
import { app } from 'electron';
import { getSettings } from './settings-store';

let isPaused = false;

export function setupPetContextMenu(): void {
  ipcMain.on('pet:showMenu', (event) => {
    const petWin = getPetWindow();
    if (!petWin || petWin.isDestroyed()) return;

    // Check if pet is sleeping (we'd need renderer state for this,
    // but we can check if it's been a while since last interaction).
    // For simplicity, always show "Acordar" — harmless if already awake.

    const template: Electron.MenuItemConstructorOptions[] = [
      {
        label: 'Conversar',
        click: () => showChatWindow(),
      },
      { type: 'separator' },
      {
        label: isPaused ? '▶  Retomar movimento' : '⏸  Pausar movimento',
        click: () => {
          isPaused = !isPaused;
          petWin.webContents.send('pet:menuAction', isPaused ? 'pause' : 'resume');
        },
      },
      {
        label: '⏰  Acordar pet',
        click: () => {
          petWin.webContents.send('pet:menuAction', 'wake');
        },
      },
      { type: 'separator' },
      {
        label: '⚙  Configurações',
        click: () => createSettingsWindow(),
      },
      { type: 'separator' },
      {
        label: '✕  Sair',
        click: () => app.quit(),
      },
    ];

    const menu = Menu.buildFromTemplate(template);
    menu.popup({
      window: petWin,
      // Position is automatic (cursor position) when not specified
    });
  });
}
