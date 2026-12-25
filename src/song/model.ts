import type { Song, Section, Measure, SongChord, SectionColor } from '../types'
import { PITCH_NAMES_FLAT, noteNameToMidi, pitchClassOf } from '../theory/notes'
import { chordRoot, isKnownChord } from '../theory/chord'
import { romanInKey } from '../detector/analyzer'
import { keyPrefersSharps } from '../theory/keys'
import { t } from '../i18n/i18n'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { newId } from '../id'
export { transposeKey } from '../theory/keys'

export function createSong(): Song {
  return { schemaVersion: 2, id: newId(), title: t('song.untitled'), key: null, updatedAt: Date.now(), sections: [] }
}

// A song started in another language keeps that language's default title
const UNTITLED = new Set([en['song.untitled'], es['song.untitled']])

/** Nothing written yet: no sections and the default title. */
export function isBlankSong(song: Song): boolean {
  return !song.sections.length && UNTITLED.has(song.title)
}


function newMeasure(): Measure { return { id: newId(), chords: [] } }

export function addSection(song: Song, name: string, color: SectionColor): Song {
  const section: Section = {
    id: newId(), name, color,
    measures: [newMeasure()],
    collapsed: false,
    repeatCount: 1,
  }
  return { ...song, sections: [...song.sections, section] }
}

export function removeSection(song: Song, sectionId: string): Song {
  return { ...song, sections: song.sections.filter(s => s.id !== sectionId) }
}

export function updateSection(song: Song, sectionId: string, patch: Partial<Section>): Song {
  return {
    ...song,
    sections: song.sections.map(s => s.id === sectionId ? { ...s, ...patch } : s)
  }
}

export function duplicateSection(song: Song, sectionId: string): Song {
  const src = song.sections.find(s => s.id === sectionId)
  if (!src) return song
  const copy: Section = {
    ...src,
    id: newId(),
    measures: src.measures.map(m => ({
      id: newId(),
      chords: m.chords.map(c => ({ ...c, id: newId() }))
    }))
  }
  const idx = song.sections.findIndex(s => s.id === sectionId)
  const sections = [...song.sections]
  sections.splice(idx + 1, 0, copy)
  return { ...song, sections }
}

export function addMeasure(song: Song, sectionId: string): Song {
  return {
    ...song,
    sections: song.sections.map(s =>
      s.id === sectionId ? { ...s, measures: [...s.measures, newMeasure()] } : s
    )
  }
}

export function removeMeasure(song: Song, sectionId: string, measureId: string): Song {
  return {
    ...song,
    sections: song.sections.map(s => {
      if (s.id !== sectionId || s.measures.length <= 1) return s
      return { ...s, measures: s.measures.filter(m => m.id !== measureId) }
    })
  }
}

/** Adds a chord to a measure — at the end, or before `beforeChordId` when given and found. */
export function addChord(song: Song, sectionId: string, measureId: string, symbol: string, notes?: string[], beforeChordId?: string): Song {
  const valid = isValidChordSymbol(symbol)
  const chord: SongChord = { id: newId(), symbol, valid, ...(notes?.length ? { notes } : {}) }
  return {
    ...song,
    sections: song.sections.map(s => s.id !== sectionId ? s : {
      ...s,
      measures: s.measures.map(m => {
        if (m.id !== measureId) return m
        const chords = [...m.chords]
        const at = beforeChordId ? chords.findIndex(c => c.id === beforeChordId) : -1
        chords.splice(at === -1 ? chords.length : at, 0, chord)
        return { ...m, chords }
      })
    })
  }
}

export function insertChordAfter(song: Song, afterChordId: string, symbol: string, notes?: string[]): Song {
  const valid = isValidChordSymbol(symbol)
  const newChord: SongChord = { id: newId(), symbol, valid, ...(notes?.length ? { notes } : {}) }
  return {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => {
        const idx = m.chords.findIndex(c => c.id === afterChordId)
        if (idx === -1) return m
        const chords = [...m.chords]
        chords.splice(idx + 1, 0, newChord)
        return { ...m, chords }
      })
    }))
  }
}

export function updateChord(song: Song, chordId: string, symbol: string, notes?: string[]): Song {
  const valid = isValidChordSymbol(symbol)
  return {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => ({
        ...m,
        chords: m.chords.map(c => c.id === chordId
          ? { ...c, symbol, valid, ...(notes?.length ? { notes } : { notes: undefined }) }
          : c)
      }))
    }))
  }
}

export function removeChord(song: Song, chordId: string): Song {
  return {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => ({
        ...m, chords: m.chords.filter(c => c.id !== chordId)
      }))
    }))
  }
}

