import { afterEach, expect, it, vi } from 'vitest';
import { startApp } from './index';
import type { ListStore } from './listStore';
import { createUpdates } from './updates';

const saved = vi.fn<ListStore['saved']>();

vi.mock('../storage', () => ({ openListRepository: async () => ({}), readSettings: () => ({}), writeSettings: () => undefined }));
vi.mock('./listStore', () => ({ createListStore: () => ({ open: async () => undefined, saved, state: { get: () => ({}) } }) }));
vi.mock('./shaking', () => ({ createShaking: () => ({}) }));
vi.mock('./updates', () => ({ createUpdates: vi.fn(() => ({})) }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('saves the lists before each try at opening the page again, and tries again if it is still here', async () => {
  vi.useFakeTimers();
  const reload = vi.fn();
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('BroadcastChannel', vi.fn());
  let finishSaving: () => void = () => undefined;
  saved.mockImplementationOnce(() => new Promise((resolve) => { finishSaving = resolve; })).mockResolvedValue();

  await startApp('1.0.0');
  const reopen = vi.mocked(createUpdates).mock.calls[0]?.[2];
  reopen?.();
  await vi.advanceTimersByTimeAsync(1_000);
  expect(reload).not.toHaveBeenCalled();
  finishSaving();
  await vi.advanceTimersByTimeAsync(0);
  expect(reload).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(10_000);
  expect(saved).toHaveBeenCalledTimes(2);
  expect(reload).toHaveBeenCalledTimes(2);
});
