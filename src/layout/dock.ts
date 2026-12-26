// The panels and the ready-made layouts as tessellae takes them, and the layouts stored before it
// (keys `layout` and `layouts`, a grid each) turned into its document. The dock itself is mounted in
// ui/dock.ts.

import { COLS, parseGrid, type Cell, type Grid } from './grid'
import { MODULE_IDS, MODULE_SIZE, PRESETS, PRESET_IDS, type ModuleId } from './presets'

/** Height of a row of the board, px, before the interface size. */
export const ROW = 30

/** Text and list panels take the height of their content, at most their size in the layout; diagrams, the player and the metronome keep theirs. */
export const FITTED: readonly ModuleId[] = ['key', 'explain', 'history', 'song', 'tuner', 'progressions', 'ear', 'next']

/** One width class: MODUS draws its own phone and tablet, not tessellae's mobile view. */
export const WIDTHS: readonly TslWidthClass[] = [{ id: 'all' }]

type Create = (ctx: TslPanelContext) => TslPanelHandle

export function panelTypes(name: (id: ModuleId) => string, create?: (id: ModuleId) => Create): TslPanelType[] {
  return MODULE_IDS.map(id => ({
    id, name: () => name(id), single: true,
    size: { min: 160 },
    board: { cols: MODULE_SIZE[id].w, rows: MODULE_SIZE[id].h, minCols: 2, minRows: 2, fit: FITTED.includes(id) },
    ...(create ? { create: create(id) } : {}),
  }))
}

/** A board as MODUS always had it: 12 columns, and every panel up against the one above it. */
export const boardOf = (grid: Grid) => tessellae.build.board({ columns: COLS, rowHeight: ROW, compact: 'flow' },
  ...grid.map(c => [{ col: c.x, row: c.y, cols: c.w, rows: c.h }, c.id] as [TslCell, string]))

export function factoryLayouts(name: (id: typeof PRESET_IDS[number]) => string): TslFactoryLayout[] {
  return PRESET_IDS.map(id => ({ id, name: () => name(id), version: 1, presentation: 'board', main: boardOf(PRESETS[id]) }))
}

/** tessellae's board without its edges: floating windows and windows apart, nothing docked to a side. */
export const presentation = (): TslPresentation => ({ ...tessellae.boardPresentation, edges: false })

const signature = (g: Grid) => JSON.stringify([...g].map((c: Cell) => [c.id, c.x, c.y, c.w, c.h]).sort())

/**
 * The document for what was stored before tessellae: the saved layouts under their names, and the one
 * in use, which is one of them, a ready-made one, or a layout of its own called `mine`. Null when
 * nothing was stored.
 */
export function documentFromGrids(layout: unknown, layouts: unknown, mine: string): TslDocument | null {
  const own: { id: string; name: string; grid: Grid }[] = []
  if (layouts && typeof layouts === 'object') {
    for (const [name, value] of Object.entries(layouts)) {
      const grid = parseGrid(value, MODULE_IDS)
      if (grid && name.trim()) own.push({ id: `own-${own.length + 1}`, name: name.trim(), grid })
    }
  }
  const current = parseGrid(layout, MODULE_IDS)
  if (!own.length && !current) return null
  let active: string = 'standard'
  if (current) {
    const sig = signature(current)
    const same = PRESET_IDS.find(p => signature(PRESETS[p]) === sig) ?? own.find(o => signature(o.grid) === sig)?.id
    if (same) active = same
    else {
      active = `own-${own.length + 1}`
      let name = mine
      for (let n = 2; own.some(o => o.name.toLowerCase() === name.toLowerCase()); n++) name = `${mine} ${n}`
      own.push({ id: active, name, grid: current })
    }
  }
  const factories = [...factoryLayouts(p => p), ...own.map(o => ({ id: o.id, name: o.name, version: 1, presentation: 'board', main: boardOf(o.grid) }))]
  const dock = tessellae.createDock({ types: panelTypes(id => id), layouts: factories, widths: WIDTHS, presentations: [presentation()] })
  if (dock.state.view.layout !== active) dock.dispatch({ type: 'layout.switch', layout: active })
  const doc = dock.exportDocument()
  dock.dispose()
  // The saved ones are the user's, with a name, not ready-made ones with a layout to go back to
  const named = Object.fromEntries(own.map(o => {
    const { origin: _origin, touched: _touched, ...rest } = doc.layouts[o.id]
    return [o.id, { ...rest, name: o.name }]
  }))
  return { ...doc, layouts: { ...doc.layouts, ...named } }
}