export function duplicateChord(song: Song, chordId: string): Song {
  for (const s of song.sections)
    for (const m of s.measures) {
      const c = m.chords.find(ch => ch.id === chordId)
      if (c) return insertChordAfter(song, chordId, c.symbol, c.notes)
    }
  return song
}

export function moveChordToPosition(
  song: Song, chordId: string,
  targetSectionId: string, targetMeasureId: string,
  beforeChordId?: string
): Song {
  let movedChord: SongChord | undefined
  const without = {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => {
        const idx = m.chords.findIndex(c => c.id === chordId)
        if (idx === -1) return m
        movedChord = m.chords[idx]
        return { ...m, chords: m.chords.filter(c => c.id !== chordId) }
      })
    }))
  }
  if (!movedChord) return song
  return {
    ...without,
    sections: without.sections.map(s => {
      if (s.id !== targetSectionId) return s
      return {
        ...s,
        measures: s.measures.map(m => {
          if (m.id !== targetMeasureId) return m
          const chords = [...m.chords]
          const at = beforeChordId ? chords.findIndex(c => c.id === beforeChordId) : -1
          chords.splice(at === -1 ? chords.length : at, 0, movedChord!)
          return { ...m, chords }
        })
      }
    })
  }
}

export function reorderSections(song: Song, draggedId: string, targetId: string, before: boolean): Song {
  const sections = [...song.sections]
  const fromIdx = sections.findIndex(s => s.id === draggedId)
  if (fromIdx === -1) return song
  const [moved] = sections.splice(fromIdx, 1)
  const toIdx = sections.findIndex(s => s.id === targetId)
  if (toIdx === -1) return song
  sections.splice(before ? toIdx : toIdx + 1, 0, moved)
  return { ...song, sections }
}

/** `list` with the item `id` of `before` back in its place: after the nearest one it followed, or first. */
function putBack<T extends { id: string }>(list: T[], before: T[], id: string): T[] {
  const i = before.findIndex(x => x.id === id)
  if (i === -1 || list.some(x => x.id === id)) return list
  let at = 0
  for (let j = i - 1; j >= 0 && !at; j--) at = list.findIndex(x => x.id === before[j].id) + 1
  return [...list.slice(0, at), before[i], ...list.slice(at)]
}

/**
 * Undo of a removal: the section, bar or chord `id` of `before` goes back into the song as it
 * is now, so what was edited since stays. A chord whose bar is gone goes to its section's last.
 */
export function restoreRemoved(now: Song, before: Song, id: string): Song {
  if (before.sections.some(s => s.id === id)) return { ...now, sections: putBack(now.sections, before.sections, id) }
  const was = before.sections.find(s => s.measures.some(m => m.id === id || m.chords.some(c => c.id === id)))
  if (!was) return now
  const bar = was.measures.find(m => m.chords.some(c => c.id === id))
  return {
    ...now,
    sections: now.sections.map(s => {
      if (s.id !== was.id) return s
      if (!bar) return { ...s, measures: putBack(s.measures, was.measures, id) }
      if (s.measures.some(m => m.id === bar.id)) return { ...s, measures: s.measures.map(m => m.id === bar.id ? { ...m, chords: putBack(m.chords, bar.chords, id) } : m) }
      const last = s.measures.length - 1, chord = bar.chords.find(c => c.id === id)!
      return { ...s, measures: s.measures.map((m, i) => i === last ? { ...m, chords: [...m.chords, chord] } : m) }
    }),
  }
}

export function computeMeasureNumbers(song: Song): Map<string, number> {
  const map = new Map<string, number>()
  let n = 1
  for (const section of song.sections) {
    for (const measure of section.measures) {
      map.set(measure.id, n++)
    }
  }
  return map
}

export function parseProgressionText(text: string): string[] {
  return text.split(/[\s,\n|]+/).map(t => t.trim()).filter(Boolean)
}

/**
 * Splits a progression written as text into measures: `|` marks bar lines, as in a chord chart
 * ("Am G | C F" → two measures). Without bars, each chord gets its own measure. Nothing
 * between two bar lines is an empty measure ("Am | | C" → three). Not so the bar line that
 * opens or closes the chart, a double one (||), nor one that ends a line where the next begins.
 */
export function parseProgressionMeasures(text: string): string[][] {
  if (!text.includes('|')) return parseProgressionText(text).map(sym => [sym])
  const bars = text.replace(/\|[^\S\n]*\n\s*\|/g, '|').split(/\|+/).map(parseProgressionText)
  if (!bars[0].length) bars.shift()
  if (bars.length && !bars[bars.length - 1].length) bars.pop()
  return bars
}

