import type { TaskList } from '../domain';
import { Icon, Pickle } from '../ui';
import { useBackupStatus, useLists, useServices, useStore } from './hooks';

interface Props {
  list: TaskList | undefined;
  onHome(): void;
  onEditList(): void;
  onBackup(): void;
  onSettings(): void;
}

export function Header({ list, onHome, onEditList, onBackup, onSettings }: Props) {
  const { lists } = useServices();
  const { canUndo, canRedo } = useLists();
  return (
    <header className="top">
      {list ? <button className="icon" aria-label="All lists" onClick={onHome}><Icon name="back" /></button> : <Pickle className="logo" />}
      <h1>{list ? <button aria-label={`Change ${list.name}`} onClick={onEditList}>{list.name} <Icon name="pencil" /></button> : 'Pickle'}{!list && <Version onBackup={onBackup} />}</h1>
      {!list && <BackupLight onBackup={onBackup} />}
      <button className="icon" aria-label="Undo" disabled={!canUndo} onClick={lists.undo}><Icon name="undo" /></button>
      <button className="icon" aria-label="Redo" disabled={!canRedo} onClick={lists.redo}><Icon name="redo" /></button>
      <button className="icon" aria-label="Settings" onClick={onSettings}><Icon name="settings" /></button>
    </header>
  );
}

/** Changes colour when a new version is ready. A backup is suggested first if one is due. */
function Version({ onBackup }: { onBackup(): void }) {
  const { updates } = useServices();
  const { stage } = useStore(updates.state);
  const { name } = useLists();
  const { status } = useBackupStatus();
  if (stage !== 'ready') return <small className="version">v{updates.version}</small>;
  return <button className="version ready" onClick={name === 'real' && status !== 'backed-up' ? onBackup : updates.switchNow}><Icon name="update" /> Update</button>;
}

function BackupLight({ onBackup }: { onBackup(): void }) {
  const { name } = useLists();
  const { status } = useBackupStatus();
  // Once overdue, the wide red bar on the main screen takes the light's place.
  if (name === 'demo' || status === 'overdue') return null;
  return <button className="icon" aria-label={`Backup: ${status}`} onClick={onBackup}><i className={`light ${status}`} /></button>;
}
