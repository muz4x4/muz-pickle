import type { BackupStatus } from '../../domain';
import { Dialog, Icon } from '../../ui';
import { useBackupStatus, useLists, useServices, useStore } from '../hooks';
import { Restore } from './Restore';
import { useBackup } from './useBackup';

const MEANING: Record<BackupStatus, string> = {
  'backed-up': 'Nothing has changed since your last backup.',
  due: 'Something has changed since your last backup.',
  overdue: 'A change has gone three days without a backup.',
};

const dateAndTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

interface Props {
  /** Why the pop-up opened by itself, if it did. */
  reason?: string;
  onClose(): void;
}

export function BackupSheet({ reason, onClose }: Props) {
  const { backup, lists } = useLists();
  const { start, isAsking, answer } = useBackup();
  const { status } = useBackupStatus();
  const { updates } = useServices();
  const { stage } = useStore(updates.state);
  return (
    <Dialog title="Backup" onClose={onClose}>
      {reason && <p><strong>{reason}</strong></p>}
      <p><i className={`light ${status}`} /> {MEANING[status]}</p>
      <p className="soft">{backup.lastBackupAt ? `Last backup: ${dateAndTime.format(backup.lastBackupAt)}.` : 'There is no backup yet.'}</p>
      {isAsking ? (
        <>
          <p><strong>Did the file save?</strong></p>
          <div className="row">
            <button className="plain" onClick={() => answer(false)}><Icon name="cross" /> No</button>
            <button className="main" onClick={() => answer(true)}><Icon name="tick" /> Yes, it saved</button>
          </div>
        </>
      ) : (
        <button className="main wide" disabled={lists.length === 0} onClick={start}><Icon name="backup" /> Back up now</button>
      )}
      {stage === 'ready' && <button className="plain wide" onClick={updates.switchNow}><Icon name="update" /> {status === 'backed-up' ? 'Update now' : 'Update without a backup'}</button>}
      <p className="soft">This makes one small file with all your lists. On an iPhone or iPad, choose Save to Files.</p>
      <Restore onDone={onClose} />
    </Dialog>
  );
}
