import { openListRepository, readSettings, writeSettings, type DeviceSettings } from '../storage';
import { createListStore, type ListStore } from './listStore';
import { whatHolds, type Hold } from './resting';
import { reopenForSure } from './reopening';
import { createShaking, type Shaking } from './shaking';
import { createStore, type Store } from './store';
import { createUpdates, type Updates } from './updates';

export { isLocked, type ListState, type ListStore, type Trouble } from './listStore';
export { shareOrDownload } from './shareFile';
export { switchBeforeStart } from './reopening';
export type { Store } from './store';
export type { DeviceSettings } from '../storage';

export interface Services {
  lists: ListStore;
  settings: Store<DeviceSettings>;
  setSettings(change: Partial<DeviceSettings>): void;
  shaking: Shaking;
  updates: Updates;
  /** Why a new version is waiting, if something here would be lost. */
  whatHolds(): Hold | null;
}

export async function startApp(version: string): Promise<Services> {
  const lists = createListStore(await openListRepository(), Date.now, new BroadcastChannel('muz-pickle'));
  await lists.open('real');
  // Asks the browser not to clear the lists when the device runs low on space.
  void navigator.storage?.persist?.().catch(() => undefined);
  const settings = createStore(readSettings());
  const holdNow = () => whatHolds(lists.state.get());
  return {
    lists,
    settings,
    setSettings(change) {
      settings.set({ ...settings.get(), ...change });
      writeSettings(settings.get());
    },
    shaking: createShaking(),
    updates: createUpdates(version, () => holdNow() === null, () => reopenForSure(() => void lists.saved().then(() => location.reload()))),
    whatHolds: holdNow,
  };
}
