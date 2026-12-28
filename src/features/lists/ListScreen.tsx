import { useEffect, useEffectEvent, useState } from 'react';
import { addItems, describePicker, itemsDone, itemsToDo, putAllBack, removeItem, renameItem, setDone, type Item, type TaskList } from '../../domain';
import { useServices, useStore } from '../hooks';
import { AddItems } from './AddItems';
import { ItemRow } from './ItemRow';
import { ListJar } from './ListJar';
import { PickerPicture } from './PickerPicture';
import { PickerSheet } from './PickerSheet';
import { Icon } from '../../ui';

interface Props {
  list: TaskList;
  onPick(): void;
  onFinish(item: Item): void;
}

export function ListScreen({ list, onPick, onFinish }: Props) {
  const { lists } = useServices();
  const [isChoosing, setIsChoosing] = useState(false);
  const todo = itemsToDo(list);
  const done = itemsDone(list);
  const picked = todo.find((item) => item.id === list.pickedId);
  const picker = describePicker(list.picker);
  const change = (edit: (list: TaskList) => TaskList) => lists.changeList(list.id, edit);
  const putBack = () => change(putAllBack);

  const row = (item: Item) => (
    <ItemRow
      key={item.id}
      item={item}
      number={list.items.indexOf(item) + 1}
      isPicked={item === picked}
      onTick={() => (item.done ? change((from) => setDone(from, item.id, false)) : onFinish(item))}
      onRename={(text) => change((from) => renameItem(from, item.id, text))}
      onRemove={() => change((from) => removeItem(from, item.id))}
    />
  );

  return (
    <div className="list">
      <aside>
        <ListJar list={list} />
        {picked ? (
          <>
            <strong className="your-pick">{picked.text}</strong>
            <button className="main big" onClick={() => onFinish(picked)}><Icon name="tick" /> Done</button>
            {todo.length > 1 && <button className="plain" onClick={onPick}><Icon name="dice" /> Not now, pick again</button>}
          </>
        ) : todo.length === 0 && done.length > 0 ? (
          <button className="main big" onClick={putBack}><Icon name="again" /> Start again</button>
        ) : (
          <button className="main big" disabled={todo.length === 0} onClick={onPick}><Icon name={todo.length > 0 ? 'play' : 'add'} /> {todo.length > 0 ? picker.start : 'Add something first'}</button>
        )}
        <button className="picker" onClick={() => setIsChoosing(true)}>
          <PickerPicture picker={list.picker} />
          <span>{picker.name}<small>Change picker</small></span>
        </button>
        <ShakeToStart onShake={() => todo.length > 0 && onPick()} />
      </aside>
      <section className="notepaper">
        <AddItems onAdd={(text) => change((from) => addItems(from, text))} />
        <ul>{todo.map(row)}</ul>
        {done.length > 0 && (
          <details open={todo.length === 0}>
            <summary>Done ({done.length})</summary>
            <ul>{done.map(row)}</ul>
            <button className="plain" onClick={putBack}><Icon name="again" /> Put them all back</button>
          </details>
        )}
      </section>
      {isChoosing && (
        <PickerSheet list={list} onClose={() => setIsChoosing(false)} onChoose={(choice) => { change((from) => ({ ...from, ...choice })); setIsChoosing(false); }} />
      )}
    </div>
  );
}

function ShakeToStart({ onShake }: { onShake(): void }) {
  const { shaking } = useServices();
  const state = useStore(shaking.state);
  const [wasRefused, setWasRefused] = useState(false);
  const start = useEffectEvent(() => {
    if (!document.querySelector('dialog[open]')) onShake();
  });
  useEffect(() => shaking.onShake(() => start()), [shaking]);
  if (state === 'ready') return <small className="soft">or shake to start</small>;
  if (state === 'unavailable') return null;
  if (wasRefused) return <small className="soft">Shaking stays off. The button still works.</small>;
  return <button className="soft" onClick={() => void shaking.ask().then((isAllowed) => setWasRefused(!isAllowed))}><Icon name="shake" /> Turn on shake to start</button>;
}
