import type { TaskList } from '../../domain';
import { Icon, Jar, Scenery } from '../../ui';
import { ListJar } from './ListJar';

interface Props {
  lists: readonly TaskList[];
  onOpen(id: string): void;
  onNew(): void;
}

export function HomeScreen({ lists, onOpen, onNew }: Props) {
  return (
    <div className="shelves">
      {lists.map((list) => <button key={list.id} className="shelf-spot" onClick={() => onOpen(list.id)}><ListJar list={list} /></button>)}
      <button className="shelf-spot" onClick={onNew}>
        <span className="shelf">
          <span className="nook">
            <Scenery scene="pantry" />
            <Jar colour="#c9d4cc" full={0}><Icon name="add" /><b>New list</b></Jar>
          </span>
        </span>
      </button>
    </div>
  );
}
