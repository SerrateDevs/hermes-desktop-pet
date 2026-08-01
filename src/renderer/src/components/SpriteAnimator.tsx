/**
 * Sprite animation system — plays spritesheet animations.
 *
 * Uses CSS background-position to step through frames in a PNG spritesheet.
 * Each "animation" maps to a row in the sheet with its own frame count and FPS.
 *
 * Usage:
 *   <SpriteAnimator
 *     src="/cat-sprite.png"
 *     anim="walk"
 *     frameWidth={32}
 *     frameHeight={32}
 *     scale={2.5}
 *   />
 */

import { useEffect, useRef, useState } from 'react';
import type { SpriteAnimConfig } from '../../../shared/types';

export interface SpriteAnimatorProps {
  /** Path to the spritesheet image */
  src: string;
  /** Animation config */
  anim: SpriteAnimConfig | null;
  /** Pixel width of a single frame in the spritesheet */
  frameWidth: number;
  /** Pixel height of a single frame */
  frameHeight: number;
  /** Scale multiplier (e.g. 2 = 2x zoom, preserves pixel art crispness) */
  scale: number;
}

export default function SpriteAnimator({
  src,
  anim,
  frameWidth,
  frameHeight,
  scale,
}: SpriteAnimatorProps) {
  const [currentFrame, setCurrentFrame] = useState(0);
  const frameRef = useRef(0);
  const animRef = useRef(anim);

  animRef.current = anim;

  useEffect(() => {
    if (!anim) return;

    frameRef.current = 0;
    setCurrentFrame(0);

    const frameDuration = 1000 / anim.fps;
    let elapsed = 0;
    let rafId: number;
    let lastTime = performance.now();
    let finished = false;

    const tick = (now: number) => {
      const current = animRef.current;
      if (!current) return;

      elapsed += now - lastTime;
      lastTime = now;

      if (elapsed >= frameDuration) {
        elapsed = 0;
        frameRef.current += 1;

        if (frameRef.current >= current.frames) {
          if (current.loop === false) {
            if (!finished) {
              finished = true;
              current.onComplete?.();
            }
            // Hold on last frame
            frameRef.current = current.frames - 1;
          } else {
            frameRef.current = 0;
          }
        }

        setCurrentFrame(frameRef.current);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [anim?.row, anim?.frames, anim?.fps, anim?.loop]);

  if (!anim) return null;

  const displayW = frameWidth * scale;
  const displayH = frameHeight * scale;
  // The sheet is 8 columns wide; total width must scale up too
  const sheetW = frameWidth * 8 * scale;
  const sheetH = frameHeight * 10 * scale; // 10 rows

  return (
    <div
      style={{
        width: `${displayW}px`,
        height: `${displayH}px`,
        backgroundImage: `url(${src})`,
        backgroundRepeat: 'no-repeat',
        // Step through the sheet: negative offsets scaled to match display size
        backgroundPosition: `-${currentFrame * frameWidth * scale}px -${anim.row * frameHeight * scale}px`,
        backgroundSize: `${sheetW}px ${sheetH}px`,
        imageRendering: 'pixelated',
        transform: 'translateZ(0)',
      }}
    />
  );
}
