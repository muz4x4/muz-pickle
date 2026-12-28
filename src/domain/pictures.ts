import type { TaskList } from './lists';

/** Each picture, then the starts of words that suggest it. */
const PICTURES: readonly (readonly [picture: string, starts: string])[] = [
  ['🧹', 'clean sweep tidy house inside chore'],
  ['🧽', 'wash scrub bathroom shower dish oven'],
  ['🧺', 'laundry cloth iron fold'],
  ['🛏️', 'bed bedroom sheet'],
  ['🍳', 'cook kitchen breakfast'],
  ['🍽️', 'dinner eat restaurant meal lunch'],
  ['🛒', 'shop buy grocer'],
  ['🗑️', 'bin rubbish trash'],
  ['🌿', 'garden outside weed yard prun hedge'],
  ['🌳', 'tree lawn mow leaf leaves'],
  ['🪴', 'plant pot water'],
  ['🏡', 'home gutter deck fence'],
  ['🔧', 'fix repair tool'],
  ['🔨', 'build shed hammer'],
  ['🎨', 'paint art draw craft'],
  ['🚗', 'car drive garage tyre'],
  ['🚙', '4wd camp track'],
  ['🏍️', 'motorbike bike ride'],
  ['⛺', 'tent trip'],
  ['🏖️', 'beach swim holiday'],
  ['✈️', 'travel fly pack'],
  ['🏊', 'pool'],
  ['🏃', 'run exercise fitness'],
  ['🏋️', 'gym weight'],
  ['🧘', 'yoga stretch relax'],
  ['⚽', 'sport ball footy'],
  ['🎸', 'band guitar bass song music'],
  ['🎹', 'piano practi keyboard'],
  ['🎬', 'movie film watch show'],
  ['🎮', 'game play'],
  ['📚', 'read book'],
  ['📝', 'study homework write exam'],
  ['💼', 'work office job'],
  ['💻', 'computer email web app'],
  ['📞', 'call phone ring'],
  ['💰', 'money bill pay budget'],
  ['🎁', 'gift present christmas'],
  ['🎂', 'birthday party cake'],
  ['👶', 'baby'],
  ['🧒', 'kid child'],
  ['🐶', 'dog walk pup'],
  ['🐱', 'cat kitten'],
  ['🐠', 'fish tank'],
  ['❤️', 'date love family'],
  ['☕', 'coffee cafe tea'],
  ['🍺', 'beer pub drink'],
  ['🎲', 'choose random fun'],
  ['⭐', 'goal wish'],
];

/** Every picture, with the ones that suit the list's name and items first. */
export function suggestPictures({ name, items }: Pick<TaskList, 'name' | 'items'>): string[] {
  // The name says more about the list than any one item, so it counts twice.
  const words = [name, name, ...items.map((item) => item.text)].join(' ').toLowerCase().split(/[^a-z0-9]+/);
  const score = (starts: string) => {
    const wanted = starts.split(' ');
    return words.filter((word) => wanted.some((start) => word.startsWith(start))).length;
  };
  return PICTURES.map(([picture, starts]) => ({ picture, points: score(starts) }))
    .sort((a, b) => b.points - a.points)
    .map(({ picture }) => picture);
}

/** The setting behind a list's jar. */
export type Scene = 'kitchen' | 'laundry' | 'garden' | 'house' | 'shed' | 'desk' | 'pantry';

const SCENES: readonly (readonly [Scene, pictures: string])[] = [
  ['kitchen', '🍳🍽️🛒🎂☕🍺🗑️'],
  ['laundry', '🧽🧺🧹🛏️👶'],
  ['garden', '🌿🌳🪴🐶🐱⚽🏃🧘🧒'],
  ['house', '🏡🏊🐠'],
  ['shed', '🔧🔨🎨🚗🚙🏍️⛺🏋️'],
  ['desk', '📚📝💼💻📞💰🎬🎮🎸🎹'],
];

export function sceneFor(picture: string): Scene {
  return SCENES.find(([, pictures]) => pictures.includes(picture))?.[0] ?? 'pantry';
}
