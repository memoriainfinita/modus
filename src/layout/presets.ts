// The panels the page is made of, and the ready-made layouts. A layout is a grid of
// panels (layout/grid.ts), handed to the dock (layout/dock.ts); a panel not in it is hidden.

import type { Grid } from './grid'

export const MODULE_IDS = [
  'chord', 'staff', 'analysis', 'explain', 'next', 'cof', 'guitar', 'key', 'piano', 'iso', 'velocity', 'progressions', 'ear', 'player', 'tuner', 'metronome', 'history', 'song',
] as const
export type ModuleId = typeof MODULE_IDS[number]

/**
 * The panels by what they are, as the layout menu lists them: harmony (what is played and what it
 * says), practice (what teaches it) and tools (a metronome, a tuner and a player work beside the
 * analysis, not as part of it).
 */
export const MODULE_GROUPS = [
  { id: 'harmony', modules: ['chord', 'staff', 'analysis', 'explain', 'next', 'cof', 'guitar', 'key', 'piano', 'iso', 'velocity', 'history', 'song'] },
  { id: 'practice', modules: ['progressions', 'ear'] },
  { id: 'tools', modules: ['tuner', 'player', 'metronome'] },
] as const satisfies readonly { id: string; modules: readonly ModuleId[] }[]

/** Width and height a panel takes when it is added (columns of 12, rows). */
export const MODULE_SIZE: Record<ModuleId, { w: number; h: number }> = {
  chord: { w: 4, h: 3 }, staff: { w: 4, h: 8 }, analysis: { w: 3, h: 11 }, explain: { w: 4, h: 11 }, next: { w: 4, h: 8 }, cof: { w: 3, h: 7 },
  guitar: { w: 3, h: 9 }, key: { w: 12, h: 11 }, piano: { w: 7, h: 5 }, iso: { w: 6, h: 8 },
  velocity: { w: 2, h: 5 }, progressions: { w: 12, h: 4 }, ear: { w: 6, h: 5 }, player: { w: 6, h: 5 }, tuner: { w: 3, h: 5 }, metronome: { w: 6, h: 10 }, history: { w: 12, h: 3 }, song: { w: 12, h: 12 },
}

export const PRESET_IDS = ['standard', 'study', 'class', 'transcription', 'recording'] as const
export type PresetId = typeof PRESET_IDS[number]

type Spec = [ModuleId, number, number, number, number]   // id, x, y, w, h
const grid = (specs: Spec[]): Grid => specs.map(([id, x, y, w, h]) => ({ id, x, y, w, h }))

export const PRESETS: Record<PresetId, Grid> = {
  // Everything but Velocity, Next and Isomorphic (in the layout menu): the chord as a header across the page, the four
  // diagrams under it, the key and its explanation, then the piano, the practice panels, the history and the song, and the tools last
  standard: grid([
    ['chord', 0, 0, 12, 3],
    ['staff', 0, 3, 3, 11], ['analysis', 3, 3, 3, 11], ['cof', 6, 3, 3, 11], ['guitar', 9, 3, 3, 11],
    ['key', 0, 14, 8, 12], ['explain', 8, 14, 4, 12],
    ['piano', 0, 26, 12, 5],
    ['progressions', 0, 31, 12, 4], ['ear', 0, 35, 12, 5],
    ['history', 0, 40, 12, 3], ['song', 0, 43, 12, 12],
    ['player', 0, 55, 7, 5], ['tuner', 7, 55, 5, 5],
    ['metronome', 0, 60, 12, 9],
  ]),
  // Harmony at the desk: the key and the analysis large, what is played next to them
  study: grid([
    ['chord', 0, 0, 4, 3], ['analysis', 4, 0, 4, 12], ['cof', 8, 0, 4, 8],
    ['staff', 0, 3, 4, 9], ['history', 8, 8, 4, 4],
    ['key', 0, 12, 8, 12], ['explain', 8, 12, 4, 12],
    ['piano', 0, 24, 12, 5],
    ['progressions', 0, 29, 12, 4],
    ['ear', 0, 33, 6, 5], ['next', 6, 33, 6, 5],
    ['metronome', 0, 38, 6, 10],
  ]),
  // Teaching on a projector (made to be presented with P): few panels, large; the history
  // under the chord shows where it came from, Next where it can go
  class: grid([
    ['chord', 0, 0, 12, 4], ['history', 0, 4, 12, 4],
    ['staff', 0, 8, 4, 10], ['cof', 4, 8, 4, 10], ['guitar', 8, 8, 4, 10],
    ['piano', 0, 18, 12, 6],
    ['next', 0, 24, 12, 4],
  ]),
  // Writing down a recording: the player on top, the song and the history in reach of what is heard
  transcription: grid([
    ['player', 0, 0, 9, 5], ['tuner', 9, 0, 3, 5],
    ['chord', 0, 5, 3, 3], ['staff', 0, 8, 3, 8], ['analysis', 3, 5, 3, 11],
    ['piano', 6, 5, 6, 5], ['guitar', 6, 10, 6, 6],
    ['history', 0, 16, 12, 3], ['song', 0, 19, 12, 14],
  ]),
  // On camera or screen capture: the chord and the instruments, no controls in view
  recording: grid([
    ['chord', 0, 0, 6, 4], ['staff', 6, 0, 6, 9], ['guitar', 0, 4, 6, 9],
    ['piano', 0, 13, 12, 6],
  ]),
}
