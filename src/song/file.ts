// Songs in a file: to keep a copy, or to take them to another browser. The file is JSON, like
// the settings' one; what comes in is checked piece by piece, as anyone may have edited it.

import type { Song, Section, SectionColor } from '../types'
import { normalizeKey } from '../theory/keys'
import { noteNameToMidi } from '../theory/notes'
import { isKnownChord } from '../theory/chord'
import { newId } from '../id'
import { TEMPO_RANGE, BEATS_RANGE } from './playback'

const COLORS: readonly SectionColor[] = ['intro', 'verse', 'prechorus', 'chorus', 'bridge', 'outro', 'custom']

export function songsFile(songs: Song[]): string {
  return JSON.stringify({ app: 'modus', kind: 'songs', version: 1, songs }, null, 2)
}

/** The name of a song's file, or of all of them (no title). */
export function songsFileName(title?: string): string {
  const name = title?.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
  return title === undefined ? 'modus-songs.json' : `${name || 'song'}.modus.json`
}

const text = (v: unknown) => typeof v === 'string' ? v : ''
const list = (v: unknown): any[] => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []
function whole(v: unknown, [min, max]: readonly [number, number]): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined
}

function readSection(s: any): Section {
  const measures = list(s.measures).map(m => ({
    id: newId(),
    chords: list(m.chords).filter(c => text(c.symbol).trim()).map(c => {
      const symbol = text(c.symbol).trim()
      const notes = (Array.isArray(c.notes) ? c.notes : []).filter((n: unknown): n is string => typeof n === 'string' && noteNameToMidi(n) !== null)
      return { id: newId(), symbol, valid: isKnownChord(symbol), ...(notes.length ? { notes } : {}) }
    }),
  }))
  return {
    id: newId(),
    name: text(s.name),
    color: COLORS.includes(s.color) ? s.color : 'custom',
    measures: measures.length ? measures : [{ id: newId(), chords: [] }],
    collapsed: s.collapsed === true,
    repeatCount: whole(s.repeatCount, [1, 16]) ?? 1,
  }
}

/** The songs a file holds, with ids of their own; null when it is not a Modus songs file. */
export function readSongsFile(body: string): Song[] | null {
  let f: any
  try { f = JSON.parse(body) } catch { return null }
  if (f?.app !== 'modus' || f?.kind !== 'songs' || !Array.isArray(f.songs)) return null
  const songs = list(f.songs).filter(s => Array.isArray(s.sections)).map((s): Song => {
    const tempo = whole(s.tempo, TEMPO_RANGE), beatsPerBar = whole(s.beatsPerBar, BEATS_RANGE)
    return {
      schemaVersion: 2, id: newId(), title: text(s.title), key: normalizeKey(text(s.key)), updatedAt: Date.now(),
      sections: list(s.sections).map(readSection),
      ...(tempo !== undefined ? { tempo } : {}), ...(beatsPerBar !== undefined ? { beatsPerBar } : {}),
    }
  })
  return songs.length ? songs : null
}

/** What a song says, without its ids or dates: two copies of the same song give the same. */
export function songContent(song: Song): string {
  return JSON.stringify([song.title, song.key, song.tempo ?? null, song.beatsPerBar ?? null, song.sections.map(s =>
    [s.name, s.color, s.repeatCount, s.measures.map(m => m.chords.filter(c => c.symbol).map(c => [c.symbol, c.notes ?? []]))])])
}
