/**
 * Shared types between main process, preload, and renderer.
 * Importable from all three Electron contexts.
 */

/** Pet animation states shown by the sprite */
export type PetState = 'idle' | 'walking' | 'thinking' | 'talking' | 'sleeping';

/** A single chat message in the conversation */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  /** True while waiting for Hermes to respond */
  pending?: boolean;
  /** Error text if the request failed */
  error?: string;
}

/** Hermes API Server connection settings */
export interface HermesConfig {
  /** Base URL, e.g. http://127.0.0.1:8642 */
  baseUrl: string;
  /** Bearer API key */
  apiKey: string;
  /** Model name (always "hermes-agent" for the API server) */
  model: string;
}

/** App-wide settings persisted to disk */
export interface AppSettings {
  hermes: HermesConfig;
  /** Pet movement speed in px/sec */
  petSpeed: number;
  /** Seconds of inactivity before pet starts sleeping */
  idleTimeout: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  hermes: {
    baseUrl: 'http://127.0.0.1:8642',
    apiKey: '',
    model: 'hermes-agent',
  },
  petSpeed: 30,
  idleTimeout: 60,
};

// ── IPC channel names ──────────────────────────────────────────────

export const IPC = {
  // Chat
  SEND_MESSAGE: 'chat:sendMessage',
  ON_MESSAGE: 'chat:onMessage',
  ON_STATE_CHANGE: 'chat:onStateChange',
  // Settings
  GET_SETTINGS: 'settings:get',
  SET_SETTINGS: 'settings:set',
  // Pet
  SET_PET_STATE: 'pet:setState',
  ON_PET_STATE: 'pet:onState',
} as const;

// ── IPC payload types ─────────────────────────────────────────────

export interface SendMessagePayload {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
}

export interface MessageUpdatePayload {
  id: string;
  content?: string;
  done: boolean;
  error?: string;
}

// ── Sprite animation ──────────────────────────────────────────────

export interface SpriteAnimConfig {
  /** Row index in the spritesheet (0 = top row) */
  row: number;
  /** Number of frames in this row */
  frames: number;
  /** Playback speed in frames per second */
  fps: number;
  /** Whether the animation should loop */
  loop?: boolean;
  /** Called once when a non-looping animation finishes */
  onComplete?: () => void;
}
