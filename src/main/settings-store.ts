/**
 * Settings persistence using electron-store.
 * Simple JSON file under the Windows AppData folder.
 */

import Store from 'electron-store';
import { DEFAULT_SETTINGS, type AppSettings } from '../shared/types';

const store = new Store<AppSettings>({
  name: 'desktop-pet-settings',
  defaults: DEFAULT_SETTINGS,
});

export function getSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...store.store,
  };
}

export function setSettings(partial: Partial<AppSettings>): AppSettings {
  const current = getSettings();
  const next: AppSettings = {
    ...current,
    ...partial,
    // Deep merge hermes config
    hermes: { ...current.hermes, ...(partial.hermes ?? {}) },
  };
  store.store = next;
  return next;
}
