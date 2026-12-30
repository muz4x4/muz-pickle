import { useState } from 'react';
import { COLOUR_NAMES, COLOURS, suggestPictures, type TaskList } from '../../domain';
import { Dialog, Icon } from '../../ui';

const FIRST_PICTURES = 5;

interface Props {
  list: TaskList;
  isNew: boolean;
  onSave(list: TaskList): void;
  onDelete(): void;
  onClose(): void;
}

/** Makes or changes a list. Nothing is saved until the button is tapped. */
export function ListEditor({ list, isNew, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState(list);
  const [isDeleting, setIsDeleting] = useState(false);
  const set = (change: Partial<TaskList>) => setDraft({ ...draft, ...change });
  const pictures = suggestPictures(draft);
  const picture = draft.picture || pictures[0] || '⭐';
  const name = draft.name.trim();

  if (isDeleting) {
    const count = list.items.length;
    return (
      <Dialog title="Delete this list?" closeLabel="Keep it" isBusy onClose={onClose}>
        <p>{list.name} and the {count === 1 ? '1 item' : `${count} items`} in it will go. You can undo this until you close Pickle.</p>
        <button className="plain" onClick={onDelete}><Icon name="bin" /> Delete list</button>
      </Dialog>
    );
  }

  const choice = (option: string) => (
    <button key={option} type="button" aria-label={`Picture ${option}`} aria-pressed={option === picture} onClick={() => set({ picture: option })}>{option}</button>
  );
  return (
    <Dialog title={isNew ? 'New list' : 'Change list'} closeLabel="Cancel" isBusy onClose={onClose}>
      <form onSubmit={(event) => { event.preventDefault(); if (name) onSave({ ...draft, name, picture }); }}>
        <input className="field" aria-label="List name" placeholder="Name, such as House inside" value={draft.name} autoFocus={isNew} autoComplete="off" onChange={(event) => set({ name: event.target.value })} />
        <div className="chips">{pictures.slice(0, FIRST_PICTURES).map(choice)}</div>
        <details>
          <summary>More pictures</summary>
          <div className="chips">{pictures.slice(FIRST_PICTURES).map(choice)}</div>
        </details>
        <div className="chips">
          {COLOUR_NAMES.map((colour) => (
            <button key={colour} type="button" aria-label={colour} aria-pressed={colour === draft.colour} style={{ background: COLOURS[colour] }} onClick={() => set({ colour })} />
          ))}
        </div>
        <p>When something is done</p>
        <div className="choices">
          <button type="button" aria-pressed={draft.keepsDone} onClick={() => set({ keepsDone: true })}><Icon name="tick" />Tick it off<small>it stays, and you can put it back</small></button>
          <button type="button" aria-pressed={!draft.keepsDone} onClick={() => set({ keepsDone: false })}><Icon name="bin" />Take it off the list<small>it is gone for good</small></button>
        </div>
        <div className="row">
          {!isNew && <button type="button" className="plain" onClick={() => setIsDeleting(true)}><Icon name="bin" /> Delete list</button>}
          <button className="main" disabled={!name}><Icon name="tick" /> {isNew ? 'Make the list' : 'Save'}</button>
        </div>
      </form>
    </Dialog>
  );
}
