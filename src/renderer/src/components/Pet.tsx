/**
 * Pet component — lives inside the small pet window (80×80px).
 *
 * Uses a behavior FSM (pet-behavior.ts) for emergent behavior:
 * walks in bursts, idles, does actions (look, stretch, scratch, yawn),
 * and falls asleep when left alone.
 *
 * Movement: the pet asks the main process to move the native window
 * via IPC (pet:move). The sprite itself is CSS-drawn.
 *
 * Chat interaction: when chat is open, the FSM is paused and the pet
 * stays in calm idle. Clicking the pet opens the chat.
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
import ContextMenu, { type MenuItem } from './ContextMenu';

// Must match PET_W / PET_H in window.ts
const PET_W = 80;
const PET_H = 80;

export default function Pet() {
  // 'thinking' comes from main (Hermes response), the rest from FSM
  const [extState, setExtState] = useState<PetState>('idle');
  const [behavior, setBehavior] = useState<BehaviorState>(() => initialBehavior(1));
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 });
  const [paused, setPaused] = useState(false);

  // Position in screen coordinates
  const posRef = useRef({
    x: 500,
    y: 400,
    direction: 1 as 1 | -1,
  });

  // Track chat open state locally
  const chatOpenRef = useRef(false);
  const pausedRef = useRef(false);
  const menuOpenRef = useRef(false);
  const lastInteractionRef = useRef(performance.now());

  // Sync refs with state
  pausedRef.current = paused;
  menuOpenRef.current = menuOpen;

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

  // ── Listen for external state (thinking/talking from Hermes) ───
  useEffect(() => {
    const unsubState = window.pet.onStateChange((newState: PetState) => {
      setExtState(newState);
    });

    return () => unsubState();
  }, []);

  // ── Main loop: behavior + movement ─────────────────────────────
  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Sync direction
      posRef.current.direction = behavior.direction;

      // Determine what to do
      const isThinking = extState === 'thinking' || extState === 'talking';
      const isPaused = chatOpenRef.current || pausedRef.current || menuOpenRef.current;

      if (!isThinking && !isPaused) {
        // Run behavior FSM
        const ctx: BehaviorContext = {
          screenWidth: window.screen.width,
          petWidth: PET_W,
        };

        const next = behaviorTick(
          behavior,
          ctx,
          now,
          posRef.current.x,
          lastInteractionRef.current,
        );

        if (next !== behavior) {
          setBehavior(next);
        }

        // Move only if walking
        if (behavior.kind === 'walking') {
          const speed = 40; // px/sec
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

  // ── Click → open chat + pause movement ─────────────────────────
  const handleClick = useCallback(() => {
    lastInteractionRef.current = performance.now();
    chatOpenRef.current = true;
    // Force idle while chatting
    setBehavior((prev) => idleState(prev.direction));
    window.pet.openChat();
  }, []);

  // ── Listen for chat closed → resume movement ───────────────────
  useEffect(() => {
    const unsub = window.pet.onChatClosed(() => {
      chatOpenRef.current = false;
      lastInteractionRef.current = performance.now();
      // Resume walking after a short idle
      setBehavior((prev) => idleState(prev.direction));
    });
    return () => unsub();
  }, []);

  // ── Listen for wake-up signal (from tray / context menu) ───────
  useEffect(() => {
    const handler = () => {
      lastInteractionRef.current = performance.now();
      setPaused(false);
      setBehavior((prev) => idleState(prev.direction));
    };
    // Use the exposed IPC bridge
    const unsub = window.pet.onWakeUp?.(handler);
    return () => unsub?.();
  }, []);

  // ── Right-click → context menu ─────────────────────────────────
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuPos({ x: e.clientX, y: e.clientY });
    setMenuOpen(true);
  }, []);

  const handleMenuSelect = useCallback((id: string) => {
    switch (id) {
      case 'chat':
        chatOpenRef.current = true;
        setBehavior((prev) => idleState(prev.direction));
        window.pet.openChat();
        break;
      case 'toggle-pause':
        setPaused((p) => {
          const next = !p;
          if (!next) {
            // Resuming: reset interaction timer and start idle
            lastInteractionRef.current = performance.now();
            setBehavior((prev) => idleState(prev.direction));
          }
          return next;
        });
        break;
      case 'wake':
        lastInteractionRef.current = performance.now();
        setPaused(false);
        setBehavior((prev) => idleState(prev.direction));
        break;
      case 'settings':
        window.pet.openSettings();
        break;
      case 'quit':
        window.pet.quitApp();
        break;
    }
  }, []);

  // ── Determine sprite state for rendering ───────────────────────
  const spriteState = resolveSpriteState(extState, behavior, chatOpenRef.current);

  // Build menu items dynamically
  const menuItems: MenuItem[] = [
    { id: 'chat', label: 'Conversar', icon: '💬' },
    { type: 'separator' as const, id: 'sep1', label: '' },
    {
      id: 'toggle-pause',
      label: paused ? 'Retomar movimento' : 'Pausar movimento',
      icon: paused ? '▶' : '⏸',
      type: 'toggle' as const,
      checked: !paused,
    },
    { id: 'wake', label: 'Acordar pet', icon: '⏰', disabled: behavior.kind !== 'sleeping' },
    { type: 'separator' as const, id: 'sep2', label: '' },
    { id: 'settings', label: 'Configurações', icon: '⚙' },
    { type: 'separator' as const, id: 'sep3', label: '' },
    { id: 'quit', label: 'Sair', icon: '✕' },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        cursor: 'pointer',
        transform: `scaleX(${behavior.direction === -1 ? -1 : 1})`,
        transition: 'transform 0.15s ease',
      }}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      <PetSprite state={spriteState} behavior={behavior} />

      {menuOpen && (
        <ContextMenu
          items={menuItems}
          x={menuPos.x}
          y={menuPos.y}
          onSelect={handleMenuSelect}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
}

// ── Map FSM state to sprite visual state ──────────────────────────

interface SpriteState {
  kind: 'idle' | 'walking' | 'thinking' | 'talking' | 'sleeping';
  action?: string;
}

function resolveSpriteState(
  extState: PetState,
  behavior: BehaviorState,
  chatOpen: boolean,
): SpriteState {
  if (extState === 'thinking') return { kind: 'thinking' };
  if (extState === 'talking') return { kind: 'talking' };

  if (chatOpen) return { kind: 'idle' };

  switch (behavior.kind) {
    case 'walking':
      return { kind: 'walking' };
    case 'idle':
      return { kind: 'idle' };
    case 'action':
      return { kind: 'idle', action: behavior.action };
    case 'sleeping':
      return { kind: 'sleeping' };
    default:
      return { kind: 'idle' };
  }
}

// ── CSS-drawn sprite ──────────────────────────────────────────────

interface PetSpriteProps {
  state: SpriteState;
  behavior: BehaviorState;
}

function PetSprite({ state, behavior }: PetSpriteProps) {
  const isThinking = state.kind === 'thinking';
  const isSleeping = state.kind === 'sleeping';
  const isTalking = state.kind === 'talking';
  const isWalking = state.kind === 'walking';
  const isAction = behavior.kind === 'action';
  const actionType = behavior.action;

  // Choose main body animation
  const bodyAnim = isWalking
    ? 'pet-walk-bob 0.4s ease-in-out infinite'
    : isSleeping
      ? 'pet-breathe 3s ease-in-out infinite'
      : isThinking
        ? 'pet-think-pulse 0.8s ease-in-out infinite'
        : 'pet-idle-bob 2.5s ease-in-out infinite';

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* Body wrapper with animation */}
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          animation: bodyAnim,
        }}
      >
        {/* Body — rounded blob */}
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            left: '50%',
            transform: actionType === 'look' ? 'translateX(-50%) rotate(-5deg)' : 'translateX(-50%)',
            width: '52px',
            height: '44px',
            borderRadius: '50% 50% 45% 45%',
            background: 'linear-gradient(135deg, #6ee7b7 0%, #34d399 60%, #10b981 100%)',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4), inset -4px -4px 8px rgba(0,0,0,0.15)',
            border: '2px solid rgba(255,255,255,0.3)',
            transition: 'transform 0.3s ease',
          }}
        >
          {/* Eyes */}
          {isSleeping ? (
            <>
              <div style={{ ...eyeStyle, left: '11px', top: '10px' }}>
                <SleepingEye />
              </div>
              <div style={{ ...eyeStyle, right: '11px', top: '10px' }}>
                <SleepingEye />
              </div>
            </>
          ) : isThinking ? (
            <>
              {/* Looking up when thinking */}
              <div style={{ ...eyeStyle, left: '11px', top: '8px' }}>
                <Eye lookUp />
              </div>
              <div style={{ ...eyeStyle, right: '11px', top: '8px' }}>
                <Eye lookUp />
              </div>
            </>
          ) : (
            <>
              <div style={{ ...eyeStyle, left: '11px', top: '10px' }}>
                <Eye lookLeft={actionType === 'look' && behavior.direction === -1} />
              </div>
              <div style={{ ...eyeStyle, right: '11px', top: '10px' }}>
                <Eye lookLeft={actionType === 'look' && behavior.direction === -1} />
              </div>
            </>
          )}

          {/* Mouth */}
          {isTalking ? (
            <div style={talkingMouthStyle} />
          ) : isSleeping ? null : isAction && actionType === 'yawn' ? (
            <div style={yawnMouthStyle} />
          ) : (
            <div style={smileMouthStyle} />
          )}

          {/* Blush */}
          <div style={{ ...blushStyle, left: '4px' }} />
          <div style={{ ...blushStyle, right: '4px' }} />
        </div>

        {/* Action indicator: small emoji badges for actions */}
        {isAction && actionType && !isThinking && (
          <ActionBadge action={actionType} />
        )}
      </div>

      {/* Thought bubble when thinking */}
      {isThinking && (
        <div style={thinkBubbleStyle}>
          💭
        </div>
      )}

      {/* Z's when sleeping */}
      {isSleeping && (
        <div style={sleepZStyle}>z</div>
      )}

      {/* Shadow */}
      <div style={shadowStyle} />
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────

