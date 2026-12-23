// racers.js — the eight named racers of the Rubberline Cup. Each has a kart colour,
// a helmet, a driving habit the player can learn, and a line habit: how they treat
// the rubber other racers lay down. Each also carries a fixed racing number, a style
// tag, a kart build (length/width) and driver gear, so all eight read as individuals
// in any frame. wearRate: how fast their tires die — Otto and Gus pay for their habits.
export const RACERS = [
  { id: 'you',    name: 'YOU',          full: 'You — the newcomer',      kart: '#e63b2e', suit: '#ffd23f', helmet: '#ffffff', stripe: '#7a1408', habit: 'balanced',   lineHabit: 'lays',    skill: 0.00, aggression: 0.5, number: 7,  style: 'ROOKIE LINE',  build: [1.00, 1.00], gear: 'star',     wearRate: 1.00, blurb: 'Nobody knows your line yet. Lay one worth stealing.' },
  { id: 'vera',   name: 'VERA VANE',    full: 'Vera Vane',               kart: '#7b2ff7', suit: '#1d1d35', helmet: '#c9a7ff', stripe: '#2a0a52', habit: 'line-thief', lineHabit: 'steals',  skill: 0.97, aggression: 0.8, number: 13, style: 'LINE THIEF',   build: [1.04, 0.92], gear: 'crescent', wearRate: 0.82, blurb: 'Never lays a line of her own. She drives yours, faster.' },
  { id: 'bruno',  name: 'BRUNO BALE',   full: 'Bruno Bale',              kart: '#f59e0b', suit: '#5b3a1e', helmet: '#fde68a', stripe: '#7c2d12', habit: 'blocker',    lineHabit: 'blocks',  skill: 0.948, aggression: 0.95, number: 44, style: 'THE WALL',     build: [0.98, 1.22], gear: 'horns',    wearRate: 1.08, blurb: 'Parks his kart on your racing line and dares you past.' },
  { id: 'pip',    name: 'PIP SQUEAK',   full: 'Pip Squeak',              kart: '#22c55e', suit: '#14532d', helmet: '#bbf7d0', stripe: '#052e16', habit: 'shortcut',   lineHabit: 'cuts',    skill: 0.958, aggression: 0.4, number: 3,  style: 'DIRT CUTTER',  build: [0.88, 0.86], gear: 'leaf',     wearRate: 0.94, blurb: 'Knows every gap in every hay bale. Dust does not scare Pip.' },
  { id: 'mabel',  name: 'MABEL MOOR',   full: 'Mabel Moor',              kart: '#0ea5e9', suit: '#0c2d48', helmet: '#bae6fd', stripe: '#082f49', habit: 'metronome',  lineHabit: 'lays',    skill: 0.95, aggression: 0.3, number: 21, style: 'METRONOME',    build: [1.00, 0.96], gear: 'bun',      wearRate: 0.78, blurb: 'Same line every lap, to the inch. The track loves her back.' },
  { id: 'otto',   name: 'OTTO OCTANE',  full: 'Otto Octane',             kart: '#111827', suit: '#f97316', helmet: '#fdba74', stripe: '#f97316', habit: 'drifter',    lineHabit: 'smears',  skill: 0.957, aggression: 0.7, number: 88, style: 'DRIFT SMEAR',  build: [1.06, 1.04], gear: 'fin',      wearRate: 1.18, blurb: 'Drifts corners that do not need drifting. Lays rubber wide.' },
  { id: 'rosa',   name: 'ROSA RALLY',   full: 'Rosa Rally',              kart: '#ec4899', suit: '#500724', helmet: '#fbcfe8', stripe: '#831843', habit: 'item-hoarder', lineHabit: 'lays',  skill: 0.92, aggression: 0.6, number: 5,  style: 'LAST CORNER',  build: [0.97, 0.98], gear: 'rose',     wearRate: 0.90, blurb: 'Saves the good item for the last corner. Every time.' },
  { id: 'gus',    name: 'GUS GRUMBLE',  full: 'Gus Grumble',             kart: '#78716c', suit: '#292524', helmet: '#d6d3d1', stripe: '#1c1917', habit: 'late-braker', lineHabit: 'scrubs', skill: 0.90, aggression: 0.85, number: 66, style: 'LATE BRAKER',  build: [1.02, 1.10], gear: 'beard',    wearRate: 1.14, blurb: 'Brakes where the fence is. Scrubs rubber off as fast as it lays.' },
];

export function racerById(id) { return RACERS.find(r => r.id === id); }

// Cup points by finishing place, shown on the podium ledger.
export const WIN_QUOTES = {
  you: 'Your line. Your track now.',
  vera: 'Thanks for laying that line for me.',
  bruno: 'You shall not pass. Told you.',
  pip: 'The gap in the bales sends its regards.',
  mabel: 'Same line. Every lap. It adds up.',
  otto: 'Drifted the straights too. Worth it.',
  rosa: 'Saved it for the last corner. Obviously.',
  gus: 'Brakes are a suggestion.',
};
export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
export const PLACE_WORDS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
