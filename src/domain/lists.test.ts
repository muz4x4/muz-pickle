import { describe, expect, it } from 'vitest';
import { addItems, finishItem, itemsDone, itemsToDo, itemsToPickFrom, makeList, progressOf, putAllBack, renameItem } from './lists';
import { pickOne, randomIndex } from './chance';

const list = makeList(0, { name: 'Chores' }, ['Sweep', 'Mop', 'Dust']);
const id = (index: number) => list.items[index]?.id ?? '';

describe('a list', () => {
  it('turns pasted lines into items and leaves out blank ones', () => {
    expect(addItems(list, ' Iron \n\n Fold ').items.map((item) => item.text)).toEqual(['Sweep', 'Mop', 'Dust', 'Iron', 'Fold']);
  });
  it('ticks off a finished item, and can put it back', () => {
    const after = finishItem({ ...list, pickedId: id(1) }, id(1));
    expect(itemsDone(after).map((item) => item.text)).toEqual(['Mop']);
    expect(after.pickedId).toBeNull();
    expect(itemsToDo(putAllBack(after))).toHaveLength(3);
  });
  it('takes a finished item away when the list says so', () => {
    expect(finishItem({ ...list, keepsDone: false }, id(0)).items.map((item) => item.text)).toEqual(['Mop', 'Dust']);
  });
  it('counts finished items in its progress, even when they are taken off, until it starts afresh', () => {
    expect(progressOf(finishItem(list, id(0)))).toEqual({ left: 2, total: 3 });
    let short = finishItem({ ...list, keepsDone: false }, id(0));
    expect(progressOf(short)).toEqual({ left: 2, total: 3 });
    short = finishItem(finishItem(short, id(1)), id(2));
    expect(progressOf(short)).toEqual({ left: 0, total: 3 });
    expect(progressOf(addItems(short, 'Iron'))).toEqual({ left: 1, total: 1 });
  });
  it('removes an item whose words are cleared', () => {
    expect(renameItem(list, id(2), '  ').items).toHaveLength(2);
  });
});

describe('picking', () => {
  it('leaves out the item that was just turned down, unless it is the only one', () => {
    expect(itemsToPickFrom({ ...list, pickedId: id(0) }).map((item) => item.text)).toEqual(['Mop', 'Dust']);
    const one = makeList(0, {}, ['Sweep']);
    expect(itemsToPickFrom({ ...one, pickedId: one.items[0]?.id ?? null })).toHaveLength(1);
  });
  it('leaves out finished items', () => {
    expect(itemsToPickFrom(finishItem(list, id(0))).map((item) => item.text)).toEqual(['Mop', 'Dust']);
  });
  it('gives every item the same chance', () => {
    const counts = [0, 0, 0, 0, 0];
    for (let i = 0; i < 50_000; i++) {
      const index = randomIndex(5);
      counts[index] = (counts[index] ?? 0) + 1;
    }
    counts.forEach((count) => expect(Math.abs(count - 10_000)).toBeLessThan(500));
  });
  it('refuses to pick from nothing', () => {
    expect(() => pickOne([])).toThrow();
  });
});
