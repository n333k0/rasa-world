// Six Flags Magic Mountain, laid out from OpenStreetMap (osm.js) and ride facts (Wikipedia, RCDB, Coasterpedia).
// Grid: x west->east 0..100, z north->south 0..100. The entrance is at the north (Six Flags Plaza), the hills rise to the south.
// Heights are world units of about 3 m. Colours marked (?) could not be verified and are a design choice.
export { PATHS, CHAINS, EDGE } from './osm.js';

export const PARK = {
  center: [46, 54], // grid point at the world origin
  scale: 2.0, // grid unit -> world units (heights are exaggerated about 1.6x, like a diorama)
  // hills: [gx, gz, radius (grid), height (world)]: flat lots in the north, Samurai Summit and the south ridge
  hills: [[31, 82, 13, 15], [12, 90, 11, 8], [52, 90, 12, 7], [76, 93, 12, 6], [45, 76, 9, 5], [5, 62, 9, 4], [66, 70, 14, 3], [18, 30, 10, 1.5]],
  hero: { valley: [0, 34, -250], valleyLook: [0, 18, 40] },
};

// Coasters drawn on their real footprints. max: top height; loops: [fraction along the track, radius]
export const RIDES = [
  { id: 'goliath', name: 'Goliath', chain: 'goliath', max: 24, lift: [0.02, 0.32], track: '#ff7a1a', support: '#2a5bd7', note: 'Giovanola hyper, 235 ft lift, 255 ft drop into a tunnel' },
  { id: 'colossus', name: 'Twisted Colossus', chain: 'colossus', max: 12, lift: [0.0, 0.14], track: '#2f7bff', track2: '#3fcf6a', support: '#efe8da', wood: true, note: 'RMC hybrid, blue and green tracks, white structure' },
  { id: 'scream', name: 'Scream!', chain: 'scream', max: 15, lift: [0.0, 0.18], track: '#2f62ff', support: '#ff7a1a', loops: [[0.42, 4.6]], note: 'B&M floorless, blue track, orange supports' },
  { id: 'batman', name: 'Batman The Ride', chain: 'batman', max: 11, lift: [0.0, 0.2], track: '#3a7bd5', support: '#15151a', loops: [[0.4, 3.8]], note: 'B&M inverted, blue and black' },
  { id: 'wonder', name: 'Wonder Woman Flight of Courage', chain: 'wonder', max: 13, lift: [0.0, 0.22], track: '#e0b040', support: '#2a3a8a', note: 'RMC single rail, 87 degree drop (colours ?)' },
  { id: 'riddler', name: "Riddler's Revenge", chain: 'riddler', max: 15, lift: [0.0, 0.2], track: '#3ccf4e', support: '#ffd21a', loops: [[0.32, 6.6]], note: 'B&M stand-up, 124 ft loop, green and yellow' },
  { id: 'throttle', name: 'Full Throttle', chain: 'throttle', max: 4, lift: null, track: '#26c08a', support: '#1b1b22', loops: [[0.5, 8.0]], note: 'Premier launch, the 160 ft loop (colour ?)' },
  { id: 'racers', name: 'West Coast Racers', chain: 'racers', max: 6, lift: null, track: '#f4f1ea', support: '#ffd21a', note: 'Premier dual launch racer, white and yellow' },
  { id: 'apocalypse', name: 'Apocalypse', chain: 'apocalypse', max: 9, lift: [0.0, 0.25], track: '#9a7a58', support: '#b08a62', wood: true, note: 'GCI wooden twister' },
  { id: 'ninja', name: 'Ninja', chain: 'ninja', max: 7, lift: [0.0, 0.3], track: '#e0283a', support: '#f2f2f2', note: 'Arrow suspended on the hillside, red and white' },
  { id: 'tatsu', name: 'Tatsu', chain: 'tatsu', max: 17, lift: [0.0, 0.2], track: '#e8641a', support: '#2f8a4a', loops: [[0.46, 6.2]], note: 'B&M flying, 124 ft pretzel loop over the summit' },
  { id: 'goldrusher', name: 'Gold Rusher', chain: 'goldrusher', max: 3, lift: null, track: '#a0522d', support: '#6b3a1e', note: 'Arrow mine train, 1971' },
  { id: 'revolution', name: 'Great American Revolution', chain: 'revolution', max: 4, lift: null, track: '#3b6cff', support: '#f2f2f2', loops: [[0.5, 4.6]], note: 'Schwarzkopf, the first modern vertical loop (colour ?)' },
];
// The ride you take: Viper (Arrow looper, 188 ft, seven inversions) on its real site along the south edge, heading east.
export const RIDDEN = { id: 'viper', name: 'Viper', layout: 'viper', x: 49, z: 85, yaw: Math.PI / 2, s: 1, track: '#d8263c', support: '#16161c', note: 'Arrow looper (colour ?)' };

export const TOWERS = [
  { kind: 'drop', name: 'Superman tower / Lex Luthor: Drop of Doom', x: 28.2, z: 34, h: 42, neon: '#ff3b4f' },
  { kind: 'sky', name: 'Sky Tower', x: 30.5, z: 83.5, h: 39, color: '#c23a2e' },
  { kind: 'gate', name: 'Main gate', x: 23, z: 13, yaw: 0 },
  { kind: 'carousel', name: 'Grand Carousel', x: 46.9, z: 75.9 },
];

export const STAGE_SPOTS = [
  { label: 'Stage 01 · Six Flags Plaza', x: 21, z: 19 },
  { label: 'Stage 02 · Full Throttle Plaza', x: 43, z: 63 },
  { label: 'Stage 03 · DC Universe', x: 18, z: 44 },
];
