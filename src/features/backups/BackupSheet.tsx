import type { BackupStatus } from '../../domain';
import { Dialog, Icon } from '../../ui';
import { useBackupStatus, useLists, useServices, useStore } from '../hooks';
import { Restore } from './Restore';
import { MakeBackup } from './MakeBackup';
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
  /** Keeps the pop-up open to show the result, even if it opened only because a backup was overdue. */
  onStart(): void;
  onClose(): void;
}

export function BackupSheet({ reason, onStart, onClose }: Props) {
  const { backup, lists } = useLists();
  const making = useBackup();
  const { status } = useBackupStatus();
  const { updates } = useServices();
  const { stage } = useStore(updates.state);
  return (
    <Dialog title="Backup" isBusy onClose={onClose}>
      {reason && status !== 'backed-up' && <p><strong>{reason}</strong></p>}
      <p><i className={`light ${status}`} /> {MEANING[status]}</p>
      <p className="soft">{backup.lastBackupAt ? `Last backup: ${dateAndTime.format(backup.lastBackupAt)}.` : 'There is no backup yet.'}</p>
      <MakeBackup {...making} start={() => { onStart(); making.start(); }} isDisabled={lists.length === 0} />
      {stage === 'ready' && <button className="plain wide" onClick={updates.switchNow}><Icon name="update" /> {status === 'backed-up' ? 'Update now' : 'Update without a backup'}</button>}
      <p className="soft">This makes one small file with all your lists. On an iPhone or iPad, choose Save to Files.</p>
      <Restore onDone={onClose} />
    </Dialog>
  );
}
