import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeList } from '../domain';
import { openListRepository, type ListRepository } from '../storage';
import { createListStore, type ListStore } from './listStore';

let databaseName: string;
let repository: ListRepository;
let store: ListStore;
let count = 0;

beforeEach(async () => {
  databaseName = `test-${++count}`;
  repository = await openListRepository(databaseName);
  store = createListStore(repository, () => 1000);
  await store.open('real');
});

const names = (from = store) => from.state.get().lists.map((list) => list.name);
const add = (name: string, to = store) => to.change((lists) => [...lists, makeList(0, { name })]);

/** The app closed and opened again. */
async function reopen(name: 'real' | 'demo' = 'real'): Promise<ListStore> {
  const again = createListStore(await openListRepository(databaseName));
  await again.open(name);
  return again;
}

describe('saved lists', () => {
  it('are there after the app is closed and opened', async () => {
    add('Chores');
    await store.saved();
    expect(names(await reopen())).toEqual(['Chores']);
  });
  it('can be undone and redone, and the result is what is saved', async () => {
    add('One');
    add('Two');
    store.undo();
    expect(names()).toEqual(['One']);
    store.redo();
    store.undo();
    await store.saved();
    expect(names(await reopen())).toEqual(['One']);
    expect(store.state.get()).toMatchObject({ canUndo: true, canRedo: true });
  });
  it('are not touched by the demo', async () => {
    add('Real');
    await store.open('demo');
    expect(names()).toEqual([]);
    add('Pretend');
    await store.saved();
    expect(names(await reopen())).toEqual(['Real']);
    expect(names(await reopen('demo'))).toEqual(['Pretend']);
  });
  it('are never saved over when they cannot be read', async () => {
    add('Chores');
    await store.saved();
    const raw = await openDB(databaseName);
    const damaged = { format: 1, revision: 1, lists: 'damaged', backup: {} };
    await raw.put('books', damaged, 'real');
    const again = await reopen();
    expect(again.state.get().trouble).toBe('unreadable');
    add('New', again);
    again.undo();
    await again.saved();
    expect(await raw.get('books', 'real')).toEqual(damaged);
  });
  it('from a newer version are left alone', async () => {
    const raw = await openDB(databaseName);
    await raw.put('books', { format: 99, revision: 1, lists: [], backup: {} }, 'real');
    expect((await reopen()).state.get().trouble).toBe('newer');
  });
  it('from another window win, and this window says so', async () => {
    const other = await reopen();
    add('Theirs', other);
    await other.saved();
    add('Mine');
    await store.saved();
    expect(names()).toEqual(['Theirs']);
    expect(store.state.get().trouble).toBe('changed-elsewhere');
    add('Mine again');
    await store.saved();
    expect(names(await reopen())).toEqual(['Theirs', 'Mine again']);
  });
  it('say so when a save fails, and clear the message once one works', async () => {
    const { save } = repository;
    repository.save = () => Promise.reject(new Error('full'));
    add('One');
    await store.saved();
    expect(store.state.get().trouble).toBe('not-saved');
    repository.save = save;
    add('Two');
    await store.saved();
    expect(store.state.get().trouble).toBeNull();
    expect(names(await reopen())).toEqual(['One', 'Two']);
  });
  it('remember that they need a backup', async () => {
    add('Chores');
    await store.saved();
    expect((await reopen()).state.get().backup.firstUnsavedChangeAt).toBe(1000);
    store.markBackedUp(1000);
    await store.saved();
    expect((await reopen()).state.get().backup).toMatchObject({ lastBackupAt: 1000, firstUnsavedChangeAt: null });
  });
});
