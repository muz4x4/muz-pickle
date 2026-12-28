import { LONGEST_ITEM, type Item } from '../../domain';
import { Icon } from '../../ui';

interface Props {
  item: Item;
  number: number;
  isPicked: boolean;
  onTick(): void;
  onRename(text: string): void;
  onRemove(): void;
}

export function ItemRow({ item, number, isPicked, onTick, onRename, onRemove }: Props) {
  const { text, done } = item;
  return (
    <li className={done ? 'done' : isPicked ? 'picked' : undefined}>
      <button className="tick" aria-label={`${done ? 'Not done' : 'Done'}: ${text}`} onClick={onTick}><span>{done ? <Icon name="tick" /> : number}</span></button>
      <textarea
        rows={1}
        key={text}
        defaultValue={text}
        maxLength={LONGEST_ITEM}
        aria-label={`Item ${number}`}
        enterKeyHint="done"
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.blur();
        }}
        onBlur={(event) => event.target.value !== text && onRename(event.target.value)}
      />
      <button className="soft" aria-label={`Delete ${text}`} onClick={onRemove}><Icon name="bin" /></button>
    </li>
  );
}
