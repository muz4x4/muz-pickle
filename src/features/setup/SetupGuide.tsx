import { useState, type ReactNode } from 'react';
import { Dialog, Icon } from '../../ui';
import { useBackup } from '../backups/useBackup';
import { useLists, useServices } from '../hooks';
import { installSteps } from './install';

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);

interface Step {
  title: string;
  body: ReactNode;
  isDone: boolean;
}

/** One step at a time, and every one can be skipped. */
export function SetupGuide({ onNewList, onDemo, onClose }: { onNewList(): void; onDemo(): void; onClose(): void }) {
  const { setSettings } = useServices();
  const { lists, backup } = useLists();
  const { start, isAsking, answer } = useBackup();
  const install = installSteps({ userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints });
  const steps: Step[] = [
    {
      title: install.title,
      isDone: isInstalled(),
      body: (
        <>
          <ol>{install.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          {install.isSeparate && <p>Do this first. The icon keeps its own lists, so any you make in the browser won’t be there.</p>}
        </>
      ),
    },
    { title: 'Make your first list', isDone: lists.length > 0, body: <button className="main wide" onClick={onNewList}><Icon name="add" /> Make a list</button> },
    {
      title: 'Make a first backup',
      isDone: backup.lastBackupAt !== null,
      body: isAsking ? (
        <div className="row"><button className="plain" onClick={() => answer(false)}><Icon name="cross" /> It didn’t save</button><button className="main" onClick={() => answer(true)}><Icon name="tick" /> Yes, it saved</button></div>
      ) : (
        <><p>Your lists are only on this device. A backup is a small file you keep somewhere safe.</p><button className="main wide" disabled={lists.length === 0} onClick={start}><Icon name="backup" /> Back up now</button></>
      ),
    },
  ];
  const firstLeft = steps.findIndex((step) => !step.isDone);
  const [index, setIndex] = useState(Math.max(0, firstLeft));
  const step = steps[index];
  const next = () => {
    if (index + 1 < steps.length) return setIndex(index + 1);
    setSettings({ setup: 'finished' });
    onClose();
  };
  return (
    <Dialog title={`Setup, step ${index + 1} of ${steps.length}`} closeLabel="Later" onClose={onClose}>
      <p className="soft">Everything you add stays on this device. Nothing is sent anywhere.</p>
      <h3>{step?.title} {step?.isDone && '✓'}</h3>
      {step?.isDone ? <p>Done.</p> : step?.body}
      <button className="plain wide" onClick={next}><Icon name={step?.isDone ? 'tick' : 'skip'} /> {index + 1 === steps.length ? 'Finish' : step?.isDone ? 'Next' : 'Skip this step'}</button>
      <button className="plain wide" onClick={onDemo}><Icon name="demo" /> Try the demo first</button>
    </Dialog>
  );
}
