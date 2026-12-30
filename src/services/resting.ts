import type { ListState } from './listStore';

/** What keeps the app from closing and reopening by itself. `moment` passes without the user doing anything about it. */
export type Hold = 'moment' | 'unsaved' | 'typing' | 'undo';

/**
 * Null when the app could close and reopen without the user losing anything, not even Undo.
 * Whatever is on screen says so with `data-is-busy` if a reload would lose work in it.
 */
export function whatHolds({ name, trouble, canUndo, canRedo }: ListState): Hold | null {
  if (trouble === 'not-saved') return 'unsaved';
  if (name === 'demo' || trouble === 'changed-elsewhere' || document.querySelector('[data-is-busy]')) return 'moment';
  const isTyping = document.querySelector('input:focus, textarea:focus') || [...document.querySelectorAll('input')].some(({ value }) => value !== '');
  if (isTyping) return 'typing';
  return canUndo || canRedo ? 'undo' : null;
}
