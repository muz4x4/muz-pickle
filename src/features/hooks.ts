import { createContext, useContext, useState, useSyncExternalStore } from 'react';
import { backupStatus, shouldRemind } from '../domain';
import type { Services, Store } from '../services';

export const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('This screen is outside the app');
  return services;
}

export const useStore = <T,>(store: Store<T>): T => useSyncExternalStore(store.subscribe, store.get);
export const useLists = () => useStore(useServices().lists.state);

/** The backup light, and whether today's reminder is due. The time is read once, when the screen opens. */
export function useBackupStatus() {
  const { backup } = useLists();
  const [now] = useState(Date.now);
  return { status: backupStatus(backup, now), isReminderDue: shouldRemind(backup, now) };
}
