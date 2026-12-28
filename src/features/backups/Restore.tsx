import { useState } from 'react';
import { NewerLists, openBackup, type OpenedBackup } from '../../domain';
import { useLists, useServices } from '../hooks';
import { Icon } from '../../ui';

const dateAndTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' });
const count = (many: number, thing: string) => `${many} ${thing}${many === 1 ? '' : 's'}`;

/** Checks the whole file and says what is in it, then replaces everything or nothing. */
export function Restore({ onDone }: { onDone(): void }) {
  const { lists: store } = useServices();
  const { lists, backup } = useLists();
  const [file, setFile] = useState<OpenedBackup | null>(null);
  const [problem, setProblem] = useState('');

  async function open(chosen: File | undefined): Promise<void> {
    if (!chosen) return;
    setProblem('');
    try {
      setFile(openBackup(await chosen.text()));
    } catch (error) {
      setProblem(error instanceof NewerLists ? 'That backup is from a newer version of Pickle. Update the app first.' : 'That file is not a complete Pickle backup. Nothing was changed.');
    }
  }

  if (!file) {
    return (
      <>
        <label className="plain wide file-button">
          <Icon name="restore" /> Restore from a backup
          <input type="file" onChange={(event) => { void open(event.target.files?.[0]); event.target.value = ''; }} />
        </label>
        {problem && <p role="alert">{problem}</p>}
      </>
    );
  }
  const items = file.lists.reduce((sum, list) => sum + list.items.length, 0);
  const isOlder = backup.lastChangeAt !== null && backup.lastChangeAt > file.madeAt;
  return (
    <div role="alertdialog" aria-label="Restore this backup?">
      <p><strong>Restore this backup?</strong></p>
      <p>Made {dateAndTime.format(file.madeAt)}. It has {count(file.lists.length, 'list')} and {count(items, 'item')}.</p>
      {lists.length > 0 && <p>It replaces the {count(lists.length, 'list')} here now.{isOlder && ' This device has newer changes, which would go.'} Undo brings them back until you close Pickle.</p>}
      <div className="row">
        <button className="plain" onClick={() => setFile(null)}><Icon name="cross" /> Cancel</button>
        <button className="main" onClick={() => { store.change(() => file.lists); onDone(); }}><Icon name="restore" /> Restore</button>
      </div>
    </div>
  );
}
