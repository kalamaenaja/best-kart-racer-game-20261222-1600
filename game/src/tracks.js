// tracks.js — the three named circuits of the Rubberline Cup. Each track is a closed
// loop of control points with named corners, a shortcut gap in the hay bales, item-box
// rows, and a decor seed. The cup visits all three; a single race picks one.
export const TRACKS = [
  {
    id: 'fairgrounds',
    name: 'SUNNYVALE FAIRGROUNDS',
    short: 'Fairgrounds',
    laps: 4,
    width: 168,
    scale: 1.85,
    theme: { grass: '#57a639', grassDark: '#4c9331', dirt: '#c9a15e', asphalt: '#4b4f57', curbA: '#e63b2e', curbB: '#f8fafc', sky: '#bfe7ff' },
    // control points, world units, loop runs clockwise
    points: [
      [0, -620], [420, -600], [700, -430], [760, -140], [610, 60], [700, 330],
      [520, 580], [180, 660], [-160, 600], [-430, 680], [-700, 500], [-760, 180],
      [-600, -60], [-720, -360], [-520, -580], [-240, -660],
    ],
    corners: [
      { at: 0.06, name: 'FERRIS BEND' }, { at: 0.20, name: 'POPCORN HAIRPIN' },
      { at: 0.38, name: 'TRACTOR SWEEP' }, { at: 0.55, name: 'DUCK POND DIP' },
      { at: 0.72, name: 'HAYLOFT TURN' }, { at: 0.88, name: 'MIDWAY STRAIGHT' },
    ],
    shortcut: { from: 0.30, to: 0.44, name: 'THE BALE GAP' },
    itemRows: [0.12, 0.47, 0.80],
    decor: 'fair',
    seed: 1103,
  },
  {
    id: 'harbor',
    name: 'HARBOR LOOP',
    short: 'Harbor',
    laps: 4,
    width: 160,
    scale: 1.85,
    theme: { grass: '#3f9e63', grassDark: '#358754', dirt: '#d8b878', asphalt: '#454a52', curbA: '#0ea5e9', curbB: '#f8fafc', sky: '#a5dcf5' },
    points: [
      [0, -640], [380, -560], [640, -640], [800, -380], [660, -120], [820, 160],
      [640, 460], [300, 560], [60, 420], [-220, 600], [-560, 560], [-780, 300],
      [-620, 40], [-800, -260], [-560, -520], [-260, -600],
    ],
    corners: [
      { at: 0.08, name: 'LIGHTHOUSE KINK' }, { at: 0.24, name: 'CRATE MAZE' },
      { at: 0.42, name: 'FERRY SLIP' }, { at: 0.60, name: 'GULL ROOST' },
      { at: 0.76, name: 'ANCHOR HAIRPIN' }, { at: 0.92, name: 'QUAYSIDE RUN' },
    ],
    shortcut: { from: 0.52, to: 0.65, name: 'THE DOCK CUT' },
    itemRows: [0.16, 0.55, 0.86],
    decor: 'harbor',
    seed: 2207,
  },
  {
    id: 'pinewood',
    name: 'PINEWOOD SWITCHBACKS',
    short: 'Pinewood',
    laps: 4,
    width: 154,
    scale: 1.85,
    theme: { grass: '#2f7d46', grassDark: '#276a3b', dirt: '#b98a52', asphalt: '#50545c', curbA: '#f59e0b', curbB: '#1c1917', sky: '#cdeffd' },
    points: [
      [0, -600], [300, -680], [620, -520], [560, -220], [780, 20], [560, 260],
      [720, 520], [380, 660], [40, 520], [-260, 680], [-620, 540], [-540, 240],
      [-780, -20], [-560, -300], [-700, -560], [-320, -640],
    ],
    corners: [
      { at: 0.05, name: 'SAPLING RISE' }, { at: 0.22, name: 'STUMP SWITCH' },
      { at: 0.40, name: 'CREEK CROSSING' }, { at: 0.58, name: 'OWL HOLLOW' },
      { at: 0.74, name: 'SAWMILL BEND' }, { at: 0.90, name: 'RIDGE RUN' },
    ],
    shortcut: { from: 0.34, to: 0.47, name: 'THE LOG CHUTE' },
    itemRows: [0.14, 0.50, 0.82],
    decor: 'pine',
    seed: 3313,
  },
];

export function trackById(id) { return TRACKS.find(t => t.id === id) || TRACKS[0]; }
