/**
 * Pet Behavior FSM (Finite State Machine)
 *
 * Gives the pet a sense of life — instead of mindlessly pacing back and
 * forth, the pet has emergent behavior: it walks in bursts, pauses to
 * look around, does little actions (stretch, yawn, sit), and falls
 * asleep if left alone.
 *
 * States:
 *
 *   walking ──► idle ──► (walk again | do an action | keep idling)
 *      ▲          │
 *      │          ├──► action (stretch, scratch, look around, yawn)
 *      │          │
 *      │          └──► sleeping (if idle too long without interaction)
 *      │                         │
 *      └─────────────────────────┘  (wake on interaction)
 *
 * When chat is open, the FSM is paused and the pet stays in a calm idle.
 */

export type BehaviorKind =
  | 'walking'
  | 'idle'
  | 'action'
  | 'sleeping';

export type ActionType = 'look' | 'stretch' | 'scratch' | 'yawn' | 'sit';

export interface BehaviorState {
  kind: BehaviorKind;
  direction: 1 | -1;
  /** Timestamp (ms) when this state started */
  startedAt: number;
  /** How long this state lasts before transitioning (ms) */
  duration: number;
  /** For 'action' states, which action to play */
  action?: ActionType;
}

export interface BehaviorContext {
  screenWidth: number;
  petWidth: number;
}

// ── Timing constants (ms) ────────────────────────────────────────

const WALK_MIN = 1500;
const WALK_MAX = 5000;
const IDLE_MIN = 1000;
const IDLE_MAX = 3500;
const ACTION_MIN = 1500;
const ACTION_MAX = 3000;
const SLEEP_AFTER_IDLE_MS = 60000; // fall asleep after 60s of inactivity
const ACTION_CHANCE = 0.30; // 30% chance to do an action after idling

// ── Helpers ──────────────────────────────────────────────────────

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function pickAction(): ActionType {
  const actions: ActionType[] = ['look', 'look', 'stretch', 'scratch', 'yawn', 'sit'];
  return actions[Math.floor(Math.random() * actions.length)];
}

// ── State factories ──────────────────────────────────────────────

export function initialBehavior(direction: 1 | -1 = 1): BehaviorState {
  return {
    kind: 'walking',
    direction,
    startedAt: performance.now(),
    duration: rand(WALK_MIN, WALK_MAX),
  };
}

export function idleState(direction: 1 | -1): BehaviorState {
  return {
    kind: 'idle',
    direction,
    startedAt: performance.now(),
    duration: rand(IDLE_MIN, IDLE_MAX),
  };
}

function walkingState(direction: 1 | -1, ctx: BehaviorContext, currentX: number): BehaviorState {
  // Sometimes turn around, especially if near a screen edge
  const nearEdge = currentX < 50 || currentX > ctx.screenWidth - ctx.petWidth - 50;
  let newDir = direction;
  if (nearEdge) {
    // Always turn away from edge
    newDir = currentX < 50 ? 1 : -1;
  } else if (Math.random() < 0.35) {
    // 35% chance to turn around mid-walk for variety
    newDir = (direction * -1) as 1 | -1;
  }

  return {
    kind: 'walking',
    direction: newDir,
    startedAt: performance.now(),
    duration: rand(WALK_MIN, WALK_MAX),
  };
}

function actionState(direction: 1 | -1): BehaviorState {
  return {
    kind: 'action',
    direction,
    startedAt: performance.now(),
    duration: rand(ACTION_MIN, ACTION_MAX),
    action: pickAction(),
  };
}

function sleepingState(direction: 1 | -1): BehaviorState {
  return {
    kind: 'sleeping',
    direction,
    startedAt: performance.now(),
    duration: Infinity, // sleeps until interaction
  };
}

// ── Transition logic ─────────────────────────────────────────────

/**
 * Given the current state, context, and current time, decide if we
 * should transition to a new state. Returns the same state if the
 * timer hasn't elapsed.
 *
 * @param lastInteractionAt - timestamp of last user interaction (click, etc)
 */
export function tick(
  state: BehaviorState,
  ctx: BehaviorContext,
  now: number,
  currentX: number,
  lastInteractionAt: number,
): BehaviorState {
  const elapsed = now - state.startedAt;

  // Sleeping: wake up if user interacted recently
  if (state.kind === 'sleeping') {
    if (now - lastInteractionAt < 2000) {
      return idleState(state.direction);
    }
    return state; // keep sleeping
  }

  // State timer hasn't elapsed yet — stay
  if (elapsed < state.duration) {
    return state;
  }

  // Timer elapsed — transition based on current state
  switch (state.kind) {
    case 'walking':
      // Finished walking → idle or action
      return idleState(state.direction);

    case 'idle': {
      // Check if user has been inactive long enough to sleep
      const idleTotalTime = now - lastInteractionAt;
      if (idleTotalTime > SLEEP_AFTER_IDLE_MS) {
        return sleepingState(state.direction);
      }
      // Otherwise: walk again, or do an action
      if (Math.random() < ACTION_CHANCE) {
        return actionState(state.direction);
      }
      return walkingState(state.direction, ctx, currentX);
    }

    case 'action':
      // Finished action → walk or idle
      return walkingState(state.direction, ctx, currentX);

    default:
      return state;
  }
}

/**
 * Get the visual animation name for the current behavior.
 * The Pet component uses this to pick which CSS animation to show.
 */
export function getAnimationName(state: BehaviorState): string {
  switch (state.kind) {
    case 'walking':
      return 'pet-walk-bob';
    case 'idle':
      return 'pet-idle-bob';
    case 'action':
      return `pet-action-${state.action}`;
    case 'sleeping':
      return 'pet-breathe';
  }
}
