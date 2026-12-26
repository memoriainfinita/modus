import { describe, it, expect } from 'vitest'
import { compact, parseGrid, overlaps, clampCell, COLS } from '../src/layout/grid'
import type { Grid } from '../src/layout/grid'
import { PRESETS, PRESET_IDS, MODULE_IDS, MODULE_GROUPS } from '../src/layout/presets'

const noOverlap = (g: Grid) => g.every(a => g.every(b => !overlaps(a, b)))
const at = (g: Grid, id: string) => g.find(c => c.id === id)!

describe('grid', () => {
  it('keeps a cell inside the columns and above its minimum size', () => {
    expect(clampCell({ id: 'a', x: 11, y: -3, w: 4, h: 1 })).toEqual({ id: 'a', x: 8, y: 0, w: 4, h: 2 })
    expect(clampCell({ id: 'a', x: 0, y: 0, w: 40, h: 3 }).w).toBe(COLS)
  })

  it('panels rise into free rows and never overlap', () => {
    const g = compact([{ id: 'a', x: 0, y: 5, w: 6, h: 2 }, { id: 'b', x: 0, y: 9, w: 6, h: 2 }])
    expect(at(g, 'a').y).toBe(0)
    expect(at(g, 'b').y).toBe(2)
  })

  it('reads a stored grid, dropping what it does not know', () => {
    const g = parseGrid([{ id: 'chord', x: 0, y: 0, w: 3, h: 3 }, { id: 'chord', x: 3, y: 0, w: 3, h: 3 },
      { id: 'nope', x: 0, y: 0, w: 3, h: 3 }, { id: 'staff', x: 'a', y: 0, w: 3, h: 3 }, null], MODULE_IDS)
    expect(g).toEqual([{ id: 'chord', x: 0, y: 0, w: 3, h: 3 }])
    expect(parseGrid('x', MODULE_IDS)).toBeNull()
    expect(parseGrid([], MODULE_IDS)).toBeNull()
  })
})

describe('presets', () => {
  it('lay known panels out without overlap, already compact', () => {
    for (const id of PRESET_IDS) {
      const g = PRESETS[id]
      expect(g.every(c => (MODULE_IDS as readonly string[]).includes(c.id)), id).toBe(true)
      expect(noOverlap(g), id).toBe(true)
      expect(g.every(c => c.x + c.w <= COLS), id).toBe(true)
      expect(compact(g).map(c => [c.id, c.y]).sort(), id).toEqual(g.map(c => [c.id, c.y]).sort())
    }
  })

  it('the layout menu lists every panel once, under harmony, practice or tools', () => {
    const listed = MODULE_GROUPS.flatMap(g => [...g.modules])
    expect([...listed].sort()).toEqual([...MODULE_IDS].sort())
    expect(MODULE_GROUPS.find(g => g.id === 'tools')!.modules).toEqual(['tuner', 'player', 'metronome'])
  })

  it('in standard the tools come last, after the history and the song', () => {
    const rows = (id: string) => PRESETS.standard.find(c => c.id === id)!.y
    for (const tool of ['tuner', 'player', 'metronome']) expect(rows(tool)).toBeGreaterThan(rows('song'))
  })

  it('standard shows every panel but Velocity, Next and Isomorphic, the chord across the top', () => {
    expect(PRESETS.standard.map(c => c.id).sort()).toEqual(MODULE_IDS.filter(id => id !== 'velocity' && id !== 'next' && id !== 'iso').sort())
    expect(PRESETS.standard.find(c => c.id === 'chord')).toMatchObject({ x: 0, y: 0, w: 12 })
  })
})
