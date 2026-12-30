// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import type { ListState } from './listStore';
import { whatHolds } from './resting';

const held = (change: Partial<ListState> = {}) => whatHolds({ name: 'real', trouble: null, canUndo: false, canRedo: false, ...change } as ListState);

beforeEach(() => void (document.body.innerHTML = ''));

it('is held by nothing on a quiet screen, or by lists that need a newer version', () => {
  document.body.innerHTML = '<input value=""><textarea>Sweep</textarea>';
  expect(held()).toBeNull();
  expect(held({ trouble: 'newer' })).toBeNull();
});

it.each([
  [{ canUndo: true }, 'undo'], [{ canRedo: true }, 'undo'], [{ trouble: 'not-saved' }, 'unsaved'], [{ trouble: 'changed-elsewhere' }, 'moment'], [{ name: 'demo' }, 'moment'],
] as const)('is held by %o', (change, hold) => expect(held(change)).toBe(hold));

it('is held by words not added yet, and by a box being typed in', () => {
  document.body.innerHTML = '<input value="Dust">';
  expect(held()).toBe('typing');
  document.body.innerHTML = '<textarea>Sweep</textarea>';
  document.querySelector('textarea')?.focus();
  expect(held()).toBe('typing');
});

it('is held by a screen with work in it', () => {
  document.body.innerHTML = '<dialog data-is-busy="true"></dialog>';
  expect(held()).toBe('moment');
});

/** Would closing and reopening the app lose something in this pop-up? If so, give it `isBusy`. Then list it here. */
const POP_UPS = {
  'BackupSheet.tsx': true, 'HelpSheet.tsx': false, 'ListEditor.tsx': true, 'PickerSheet.tsx': false, 'SettingsSheet.tsx': false, 'SetupGuide.tsx': true, 'TermsSheet.tsx': false,
};

it('knows about every pop-up', () => {
  const files = readdirSync('src/features', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.tsx'));
  const found = files.flatMap((name) => {
    const uses = readFileSync(join('src/features', name), 'utf8').match(/<Dialog .*/g) ?? [];
    return uses.map((use) => [name.replace(/.*[/\\]/, ''), use.includes(' isBusy')] as const);
  });
  expect(Object.fromEntries(found)).toEqual(POP_UPS);
});
