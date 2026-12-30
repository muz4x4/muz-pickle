import { useEffect, useState } from 'react';
import { useBackupStatus, useLists, useServices, useStore } from './hooks';

const REASONS = {
  undo: 'you can still undo your last change',
  typing: 'you’ve typed something that isn’t added yet',
  unsaved: 'your last change couldn’t be saved',
};

/** Updates at once, but suggests a backup first if one is due. */
export function useUpdateNow(onBackup: () => void): () => void {
  const { updates } = useServices();
  const { name } = useLists();
  const { status } = useBackupStatus();
  return name === 'real' && status !== 'backed-up' ? onBackup : updates.switchNow;
}

/** Says why a new version hasn’t switched by itself, because otherwise it looks stuck. */
export function UpdateWaiting({ onBackup }: { onBackup(): void }) {
  const { updates, whatHolds } = useServices();
  const { stage } = useStore(updates.state);
  const updateNow = useUpdateNow(onBackup);
  const [hold, setHold] = useState(whatHolds);
  useEffect(() => {
    const timer = setInterval(() => setHold(whatHolds()), 1_000);
    return () => clearInterval(timer);
  }, [whatHolds]);
  if (stage !== 'ready' || hold === null || hold === 'moment') return null;
  return <p className="soft" role="status">The new version is waiting because {REASONS[hold]}. <button className="link" onClick={updateNow}>Update now</button></p>;
}
