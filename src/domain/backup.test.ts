import { describe, expect, it } from 'vitest';
import { makeBackup, openBackup } from './backup';
import { makeDemoLists } from './demoLists';
import { NewerLists, UnreadableLists } from './listFormat';
import { suggestPictures } from './pictures';

const now = new Date(2026, 0, 31, 9, 5);
const lists = makeDemoLists();
const { name, text } = makeBackup(lists, now);

/** A file from the first version. Keep it: old backups must always open. */
const VERSION_1 = `{"app":"muz-pickle","format":1,"madeAt":"2026-12-28T06:00:00.000Z","lists":[{"id":"a","name":"Chores","picture":"🧹",
"colour":"Berry","picker":"globe","keepsDone":true,"pickedId":"b","items":[{"id":"b","text":"Sweep","done":false}]}]}`;

describe('a backup file', () => {
  it('holds the date in its name and gives back the same lists', () => {
    expect(name).toBe('muz-pickle-2026-01-31-0905.json');
    expect(openBackup(text)).toEqual({ madeAt: now.getTime(), lists });
  });
  it('opens files from the first version', () => {
    expect(openBackup(VERSION_1).lists[0]?.items[0]?.text).toBe('Sweep');
  });
  it('gives a surprise in place of a picker it does not know', () => {
    expect(openBackup(VERSION_1.replace('"globe"', '"gone"')).lists[0]?.picker).toBe('surprise');
  });
  it('refuses half a file, another app’s file and a damaged item', () => {
    for (const bad of [text.slice(0, -40), text.replace('muz-pickle', 'other'), VERSION_1.replace('"text":"Sweep"', '"text":5'), 'null', '']) {
      expect(() => openBackup(bad)).toThrow(UnreadableLists);
    }
  });
  it('refuses a file from a newer version', () => {
    expect(() => openBackup(VERSION_1.replace('"format":1', '"format":2'))).toThrow(NewerLists);
  });
});

describe('suggested pictures', () => {
  it('suit the name and the items', () => {
    expect(suggestPictures({ name: 'Kitchen', items: [] })[0]).toBe('🍳');
    expect(suggestPictures({ name: '', items: makeDemoLists()[1]?.items ?? [] }).slice(0, 5)).toContain('🌳');
  });
});
