import { describe, it, expect } from 'vitest'
import { documentFromGrids, factoryLayouts, panelTypes, presentation, FITTED, WIDTHS } from '../src/layout/dock'
import { MODULE_IDS, PRESETS, PRESET_IDS } from '../src/layout/presets'
import type { Grid } from '../src/layout/grid'

const storage = (stored: unknown): TslStorage => ({ load: async () => stored, save: async () => {}, backup: async () => { throw new Error('not readable') } })

async function open(stored: unknown = null) {
  const dock = tessellae.createDock({ types: panelTypes(id => id), layouts: factoryLayouts(id => id), widths: WIDTHS, presentations: [presentation()], storage: storage(stored) })
  expect(await dock.ready).toEqual({ ok: true })
  return dock
}

/** The board of a layout as a grid: what is shown, by id. */
function gridOf(dock: TslDock, id = dock.state.view.layout) {
  const l = dock.state.doc.layouts[id]
  const board = Object.values(l.nodes).find(n => n.kind === 'grid')!
  return board.children!.flatMap((g, i) => {
    const p = l.nodes[l.nodes[g].children![0]], c = board.cells![i]
    return p.hidden ? [] : [{ id: p.instance!, x: c.col, y: c.row, w: c.cols, h: c.rows }]
  }).sort((a, b) => a.id.localeCompare(b.id))
}
const sorted = (g: Grid) => [...g].sort((a, b) => a.id.localeCompare(b.id))

describe('the layouts on the dock', () => {
  it('the ready-made ones keep every panel in its cell, and there is no mobile one of tessellae\'s', async () => {
    const dock = await open()
    expect(dock.state.doc.order).toEqual([...PRESET_IDS])
    expect(dock.state.view.layout).toBe('standard')
    for (const id of PRESET_IDS) expect(gridOf(dock, id), id).toEqual(sorted(PRESETS[id]))
  })

  it('hiding a panel closes the gap it leaves; shown again, everything is back in its place', async () => {
    const dock = await open()
    dock.dispatch({ type: 'panel.hide', instance: 'key' })
    dock.dispatch({ type: 'panel.hide', instance: 'explain' })
    expect(gridOf(dock).find(c => c.id === 'piano')!.y).toBe(14)
    dock.dispatch({ type: 'panel.show', instance: 'key' })
    dock.dispatch({ type: 'panel.show', instance: 'explain' })
    expect(gridOf(dock)).toEqual(sorted(PRESETS.standard))
  })

  it('text panels take the height of their content; the diagrams, the player and the metronome keep theirs', () => {
    const fit = panelTypes(id => id).filter(p => p.board!.fit).map(p => p.id)
    expect(fit.sort()).toEqual([...FITTED].sort())
    for (const id of ['chord', 'staff', 'cof', 'guitar', 'piano', 'iso', 'player', 'metronome']) expect(fit).not.toContain(id)
  })
})

describe('layouts stored before the dock', () => {
  const mine: Grid = [{ id: 'chord', x: 0, y: 0, w: 12, h: 3 }, { id: 'piano', x: 2, y: 3, w: 8, h: 6 }]
  const other: Grid = [{ id: 'staff', x: 0, y: 0, w: 6, h: 8 }, { id: 'cof', x: 6, y: 0, w: 6, h: 8 }]

  it('nothing stored, or nothing usable: nothing to convert', () => {
    expect(documentFromGrids(null, {}, 'My layout')).toBeNull()
    expect(documentFromGrids('x', { Bad: [{ id: 'nope' }] }, 'My layout')).toBeNull()
  })

  it('the saved ones keep their names and cells; the one in use, changed, becomes one of the user\'s', async () => {
    const dock = await open(documentFromGrids(mine, { Lesson: other }, 'My layout'))
    const own = dock.state.doc.order.filter(id => !dock.state.doc.layouts[id].origin)
    expect(own.map(id => dock.state.doc.layouts[id].name)).toEqual(['Lesson', 'My layout'])
    expect(gridOf(dock, own[0])).toEqual(sorted(other))
    expect(dock.state.view.layout).toBe(own[1])
    expect(gridOf(dock)).toEqual(sorted(mine))
    // The ready-made ones are there too, as they come
    for (const id of PRESET_IDS) expect(gridOf(dock, id), id).toEqual(sorted(PRESETS[id]))
  })

  it('the one in use is not made twice when it is a ready-made or a saved one', async () => {
    const study = await open(documentFromGrids(PRESETS.study, { Lesson: other }, 'My layout'))
    expect(study.state.view.layout).toBe('study')
    expect(study.state.doc.order.length).toBe(PRESET_IDS.length + 1)
    const saved = await open(documentFromGrids(other, { Lesson: other }, 'My layout'))
    expect(saved.state.doc.layouts[saved.state.view.layout].name).toBe('Lesson')
  })

  it('a saved layout already called as the one in use would be: another name', async () => {
    const dock = await open(documentFromGrids(mine, { 'My layout': other }, 'My layout'))
    expect(dock.state.doc.layouts[dock.state.view.layout].name).toBe('My layout 2')
  })

  it('any panel there is converts', async () => {
    const all: Grid = MODULE_IDS.map((id, i) => ({ id, x: 0, y: i * 3, w: 12, h: 3 }))
    expect(gridOf(await open(documentFromGrids(all, null, 'My layout')))).toEqual(sorted(all))
  })
})
