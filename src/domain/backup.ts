import { LIST_FORMAT, readLists, UnreadableLists } from './listFormat';
import type { TaskList } from './lists';

const APP = 'muz-pickle';

export interface Backup {
  name: string;
  text: string;
  madeAt: number;
}

export interface OpenedBackup {
  madeAt: number;
  lists: TaskList[];
}

export function makeBackup(lists: readonly TaskList[], now: Date): Backup {
  const two = (value: number) => String(value).padStart(2, '0');
  const day = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
  return {
    name: `${APP}-${day}-${two(now.getHours())}${two(now.getMinutes())}.json`,
    text: JSON.stringify({ app: APP, format: LIST_FORMAT, madeAt: now.toISOString(), lists }, null, 1),
    madeAt: now.getTime(),
  };
}

/** Reads the whole file, or throws and changes nothing. */
export function openBackup(text: string): OpenedBackup {
  const file = parse(text);
  const madeAt = Date.parse(String(file['madeAt']));
  if (file['app'] !== APP || Number.isNaN(madeAt)) throw new UnreadableLists('Not a Pickle backup');
  return { madeAt, lists: readLists(file['format'], file['lists']) };
}

function parse(text: string): Record<string, unknown> {
  try {
    const file: unknown = JSON.parse(text);
    return typeof file === 'object' && file !== null ? (file as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
