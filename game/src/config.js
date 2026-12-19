// Skyhaven Courier: shared tuning, palette and the three courier missions.
export const VIEW = { width: 1280, height: 720, fov: 820 };
export const PLANE = {
  minSpeed: 34, maxSpeed: 128, cruise: 72, stallSpeed: 40,
  maxBank: 1.05, maxPitch: 0.52, turnRate: 0.62, pitchRate: 0.85,
};
export const RUNWAY = { x: 0, z: 0, length: 620, width: 46, heading: 0 };
export const PALETTE = {
  ink: '#0d1b2e', panel: 'rgba(10,24,42,.82)', panelEdge: 'rgba(140,210,255,.55)',
  glow: '#ffd166', good: '#7bf1a8', warn: '#ff8fa3', skyText: '#eaf6ff',
};
// Each mission: rings to thread in order, then land back on Skyhaven strip.
export const MISSIONS = [
  {
    id: 'valley', name: '1 · Valley Post Run', time: 150, fuel: 100, dusk: 0,
    brief: 'Thread 5 golden rings over the river valley, then land on the strip.',
    rings: [[0, 150, 900], [420, 190, 1500], [900, 240, 2050], [520, 300, 2700], [-160, 210, 2250]],
  },
  {
    id: 'canyon', name: '2 · Canyon Slalom', time: 170, fuel: 100, dusk: 0.35,
    brief: 'Six low rings between the pine ridges. Mind the terrain, keep speed up.',
    rings: [[-520, 150, 950], [-980, 185, 1500], [-620, 140, 2150], [80, 175, 2550], [760, 150, 2150], [980, 230, 1400]],
  },
  {
    id: 'sunset', name: '3 · Sunset Delivery', time: 190, fuel: 92, dusk: 1,
    brief: 'Seven rings at golden hour with a tight tank. Smooth throttle wins.',
    rings: [[300, 260, 1000], [1050, 340, 1600], [1500, 300, 2400], [850, 420, 3100], [-150, 380, 3200], [-1050, 300, 2400], [-700, 220, 1300]],
  },
];
export const CONTROLS = [
  ['W / S', 'throttle up / down'], ['A D or ← →', 'bank left / right'],
  ['↑ ↓', 'nose down / up'], ['Mouse', 'gentle steering toward pointer'],
  ['Shift', 'boost (burns fuel)'], ['Space', 'air brake'],
  ['C', 'chase / cockpit camera'], ['P pause · R restart', '1 2 3 pick mission'],
];
