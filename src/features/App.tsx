import { useEffect, useState } from 'react';
import { COLOURS, finishItem, makeDemoLists, makeList, progressOf, type Item, type PickerId, type TaskList } from '../domain';
import { isLocked, type Services } from '../services';
import { muteSound, restSound, wakeSound } from '../shows';
import { BackupSheet } from './backups/BackupSheet';
import { Header } from './Header';
import { HelpSheet } from './help/HelpSheet';
import { TermsSheet } from './help/TermsSheet';
import { ServicesContext, useBackupStatus, useLists, useStore } from './hooks';
import { HomeScreen } from './lists/HomeScreen';
import { ListEditor } from './lists/ListEditor';
import { ListScreen } from './lists/ListScreen';
import { makePick, type Pick } from './picking/pick';
import { PickStage } from './picking/PickStage';
import { Winner } from './picking/Winner';
import { SettingsSheet } from './SettingsSheet';
import { SetupGuide } from './setup/SetupGuide';
import { Welcome } from './setup/Welcome';
import { TroubleBar, UnreadableScreen } from './Trouble';
import { UpdateWaiting } from './UpdateWaiting';
import { Icon } from '../ui';

export type SheetName = 'settings' | 'help' | 'terms' | 'backup' | 'setup';

/** Kept until the app is closed, so that an update comes back to the same list. */
const OPEN_LIST = 'muz-pickle:open-list';

export function App({ services }: { services: Services }) {
  return <ServicesContext value={services}><Screens services={services} /></ServicesContext>;
}

