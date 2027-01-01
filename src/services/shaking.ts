import { createStore, type Store } from './store';

const HARD_ENOUGH = 16; // metres per second squared, about one and a half times gravity
const REST = 1500;
/** Softer movement than that keeps a shake going, and it is over once there has been none for this long. */
const KEEPS_GOING = 9;
const STOPPED = 450;

export interface Shaking {
  /** iPhones and iPads must be asked first, by a tap. Other devices just start sending movement. */
  state: Store<'unavailable' | 'must-ask' | 'ready'>;
  ask(): Promise<boolean>;
  /** Whether it is being shaken at this moment. */
  isShaking(): boolean;
  onShake(listener: () => void): () => void;
}

type AskingMotionEvent = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };

export function createShaking(): Shaking {
  const motion = 'DeviceMotionEvent' in window ? (DeviceMotionEvent as AskingMotionEvent) : undefined;
  // Chrome can ask on a computer too, where there is nothing to shake.
  const isHeld = navigator.maxTouchPoints > 0;
  const state = createStore<'unavailable' | 'must-ask' | 'ready'>(isHeld && motion?.requestPermission ? 'must-ask' : 'unavailable');
  const listeners = new Set<() => void>();
  let lastShake = 0;
  let lastMoved = 0;

  window.addEventListener('devicemotion', ({ acceleration }) => {
    // A computer without a motion sensor sends one empty reading.
    if (acceleration?.x == null) return;
    state.set('ready');
    const force = Math.hypot(acceleration.x, acceleration.y ?? 0, acceleration.z ?? 0);
    if (force > KEEPS_GOING) lastMoved = Date.now();
    if (force < HARD_ENOUGH) return;
    if (Date.now() - lastShake < REST) return;
    lastShake = Date.now();
    listeners.forEach((listener) => listener());
  });

  return {
    state,
    async ask() {
      try {
        return (await motion?.requestPermission?.()) === 'granted';
      } catch {
        return false;
      }
    },
    isShaking: () => Date.now() - lastMoved < STOPPED,
    onShake(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
