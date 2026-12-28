import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { LIST_FORMAT, NEVER_CHANGED, readLists, type BackupRecord, type TaskList } from '../domain';

/** The demo is kept apart, so it can never touch real lists. */
export type BookName = 'real' | 'demo';

export interface Book {
  lists: TaskList[];
  backup: BackupRecord;
}

interface SavedBook {
  format: number;
  /** Goes up by one on every save, so two open copies of the app can't overwrite each other. */
  revision: number;
  lists: unknown;
  backup: BackupRecord;
}

interface PickleDatabase extends DBSchema {
  books: { key: BookName; value: SavedBook };
}

export class ChangedElsewhere extends Error {}

export interface ListRepository {
  /** Nothing saved yet gives an empty book. Lists that can't be read throw, and are left as they are. */
  load(name: BookName): Promise<Book>;
  save(name: BookName, book: Book): Promise<void>;
}

/** All of Muz's apps share one web address, and so one browser storage area. This name must stay unique to Pickle. */
export async function openListRepository(databaseName = 'muz-pickle'): Promise<ListRepository> {
  const database: IDBPDatabase<PickleDatabase> = await openDB<PickleDatabase>(databaseName, 1, {
    upgrade: (db) => void db.createObjectStore('books'),
    // Another copy of the app needs a newer database, so let go of this one.
    blocking: (_current, _blocked, event) => (event.target as IDBDatabase).close(),
  });
  const seen: Record<BookName, number> = { real: 0, demo: 0 };

  return {
    async load(name) {
      const saved = await database.get('books', name);
      if (!saved) {
        seen[name] = 0;
        return { lists: [], backup: NEVER_CHANGED };
      }
      const lists = readLists(saved.format, saved.lists);
      seen[name] = saved.revision;
      return { lists, backup: { ...NEVER_CHANGED, ...saved.backup } };
    },
    async save(name, { lists, backup }) {
      const change = database.transaction('books', 'readwrite', { durability: 'strict' });
      const saved = await change.store.get(name);
      if ((saved?.revision ?? 0) !== seen[name]) {
        await change.done;
        throw new ChangedElsewhere('Another window saved first');
      }
      const revision = seen[name] + 1;
      await Promise.all([change.store.put({ format: LIST_FORMAT, revision, lists, backup }, name), change.done]);
      seen[name] = revision;
    },
  };
}
