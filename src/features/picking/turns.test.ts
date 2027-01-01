import { expect, it, vi } from 'vitest';
import type { Show } from '../../shows';
import { takeTurns, type Asking } from './turns';

const show: Show = { seconds: 10, draw: () => undefined, close: () => undefined };

function play(which: Show, { canShake = true, isShaken = false } = {}) {
  const phone = { isShaking: false, shakesOnce: false };
  const ask = vi.fn<(asking: Asking) => void>();
  const turns = takeTurns(which, { isShaken, canShake, isShaking: () => phone.isShaking, shakesOnce: () => phone.shakesOnce, ask });
  return { phone, turns, asked: () => ask.mock.calls.map(([asking]) => asking) };
}

it('holds a show with rounds before each one, until told that one shake is enough', () => {
  const { phone, turns, asked } = play({ ...show, rounds: [2, 4] });
  expect(turns.isHeld()).toBe(true);
  turns.go(true);
  turns.next(1, 0.1);
  expect(turns.isHeld()).toBe(false);
  turns.next(2, 0.1);
  expect(turns.isHeld()).toBe(true);
  turns.go(false);
  phone.shakesOnce = true;
  turns.next(4, 0.1);
  expect(turns.isHeld()).toBe(false);
  expect(asked()).toEqual(['start', null, 'again', null]);
});

it('moves the birds along only while the phone is shaken, and asks again some time after it stops', () => {
  const tree = { ...show, isWaiting: false };
  const { phone, turns, asked } = play(tree);
  expect(turns.next(0, 0.1)).toBeUndefined();
  expect(asked()).toEqual([]); // the birds are still flying in
  tree.isWaiting = true;
  turns.next(4, 0.1);
  expect(asked()).toEqual(['start']);
  phone.isShaking = true;
  expect(turns.next(5, 0.1)).toBe('by hand');
  phone.isShaking = false;
  expect(turns.next(6, 1)).toBeUndefined();
  expect(asked()).toEqual(['start', null]);
  turns.next(7, 1);
  expect(asked()).toEqual(['start', null, 'again']);
  turns.go(true);
  expect(turns.next(8, 1)).toBe('by hand');
  expect(turns.next(9, 1)).toBeUndefined();
  expect(turns.isHeld()).toBe(false);
});

it('plays by itself where nothing can be shaken, and after one shake if that is enough', () => {
  const tree = { ...show, isWaiting: true };
  expect(play(tree, { canShake: false }).turns.next(0, 0.1)).toBe('alone');
  const { phone, turns, asked } = play(tree);
  phone.shakesOnce = true;
  expect(turns.next(0, 0.1)).toBeUndefined();
  turns.go(false);
  expect(turns.next(1, 0.1)).toBe('alone');
  expect(asked()).toEqual(['start', null]);
});