function ActionBadge({ action }: { action: string }) {
  const emoji: Record<string, string> = {
    look: '👀',
    stretch: '🤸',
    scratch: '🐾',
    yawn: '🥱',
    sit: '💨',
  };
  return (
    <div
      style={{
        position: 'absolute',
        top: '0',
        right: '0',
        width: '20px',
        height: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        opacity: 0.7,
        animation: 'pet-think-bounce 0.8s ease-in-out infinite',
      }}
    >
      {emoji[action] ?? '✨'}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────

const eyeStyle: React.CSSProperties = {
  position: 'absolute',
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  background: '#fff',
  overflow: 'hidden',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const blushStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '6px',
  width: '6px',
  height: '4px',
  borderRadius: '50%',
  background: 'rgba(244, 114, 182, 0.5)',
};

function Eye({ lookUp = false, lookLeft = false }: { lookUp?: boolean; lookLeft?: boolean }) {
  return (
    <div
      style={{
        width: '4px',
        height: '4px',
        borderRadius: '50%',
        background: '#1e293b',
        marginLeft: lookLeft ? '-2px' : '0',
        marginTop: lookUp ? '-2px' : '0',
      }}
    />
  );
}

function SleepingEye() {
  return (
    <div
      style={{
        width: '6px',
        height: '1.5px',
        borderRadius: '50%',
        background: '#1e293b',
      }}
    />
  );
}

const smileMouthStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '10px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '6px',
  height: '3px',
  borderRadius: '50%',
  background: '#064e3b',
};

const yawnMouthStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '8px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '8px',
  height: '10px',
  borderRadius: '50%',
  background: '#064e3b',
  animation: 'pet-yawn 1.5s ease-in-out',
};

const talkingMouthStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '8px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '8px',
  height: '6px',
  borderRadius: '0 0 50% 50%',
  background: '#064e3b',
  animation: 'pet-talk 0.2s ease-in-out infinite alternate',
};

const thinkBubbleStyle: React.CSSProperties = {
  position: 'absolute',
  top: '2px',
  right: '2px',
  width: '28px',
  height: '28px',
  borderRadius: '50%',
  background: 'rgba(255,255,255,0.95)',
  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '16px',
  animation: 'pet-think-bounce 0.6s ease-in-out infinite',
};

const sleepZStyle: React.CSSProperties = {
  position: 'absolute',
  top: '0',
  right: '8px',
  fontSize: '18px',
  fontWeight: 'bold',
  color: 'rgba(255,255,255,0.8)',
  textShadow: '0 1px 4px rgba(0,0,0,0.3)',
  animation: 'pet-z-float 2s ease-in-out infinite',
};

const shadowStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '2px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '44px',
  height: '8px',
  borderRadius: '50%',
  background: 'rgba(0,0,0,0.25)',
  filter: 'blur(3px)',
};
