import { useState } from 'react';
import { describePicker, PICKER_IDS, RACER_IDS, RACER_NAMES, type TaskList } from '../../domain';
import { Dialog } from '../../ui';
import { PickerPicture } from './PickerPicture';

interface Props {
  list: TaskList;
  onChoose(choice: Partial<Pick<TaskList, 'picker' | 'racers'>>): void;
  onClose(): void;
}

export function PickerSheet({ list, onChoose, onClose }: Props) {
  const [isRace, setIsRace] = useState(false);
  if (isRace) return <RacerSheet list={list} onChoose={onChoose} onClose={onClose} />;
  return (
    <Dialog title="Choose a picker" onClose={onClose}>
      <div className="choices">
        {(['surprise', ...PICKER_IDS] as const).map((picker) => (
          <button key={picker} aria-pressed={picker === list.picker} onClick={() => (picker === 'race' ? setIsRace(true) : onChoose({ picker }))}>
            <PickerPicture picker={picker} />
            {describePicker(picker).name}
            <small>{describePicker(picker).about}</small>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

function RacerSheet({ list, onChoose, onClose }: Props) {
  return (
    <Dialog title="Who’s racing?" onClose={onClose}>
      <div className="choices">
        {(['mix', ...RACER_IDS] as const).map((racers) => (
          <button key={racers} aria-pressed={list.picker === 'race' && racers === list.racers} onClick={() => onChoose({ picker: 'race', racers })}>
            {racers === 'mix' ? <PickerPicture picker="race" /> : <img className="photo animal" src={`${import.meta.env.BASE_URL}animals/${racers}.webp`} alt="" />}
            {racers === 'mix' ? 'A mix of them' : RACER_NAMES[racers]}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