/** Appends measures of chords to a section. An empty last measure is filled first. */
export function appendProgression(song: Song, sectionId: string, measures: string[][]): Song {
  return {
    ...song,
    sections: song.sections.map(s => {
      if (s.id !== sectionId) return s
      const kept = [...s.measures]
      const last = kept[kept.length - 1]
      const reuse = last && last.chords.length === 0
      if (reuse) kept.pop()
      const added: Measure[] = measures.map((syms, i) => ({
        id: i === 0 && reuse ? last.id : newId(),
        chords: syms.map(symbol => ({ id: newId(), symbol, valid: isValidChordSymbol(symbol) })),
      }))
      return { ...s, measures: [...kept, ...added] }
    })
  }
}

/**
 * A section's measures as written in text: "Am F | C G". A chord the text keeps in its place
 * keeps its id and the voicing it was captured with; the rest are new.
 */
export function replaceSectionProgression(song: Song, sectionId: string, measures: string[][]): Song {
  return {
    ...song,
    sections: song.sections.map(s => {
      if (s.id !== sectionId) return s
      const next: Measure[] = measures.map((syms, i) => {
        const old = s.measures[i]
        return {
          id: old?.id ?? newId(),
          chords: syms.map((symbol, j) => {
            const was = old?.chords[j]
            return was && was.symbol === symbol ? was : { id: newId(), symbol, valid: isValidChordSymbol(symbol) }
          }),
        }
      })
      return { ...s, measures: next.length ? next : [newMeasure()] }
    }),
  }
}

/**
 * A section as text, the way it is typed back: chords by spaces, measures by " | ". With an
 * empty measure at either end the text is framed in bar lines, or it would be lost.
 */
export function sectionAsText(section: Section, label: (symbol: string) => string = s => s): string {
  const bars = section.measures.map(m => m.chords.filter(c => c.symbol).map(c => label(c.symbol)).join(' '))
  if (bars.length < 2) return bars.join('')
  const text = bars.join(' | ').replace(/ {2,}/g, ' ')
  return bars[0] && bars[bars.length - 1] ? text : `| ${text.trim()} |`
}

export function computeDegree(chordSymbol: string, activeKey: string | null): string {
  if (!activeKey || !chordSymbol) return '—'
  return romanInKey(chordSymbol, activeKey)?.roman ?? '?'
}

export function isBorrowedChord(chordSymbol: string, activeKey: string | null): boolean {
  return romanInKey(chordSymbol, activeKey)?.isBorrowed ?? false
}

export const isValidChordSymbol = isKnownChord

const SEMITONE_NAMES_SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']

export function transposeSong(song: Song, semitones: number, targetKey?: string): Song {
  const names = keyPrefersSharps(targetKey) ? SEMITONE_NAMES_SHARP : PITCH_NAMES_FLAT
  const transposePart = (part: string): string => {
    const root = chordRoot(part)
    if (!root) return part
    return names[(((pitchClassOf(root) + semitones) % 12) + 12) % 12] + part.slice(root.length)
  }
  const transposeSymbol = (symbol: string): string =>
    symbol.split('/').map(transposePart).join('/')
  // Stored voicings move with the symbol, keeping their octave layout.
  const transposeNote = (note: string): string => {
    const midi = noteNameToMidi(note)
    if (midi === null) return note
    const t = midi + semitones
    return names[((t % 12) + 12) % 12] + (Math.floor(t / 12) - 1)
  }
  return {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => ({
        ...m,
        chords: m.chords.map(c => {
          const symbol = transposeSymbol(c.symbol)
          return {
            ...c, symbol, valid: isValidChordSymbol(symbol),
            ...(c.notes ? { notes: c.notes.map(transposeNote) } : {}),
          }
        })
      }))
    }))
  }
}

/** Drops chord slots still being typed (empty symbol): they live only in the open editor. */
export function withoutEmptyChords(song: Song): Song {
  return {
    ...song,
    sections: song.sections.map(s => ({
      ...s,
      measures: s.measures.map(m => ({ ...m, chords: m.chords.filter(c => c.symbol) }))
    }))
  }
}

export function detectForm(sectionNames: string[]): string {
  if (sectionNames.length === 0) return t('form.empty')
  const map = new Map<string, string>()
  let letter = 65
  const letters = sectionNames.map(name => {
    const key = name.trim().toLowerCase()
    if (!map.has(key)) map.set(key, String.fromCharCode(letter++))
    return map.get(key)!
  })
  const pattern = letters.join('')
  if (/^(AB)+$/.test(pattern)) return t('form.verseChorus', { p: pattern })
  if (/^AABA/.test(pattern)) return `AABA (${pattern})`
  if (/^(A+B+A+)$/.test(pattern)) return t('form.ternary', { p: pattern })
  if (pattern === 'A') return t('form.single')
  if (/^A+$/.test(pattern)) return t('form.strophic', { p: pattern })
  return `${pattern}`
}
