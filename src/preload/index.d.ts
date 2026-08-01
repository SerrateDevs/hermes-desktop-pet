/**
 * Type declaration so the renderer sees `window.pet` as typed.
 * This file is included in tsconfig.web.json.
 */

import type { PetApi } from '../preload/index';

declare global {
  interface Window {
    pet: PetApi;
  }
}

export {};
