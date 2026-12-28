import { createStore, type Store } from './store';

const HARD_ENOUGH = 16; // metres per second squared, about one and a half times gravity
const REST = 1500;

export interface Shaking {
  /** iPhones and iPads must be asked first, by a tap. Other devices just start sending movement. */
  state: Store<'unavailable' | 'must-ask' | 'ready'>;
  ask(): Promise<boolean>;
  onShake(listener: () => void): () => void;
}

type AskingMotionEvent = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };

export function createShaking(): Shaking {
  const motion = 'DeviceMotionEvent' in window ? (DeviceMotionEvent as AskingMotionEvent) : undefined;
  const state = createStore<'unavailable' | 'must-ask' | 'ready'>(motion?.requestPermission ? 'must-ask' : 'unavailable');
  const listeners = new Set<() => void>();
  let lastShake = 0;

  window.addEventListener('devicemotion', ({ acceleration }) => {
    // A computer without a motion sensor sends one empty reading.
    if (acceleration?.x == null) return;
    state.set('ready');
    if (Math.hypot(acceleration.x, acceleration.y ?? 0, acceleration.z ?? 0) < HARD_ENOUGH) return;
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
    onShake(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
