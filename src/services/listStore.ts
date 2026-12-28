import { NewerLists, NEVER_CHANGED, recordBackup, recordChange, snoozeReminder, takeBackBackup, type BackupRecord, type TaskList } from '../domain';
import { ChangedElsewhere, type Book, type BookName, type ListRepository } from '../storage';
import { createStore, type Store } from './store';

export type Trouble = 'unreadable' | 'newer' | 'not-saved' | 'changed-elsewhere';

export interface ListState extends Book {
  name: BookName;
  trouble: Trouble | null;
  canUndo: boolean;
  canRedo: boolean;
}

export interface ListStore {
  state: Store<ListState>;
  open(name: BookName): Promise<void>;
  /** Every edit goes through here, so that all of them are saved and can be undone. */
  change(edit: (lists: TaskList[]) => TaskList[]): void;
  changeList(id: string, edit: (list: TaskList) => TaskList): void;
  undo(): void;
  redo(): void;
  markBackedUp(madeAt: number): void;
  /** The last backup wasn't saved after all, so return to the record `before` it. */
  takeBackBackup(before: BackupRecord): void;
  snoozeBackup(): void;
  dismissTrouble(): void;
  /** Settles once everything so far is saved, or has failed and said so. */
  saved(): Promise<void>;
}

const STEPS_KEPT = 100;
export const isLocked = ({ trouble }: Pick<ListState, 'trouble'>) => trouble === 'unreadable' || trouble === 'newer';

export function createListStore(repository: ListRepository, now: () => number = Date.now, windows?: BroadcastChannel): ListStore {
  const state = createStore<ListState>({
    name: 'real', lists: [], backup: NEVER_CHANGED, trouble: null, canUndo: false, canRedo: false,
  });
  let past: TaskList[][] = [];
  let future: TaskList[][] = [];
  let saving = Promise.resolve();

  function show(change: Partial<ListState>): void {
    state.set({ ...state.get(), ...change, canUndo: past.length > 0, canRedo: future.length > 0 });
  }

  async function open(name: BookName, trouble: Trouble | null = null): Promise<void> {
    past = [];
    future = [];
    try {
      show({ name, ...(await repository.load(name)), trouble });
    } catch (error) {
      // Nothing may be saved over lists that can't be read.
      show({ name, lists: [], backup: NEVER_CHANGED, trouble: error instanceof NewerLists ? 'newer' : 'unreadable' });
    }
  }

  function save(): void {
    const { name, lists, backup } = state.get();
    saving = saving.then(async () => {
      try {
        await repository.save(name, { lists, backup });
        windows?.postMessage(name);
        if (state.get().trouble === 'not-saved') show({ trouble: null });
      } catch (error) {
        if (error instanceof ChangedElsewhere) await open(name, 'changed-elsewhere');
        else show({ trouble: 'not-saved' });
      }
    });
  }

  function replace(lists: TaskList[]): void {
    show({ lists, backup: recordChange(state.get().backup, now()) });
    save();
  }

  function step(from: TaskList[][], to: TaskList[][]): void {
    const lists = from.pop();
    if (!lists || isLocked(state.get())) return;
    to.push(state.get().lists);
    replace(lists);
  }

  function change(edit: (lists: TaskList[]) => TaskList[]): void {
    if (isLocked(state.get())) return;
    past = [...past, state.get().lists].slice(-STEPS_KEPT);
    future = [];
    replace(edit(state.get().lists));
  }

  windows?.addEventListener('message', ({ data }) => {
    if (data === state.get().name) void open(state.get().name);
  });

  return {
    state,
    open: (name) => saving.then(() => open(name)),
    change,
    changeList: (id, edit) => change((lists) => lists.map((list) => (list.id === id ? edit(list) : list))),
    undo: () => step(past, future),
    redo: () => step(future, past),
    markBackedUp(madeAt) {
      show({ backup: recordBackup(state.get().backup, madeAt, now()) });
      save();
    },
    takeBackBackup(before) {
      show({ backup: takeBackBackup(state.get().backup, before) });
      save();
    },
    snoozeBackup() {
      show({ backup: snoozeReminder(state.get().backup, now()) });
      save();
    },
    dismissTrouble: () => show({ trouble: null }),
    saved: () => saving,
  };
}
