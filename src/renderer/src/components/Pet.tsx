/**
 * Pet component — lives inside the small pet window (80×80px).
 *
 * Uses a real pixel-art cat spritesheet (cat-sprite.png) with the
 * SpriteAnimator component for animation. Behavior is driven by the
 * same FSM (pet-behavior.ts).
 *
 * Interaction:
 *  - Left-click → opens chat
 *  - Right-click → native OS context menu
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import type { PetState } from '../../../shared/types';
import {
  initialBehavior,
  idleState,
  tick as behaviorTick,
  type BehaviorState,
  type BehaviorContext,
} from './pet-behavior';
import SpriteAnimator from './SpriteAnimator';
import { getAnimation, FRAME_W, FRAME_H, SCALE } from './cat-sprite-config';

// Display size = frame size * scale (32 * 2.5 = 80px)
const PET_W = FRAME_W * SCALE;
const PET_H = FRAME_H * SCALE;

export default function Pet() {
  const [extState, setExtState] = useState<PetState>('idle');
  const [behavior, setBehavior] = useState<BehaviorState>(() => initialBehavior(1));
  const [paused, setPaused] = useState(false);
  const [variantSeed, setVariantSeed] = useState(0);

  const posRef = useRef({
    x: 500,
    y: 400,
    direction: 1 as 1 | -1,
  });

  const chatOpenRef = useRef(false);
  const pausedRef = useRef(false);
  const lastInteractionRef = useRef(performance.now());

  pausedRef.current = paused;

  // Initialize position
  useEffect(() => {
    const screenWidth = window.screen.width;
    const screenHeight = window.screen.height;
    posRef.current = {
      x: Math.floor(screenWidth / 2 - PET_W / 2),
      y: screenHeight - PET_H - 40,
      direction: 1,
    };
  }, []);

  // ── Listen for external state ──────────────────────────────────
  useEffect(() => {
    const unsubState = window.pet.onStateChange((newState: PetState) => {
      setExtState(newState);
    });
    return () => unsubState();
  }, []);

  // ── Listen for native menu actions ─────────────────────────────
  useEffect(() => {
    const unsub = window.pet.onMenuAction((action: string) => {
      switch (action) {
        case 'pause':
          setPaused(true);
          break;
        case 'resume':
          setPaused(false);
          lastInteractionRef.current = performance.now();
          setBehavior((prev) => idleState(prev.direction));
          break;
        case 'wake':
          lastInteractionRef.current = performance.now();
          setPaused(false);
          setBehavior((prev) => idleState(prev.direction));
          break;
      }
    });
    return () => unsub();
  }, []);

  // ── Listen for chat closed ─────────────────────────────────────
  useEffect(() => {
    const unsub = window.pet.onChatClosed(() => {
      chatOpenRef.current = false;
      lastInteractionRef.current = performance.now();
      setBehavior((prev) => idleState(prev.direction));
    });
    return () => unsub();
  }, []);

  // ── Listen for wake-up signal ──────────────────────────────────
  useEffect(() => {
    const unsub = window.pet.onWakeUp?.(() => {
      lastInteractionRef.current = performance.now();
      setPaused(false);
      setBehavior((prev) => idleState(prev.direction));
    });
    return () => unsub?.();
  }, []);

  // ── Main loop: behavior + movement ─────────────────────────────
  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      posRef.current.direction = behavior.direction;

      const isThinking = extState === 'thinking' || extState === 'talking';
      const isPaused = chatOpenRef.current || pausedRef.current;

      if (!isThinking && !isPaused) {
        const ctx: BehaviorContext = {
          screenWidth: window.screen.width,
          petWidth: PET_W,
        };

        const prevKind = behavior.kind;
        const next = behaviorTick(
          behavior,
          ctx,
          now,
          posRef.current.x,
          lastInteractionRef.current,
        );

        if (next !== behavior) {
          // Roll a new variant seed when behavior changes
          if (next.kind !== prevKind) {
            setVariantSeed(Math.floor(Math.random() * 100));
          }
          setBehavior(next);
        }

        if (behavior.kind === 'walking') {
          const speed = 40;
          const dir = behavior.direction;
          let newX = posRef.current.x + dir * speed * dt;

          const screenWidth = window.screen.width;
          const margin = 20;
          if (newX > screenWidth - PET_W - margin) {
            newX = screenWidth - PET_W - margin;
          } else if (newX < margin) {
            newX = margin;
          }

          posRef.current.x = newX;
          window.pet.movePet(Math.round(newX), Math.round(posRef.current.y));
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [behavior, extState]);

  // ── Left-click → open chat ─────────────────────────────────────
  const handleClick = useCallback(() => {
    lastInteractionRef.current = performance.now();
    chatOpenRef.current = true;
    setBehavior((prev) => idleState(prev.direction));
    window.pet.openChat();
  }, []);

  // ── Right-click → native context menu ──────────────────────────
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.pet.showContextMenu();
  }, []);

  // ── Resolve animation ──────────────────────────────────────────
  const spriteKind = resolveSpriteKind(extState, behavior.kind, chatOpenRef.current);
  const anim = getAnimation(spriteKind, behavior.action, variantSeed);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        // Flip horizontally when walking left
        transform: `scaleX(${behavior.direction === -1 ? -1 : 1})`,
        transition: 'transform 0.15s ease',
      }}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      <SpriteAnimator
        src="/cat-sprite.png"
        anim={anim}
        frameWidth={FRAME_W}
        frameHeight={FRAME_H}
        scale={SCALE}
      />

      {/* Thought bubble overlay when thinking */}
      {spriteKind === 'thinking' && (
        <div
          style={{
            position: 'absolute',
            top: '2px',
            right: '2px',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.95)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            animation: 'pet-think-bounce 0.6s ease-in-out infinite',
          }}
        >
          💭
        </div>
      )}

      {/* Small shadow under the cat */}
      <div
        style={{
          position: 'absolute',
          bottom: '2px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: `${PET_W * 0.5}px`,
          height: '6px',
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.2)',
          filter: 'blur(3px)',
        }}
      />
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────

function resolveSpriteKind(
  extState: PetState,
  behaviorKind: string,
  chatOpen: boolean,
): 'walking' | 'idle' | 'action' | 'sleeping' | 'thinking' | 'talking' {
  if (extState === 'thinking') return 'thinking';
  if (extState === 'talking') return 'talking';
  if (chatOpen) return 'idle';

  switch (behaviorKind) {
    case 'walking':
      return 'walking';
    case 'idle':
      return 'idle';
    case 'action':
      return 'action';
    case 'sleeping':
      return 'sleeping';
    default:
      return 'idle';
  }
}
