import { Icon } from '../../ui';
import type { useBackup } from './useBackup';

/** The backup button, and what it turns into once there is a file. */
export function MakeBackup({ stage, start, answer, isDisabled }: ReturnType<typeof useBackup> & { isDisabled: boolean }) {
  if (stage === 'downloaded') {
    return (
      <>
        <p><strong>Did the file save?</strong></p>
        <div className="row"><button className="plain" onClick={() => answer(false)}><Icon name="cross" /> It didn’t save</button><button className="main" onClick={() => answer(true)}><Icon name="tick" /> Yes, it saved</button></div>
      </>
    );
  }
  return (
    <>
      {stage === 'shared' && <strong className="made" role="status"><Icon name="tick" /> Backed up</strong>}
      <button className={stage === 'shared' ? 'plain wide' : 'main wide'} disabled={isDisabled} onClick={start}><Icon name="backup" /> {stage === 'shared' ? 'Back up again' : 'Back up now'}</button>
    </>
  );
}
