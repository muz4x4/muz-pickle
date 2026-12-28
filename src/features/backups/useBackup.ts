import { useState } from 'react';
import { makeBackup, type BackupRecord } from '../../domain';
import { shareOrDownload } from '../../services';
import { useServices } from '../hooks';

/** `shared` counts as backed up, unless the person says otherwise. `downloaded` counts only once they say it saved. */
export type BackupStage = 'ready' | 'shared' | 'downloaded';

/** Backing up, from the tap to knowing whether the file was saved. */
export function useBackup() {
  const { lists, setSettings } = useServices();
  const [stage, setStage] = useState<BackupStage>('ready');
  const [made, setMade] = useState<{ at: number; before: BackupRecord } | null>(null);

  async function start(): Promise<void> {
    setStage('ready');
    const { name, text, madeAt } = makeBackup(lists.state.get().lists, new Date());
    setSettings({ isBackingUp: true });
    const outcome = await shareOrDownload(name, text);
    setSettings({ isBackingUp: false });
    if (outcome === 'cancelled') return;
    setMade({ at: madeAt, before: lists.state.get().backup });
    if (outcome === 'shared') lists.markBackedUp(madeAt);
    setStage(outcome);
  }

  return {
    stage,
    start: () => void start(),
    answer(wasSaved: boolean) {
      if (made && wasSaved) lists.markBackedUp(made.at);
      if (made && !wasSaved && stage === 'shared') lists.takeBackBackup(made.before);
      setStage('ready');
    },
  };
}
