import { Icon } from '../../ui';
import type { useBackup } from './useBackup';

/** The backup button, and what it turns into once there is a file. */
export function MakeBackup({ stage, start, answer, isDisabled }: ReturnType<typeof useBackup> & { isDisabled: boolean }) {
  const notSaved = <button className="plain" onClick={() => answer(false)}><Icon name="cross" /> It didn’t save</button>;
  if (stage === 'shared') return <div className="made" role="status"><strong><Icon name="tick" /> Backed up</strong>{notSaved}</div>;
  if (stage === 'downloaded') {
    return (
      <>
        <p><strong>Did the file save?</strong></p>
        <div className="row">{notSaved}<button className="main" onClick={() => answer(true)}><Icon name="tick" /> Yes, it saved</button></div>
      </>
    );
  }
  return <button className="main wide" disabled={isDisabled} onClick={start}><Icon name="backup" /> Back up now</button>;
}
