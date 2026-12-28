import type { PickerChoice } from '../../domain';

export function PickerPicture({ picker }: { picker: PickerChoice }) {
  if (picker === 'surprise') return <span className="photo" aria-hidden="true">🎲</span>;
  return <img className="photo" src={`${import.meta.env.BASE_URL}pickers/${picker}.jpg`} alt="" />;
}
