import { useState } from 'react';
import { makeBackup } from '../../domain';
import { shareOrDownload } from '../../services';
import { useServices } from '../hooks';

/** `shared` counts as backed up. `downloaded` counts only once they say it saved. */
export type BackupStage = 'ready' | 'shared' | 'downloaded';

/** Backing up, from the tap to knowing whether the file was saved. */
export function useBackup() {
  const { lists, setSettings } = useServices();
  const [stage, setStage] = useState<BackupStage>('ready');
  const [madeAt, setMadeAt] = useState(0);

  async function start(): Promise<void> {
    setStage('ready');
    const { name, text, madeAt: at } = makeBackup(lists.state.get().lists, new Date());
    setSettings({ isBackingUp: true });
    const outcome = await shareOrDownload(name, text);
    setSettings({ isBackingUp: false });
    if (outcome === 'cancelled') return;
    setMadeAt(at);
    if (outcome === 'shared') lists.markBackedUp(at);
    setStage(outcome);
  }

  return {
    stage,
    start: () => void start(),
    answer(wasSaved: boolean) {
      if (wasSaved) lists.markBackedUp(madeAt);
      setStage('ready');
    },
  };
}