function Screens({ services: { lists: store, settings, setSettings, shaking } }: { services: Services }) {
  const state = useLists();
  const { lists, name } = state;
  const { status, isReminderDue } = useBackupStatus();
  const { setup, hasSeenTerms, isBackingUp, wantsShaking, isMuted } = useStore(settings);
  const [listId, setListId] = useState(() => sessionStorage.getItem(OPEN_LIST));
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [editing, setEditing] = useState<TaskList | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [end, setEnd] = useState<'won' | 'not-shown' | 'all-done' | null>(null);
  const [lastPicker, setLastPicker] = useState<PickerId | null>(null);
  const [wasInterrupted, setWasInterrupted] = useState(isBackingUp);
  const list = lists.find(({ id }) => id === listId);
  const isDemo = name === 'demo';
  useEffect(() => muteSound(isMuted), [isMuted]);
  const colour = COLOURS[list?.colour ?? 'Gherkin'];
  // Any tap will do, so that a show started by a shake, which isn't a tap, has sound too.
  useEffect(() => {
    document.addEventListener('click', wakeSound, true);
    document.addEventListener('visibilitychange', restSound);
    return () => {
      document.removeEventListener('click', wakeSound, true);
      document.removeEventListener('visibilitychange', restSound);
    };
  }, []);
  useEffect(() => document.body.style.setProperty('--colour', colour), [colour]);

  const close = () => setSheet(null);
  const closeStage = () => { setPick(null); setEnd(null); };
  const goTo = (id: string | null) => { setListId(id); sessionStorage.setItem(OPEN_LIST, id ?? ''); scrollTo(0, 0); };

  async function openDemo(): Promise<void> {
    await store.open('demo');
    if (store.state.get().lists.length === 0) store.change(makeDemoLists);
    close();
    goTo(null);
  }

  function startPick(isShaken = false): void {
    if (!list) return;
    const next = makePick(list, lastPicker, isShaken);
    setPick(next);
    setLastPicker(next.picker);
    setEnd(null);
    if (next.items.length === 1) win(next);
  }

  function win({ listId: id, winner }: Pick, couldNotShow = false): void {
    store.changeList(id, (from) => ({ ...from, pickedId: winner.id }));
    setEnd(couldNotShow ? 'not-shown' : 'won');
  }

  function finish(item: Item): void {
    if (!list) return;
    const isLast = progressOf(finishItem(list, item.id)).left === 0;
    store.changeList(list.id, (from) => finishItem(from, item.id));
    setPick(null);
    setEnd(isLast ? 'all-done' : null);
  }

  if (isLocked(state)) return <UnreadableScreen isNewer={state.trouble === 'newer'} />;
  if (pick && !end) return <PickStage pick={pick} onEnd={(couldNotShow) => win(pick, couldNotShow)} onLeave={closeStage} />;
  if (end === 'all-done') return <Winner key="all-done" above="Nothing left on this list" title="All done!" actions={[{ label: 'Lovely', icon: 'heart', run: closeStage }]} />;
  if (pick) {
    const isOnly = pick.items.length === 1;
    return (
      <Winner
        above={isOnly ? 'Only one left' : 'The winner is'}
        title={pick.winner.text}
        {...(end === 'not-shown' && { note: 'That picker could not be shown here, but the pick is just as fair.' })}
        actions={[{ label: 'I’m on it', icon: 'play', run: closeStage }, { label: 'Done already', icon: 'tick', run: () => finish(pick.winner) }, ...(isOnly ? [] : [{ label: 'Not now, pick again', icon: 'dice' as const, run: () => startPick() }])]}
      />
    );
  }

  const isWelcome = !isDemo && lists.length === 0 && setup === 'not-started';
  const isOverdue = !isDemo && isReminderDue;
  return (
    <>
      <main>
        {isDemo && (
          <div className="demo-bar">
            <b>Demo</b>
            <button onClick={() => { store.change(makeDemoLists); goTo(null); }}><Icon name="again" /> Reset</button>
            <button onClick={() => void store.open('real').then(() => goTo(null))}><Icon name="jar" /> My lists</button>
          </div>
        )}
        <Header list={list} onHome={() => goTo(null)} onEditList={() => setEditing(list ?? null)} onBackup={() => setSheet('backup')} onSettings={() => setSheet('settings')} />
        <TroubleBar />
        {!list && <UpdateWaiting onBackup={() => setSheet('backup')} />}
        {!list && !isDemo && status === 'overdue' && <button className="overdue-bar" onClick={() => setSheet('backup')}><Icon name="backup" /> Backup overdue. Back up now</button>}
        {list ? <ListScreen list={list} onPick={startPick} onFinish={finish} />
          : isWelcome ? <Welcome onDemo={() => void openDemo()} onSetup={() => setSheet('setup')} />
            : <HomeScreen lists={lists} onOpen={(id) => { if (wantsShaking) void shaking.ask(); goTo(id); }} onNew={() => setEditing(makeList(lists.length))} />}
        {!list && !isDemo && setup === 'started' && <button className="plain wide" onClick={() => setSheet('setup')}><Icon name="setup" /> Finish setup</button>}
        {!list && <footer>This is a trial version. Please don’t rely on it for anything important yet.</footer>}
      </main>
      {!hasSeenTerms && <p className="risk-line">© 2026 Muz. Free to use at your own risk. <button onClick={() => { setSettings({ hasSeenTerms: true }); setSheet('terms'); }}><Icon name="page" /> Terms</button> <button aria-label="Close this note" onClick={() => setSettings({ hasSeenTerms: true })}><Icon name="cross" /></button></p>}
      {editing && (
        <ListEditor
          key={editing.id}
          list={editing}
          isNew={!lists.includes(editing)}
          onClose={() => setEditing(null)}
          onDelete={() => { store.change((from) => from.filter(({ id }) => id !== editing.id)); setEditing(null); goTo(null); }}
          onSave={(saved) => {
            store.change((from) => (from.some(({ id }) => id === saved.id) ? from.map((other) => (other.id === saved.id ? saved : other)) : [...from, saved]));
            if (setup === 'not-started') setSettings({ setup: 'started' });
            setEditing(null);
            goTo(saved.id);
          }}
        />
      )}
      {sheet === 'settings' && <SettingsSheet isDemo={isDemo} onOpen={setSheet} onDemo={() => void openDemo()} onClose={close} />}
      {sheet === 'help' && <HelpSheet onTerms={() => setSheet('terms')} onClose={close} />}
      {sheet === 'terms' && <TermsSheet onClose={close} />}
      {sheet === 'setup' && <SetupGuide onDemo={() => void openDemo()} onNewList={() => { close(); setEditing(makeList(lists.length)); }} onClose={close} />}
      {!isDemo && (sheet === 'backup' || isOverdue || wasInterrupted) && (
        <BackupSheet
          {...(wasInterrupted ? { reason: 'Your last backup was interrupted. Make it again to finish it.' } : isOverdue && { reason: 'Your backup is overdue.' })}
          onStart={() => setSheet('backup')}
          onClose={() => {
            if (isOverdue) store.snoozeBackup();
            setWasInterrupted(false);
            setSettings({ isBackingUp: false });
            close();
          }}
        />
      )}
    </>
  );
}
