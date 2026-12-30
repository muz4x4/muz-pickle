import { existsSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { flap, loadBirdSounds, makeChorus, type BirdKind } from './birdCalls';
import { loadSounds, playSound } from './sound';

vi.mock('./sound', () => ({ loadSounds: vi.fn(async () => undefined), playSound: vi.fn(async () => undefined) }));
const played = () => vi.mocked(playSound).mock.calls.map(([name]) => name);

beforeEach(() => void vi.clearAllMocks());

it('has a recording of every sound', () => {
  void loadBirdSounds();
  for (const name of vi.mocked(loadSounds).mock.calls[0]?.[0] ?? []) expect(existsSync(`public/sounds/${name}.mp3`), name).toBe(true);
});

it('lets every kind in the tree call in its own voice, over chirping, and never two of a kind at once', () => {
  const { sing } = makeChorus();
  const perched: BirdKind[] = ['kookaburra', 'kookaburra', 'magpie', 'lorikeet'];
  const kookaburras: number[] = [];
  for (let time = 1; time < 13; time += 0.05) {
    const before = played().length;
    sing(perched, time);
    if (played().slice(before).includes('kookaburra')) kookaburras.push(time);
  }
  expect(new Set(played())).toEqual(new Set(['chirping', 'kookaburra', 'magpie', 'lorikeet']));
  expect(played().filter((name) => name === 'chirping')).toHaveLength(1);
  kookaburras.slice(1).forEach((time, index) => expect(time - (kookaburras[index] ?? 0)).toBeGreaterThan(5.3));
});

it('is silent when no bird has landed, apart from the chirping', () => {
  makeChorus().sing([], 1);
  expect(played()).toEqual(['chirping']);
});

it('flaps loudly, and a little less in a crowd', () => {
  flap(4);
  flap(60);
  const [few, many] = vi.mocked(playSound).mock.calls.map(([, options]) => options?.loudness ?? 0);
  expect(few).toBeGreaterThan(0.9);
  expect(many).toBe(0.6);
});
