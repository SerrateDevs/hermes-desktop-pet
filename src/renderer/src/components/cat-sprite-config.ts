/**
 * Cat spritesheet configuration.
 *
 * Sheet: cat-sprite.png (256x320px, 32x32 frames, 8 columns x 10 rows)
 * Source: https://elthen.itch.io/2d-pixel-art-cat-sprites
 *
 * Row layout (verified by pixel inspection):
 *   0: idle 1     (4 frames) — sitting, blinking, tail wag
 *   1: idle 2     (4 frames) — subtle body shift
 *   2: clean 1    (4 frames) — grooming, head down/up
 *   3: clean 2    (4 frames) — grooming variant
 *   4: movement 1 (8 frames) — walk cycle, facing right
 *   5: movement 2 (8 frames) — walk variant, facing right
 *   6: sleep      (4 frames) — lying down, breathing
 *   7: paw        (6 frames) — pawing/swiping action
 *   8: jump       (7 frames) — jump/leap sequence
 *   9: scared     (8 frames) — startled reaction
 */

import type { SpriteAnimConfig } from '../../../shared/types';

// Base frame dimensions
export const FRAME_W = 32;
export const FRAME_H = 32;

// Display scale — 32px is tiny on a 4K monitor. 2.5x = 80px display.
export const SCALE = 2.5;

// ── Animation configs ────────────────────────────────────────────

const idle1: SpriteAnimConfig = { row: 0, frames: 4, fps: 3, loop: true };
const idle2: SpriteAnimConfig = { row: 1, frames: 4, fps: 3, loop: true };
const clean1: SpriteAnimConfig = { row: 2, frames: 4, fps: 6, loop: true };
const clean2: SpriteAnimConfig = { row: 3, frames: 4, fps: 6, loop: true };
const walk1: SpriteAnimConfig = { row: 4, frames: 8, fps: 8, loop: true };
const walk2: SpriteAnimConfig = { row: 5, frames: 8, fps: 8, loop: true };
const sleep: SpriteAnimConfig = { row: 6, frames: 4, fps: 2, loop: true };
const paw: SpriteAnimConfig = { row: 7, frames: 6, fps: 6, loop: false };
const jump: SpriteAnimConfig = { row: 8, frames: 7, fps: 8, loop: false };
const scared: SpriteAnimConfig = { row: 9, frames: 8, fps: 6, loop: false };

/**
 * Get the appropriate animation config for the current behavior state.
 *
 * Mapping:
 *  - walking  → walk1 or walk2 (alternates randomly)
 *  - idle     → idle1 or idle2 (alternates randomly)
 *  - action   → maps to clean/paw/jump/scared based on action type
 *  - sleeping → sleep
 *  - thinking → idle2 (with thought bubble overlay)
 *  - talking  → clean1 (mouth-ish movement)
 */
export function getAnimation(
  kind: 'walking' | 'idle' | 'action' | 'sleeping' | 'thinking' | 'talking',
  actionType?: string,
  variantSeed = 0,
): SpriteAnimConfig {
  switch (kind) {
    case 'walking':
      return variantSeed % 2 === 0 ? walk1 : walk2;

    case 'idle':
      return variantSeed % 2 === 0 ? idle1 : idle2;

    case 'sleeping':
      return sleep;

    case 'thinking':
      return idle2;

    case 'talking':
      return clean1;

    case 'action': {
      switch (actionType) {
        case 'look':
          return idle2;
        case 'stretch':
          return clean2;
        case 'scratch':
          return paw;
        case 'yawn':
          return clean1;
        case 'sit':
          return idle1;
        default:
          return idle1;
      }
    }

    default:
      return idle1;
  }
}

// ── Scared animation — triggered when clicking the pet while sleeping ──
export const SCARED_ANIM = scared;
export const JUMP_ANIM = jump;
