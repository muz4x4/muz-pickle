import { useState } from 'react';
import { makeBackup } from '../../domain';
import { shareOrDownload } from '../../services';
import { useServices } from '../hooks';

/**
 * Backing up, from the tap to the person saying that the file was saved. The app can't see where
 * the file went, so only that answer turns the light green.
 */
export function useBackup() {
  const { lists, setSettings } = useServices();
  const [madeAt, setMadeAt] = useState<number | null>(null);

  async function start(): Promise<void> {
    setMadeAt(null);
    const { name, text, madeAt: now } = makeBackup(lists.state.get().lists, new Date());
    setSettings({ isBackingUp: true });
    const outcome = await shareOrDownload(name, text);
    setSettings({ isBackingUp: false });
    if (outcome === 'handed-over') setMadeAt(now);
  }

  return {
    start: () => void start(),
    isAsking: madeAt !== null,
    answer(wasSaved: boolean) {
      if (wasSaved && madeAt !== null) lists.markBackedUp(madeAt);
      setMadeAt(null);
    },
  };
}
