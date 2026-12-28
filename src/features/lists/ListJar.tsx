import { COLOURS, progressOf, sceneFor, type TaskList } from '../../domain';
import { Jar, Scenery } from '../../ui';

/** A list is a jar, full of pickles that go as its jobs get done, standing somewhere that suits its jobs. */
export function ListJar({ list }: { list: TaskList }) {
  const { left, total } = progressOf(list);
  return (
    <span className="shelf">
      <span className="nook">
        <Scenery scene={sceneFor(list.picture)} />
        <Jar colour={COLOURS[list.colour]} full={total > 0 ? left / total : 0}>
          <span className="label-picture" aria-hidden="true">{list.picture}</span>
          <b>{list.name}</b>
        </Jar>
      </span>
      <span className="ticket">
        {total === 0 ? 'Empty' : left > 0 ? `${left} of ${total} to go` : 'All done!'}
        {total > 0 && <progress value={total - left} max={total} aria-hidden="true" />}
      </span>
    </span>
  );
}
