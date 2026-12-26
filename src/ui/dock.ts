// The panels on tessellae's board (vendor/tessellae.js): where each one is, the ready-made and saved
// layouts, floating panels and windows apart. Every panel is built once (ui/layout.ts) and kept in a
// store out of sight until the dock shows it; the dock moves the element, never draws it again.

import { t, getLang } from '../i18n/i18n'
import { documentFromGrids, factoryLayouts, panelTypes, presentation, FITTED, WIDTHS } from '../layout/dock'
import { MODULE_IDS, MODULE_SIZE, PRESET_IDS, type ModuleId, type PresetId } from '../layout/presets'
import { isStorageReadOnly, loadJSON } from './storage'
import { addWindow, byId } from './windows'
import { ICONS } from './icons'

const KEY = 'dock'

let dock: TslDock
let mounted: TslMounted | null = null
const listeners: (() => void)[] = []

const presenting = () => document.body.classList.contains('presenting')
/** A phone: one column, each panel as tall as its rows. */
const narrow = () => matchMedia('(max-width: 720px)').matches

// ─── Storage ─────────────────────────────────────────────────────────────────

/** localStorage, as the rest of the settings: exported and reset with them. A layout window writes nothing. */
const storage: TslStorage = {
  async load() {
    const raw = localStorage.getItem(KEY)
    // Not JSON: handed over as it is, for the dock to keep it apart
    if (raw !== null) try { return JSON.parse(raw) } catch { return raw }
    // The layouts of before the dock; their keys stay as they were
    return documentFromGrids(loadJSON<unknown>('layout', null), loadJSON<unknown>('layouts', {}), t('layout.mine'))
  },
  async save(doc) { if (!isStorageReadOnly()) localStorage.setItem(KEY, JSON.stringify(doc)) },
  // Read and written at once, so a layout another tab saved meanwhile is kept
  async update(change) {
    if (isStorageReadOnly()) return
    localStorage.setItem(KEY, JSON.stringify(change(loadJSON<unknown>(KEY, null))))
  },
  async backup(original) { if (!isStorageReadOnly()) localStorage.setItem(`${KEY}-unreadable`, typeof original === 'string' ? original : JSON.stringify(original)) },
  watch(changed) {
    if (isStorageReadOnly()) return () => {}
    const on = (e: StorageEvent) => { if (e.key === KEY && e.newValue !== null) changed() }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  },
}

// ─── Start and mount ─────────────────────────────────────────────────────────

/** Makes the dock and reads what was stored; the page is built after it. */
export async function startDock(): Promise<void> {
  dock = tessellae.createDock({
    types: panelTypes(id => t(`module.${id}`), id => ctx => {
      const root = byId(`mod-${id}`)!
      const store = byId('panel-store')!
      ctx.host.append(root)
      return {
        ...(FITTED.includes(id) ? { contentHeight: () => contentHeight(root) } : {}),
        dispose: () => store.append(root),
      }
    }),
    layouts: factoryLayouts(id => t(`layout.preset.${id}`)),
    widths: WIDTHS,
    presentations: [presentation()],
    storage,
    prefs: { closedWindow: 'place' },
  })
  await dock.ready
  dock.subscribe((now, before) => {
    // Only the document and the layout shown: a panel getting the focus moves nothing
    if (now.doc === before.doc && now.view.layout === before.view.layout) return
    mounted?.flush()
    paintSlots()
    listeners.forEach(f => f())
  })
}

export function mountPanels(container: HTMLElement) {
  mounted = tessellae.mountDock(dock, container, {
    lang: getLang(),
    messages: getLang() === 'es' ? tessellae.es : undefined,
    exportName: 'modus-layout',
    // Read at each change of size: while presenting the layout is drawn as it is
    board: { stackBelow: 721, get twoColumnsBelow() { return presenting() ? undefined : 1001 } },
    headerActions: headerButtons,
    windowSetup: win => addWindow(win),
  })
  mounted.flush()
  paintSlots()
  updateFit()
  matchMedia('(max-width: 720px)').addEventListener('change', updateFit)
}

/** Panels as tall as their content, but on a phone, where one that grew with a chord would push the piano from under the fingers, and while presenting. */
export function updateFit() { mounted?.setBoardFit(!presenting() && !narrow()) }

/** Calls back after the layout changes: panels moved, resized, shown or hidden, another layout. */
export function onLayoutChange(f: () => void) { listeners.push(f) }

/** What a panel's content needs, px: its body scrolls, so its size says nothing. */
function contentHeight(root: HTMLElement): number {
  const body = root.querySelector<HTMLElement>('.module-body')!
  const cs = root.ownerDocument.defaultView!.getComputedStyle(body)
  const kids = [...body.children] as HTMLElement[]
  // scrollHeight: a child that scrolls (Explanation) is as tall as the body, its content is not
  const px = kids.reduce((s, k) => s + k.scrollHeight, 0) + (parseFloat(cs.rowGap) || 0) * Math.max(0, kids.length - 1)
    + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
  return px * zoom()
}

/** The interface size chosen in Settings, 1 for 100 %. */
export const zoom = () => parseFloat(document.documentElement.style.getPropertyValue('--zoom')) || 1

// ─── Headers ─────────────────────────────────────────────────────────────────

// A panel's header has its ⋯, with the panel's options and, last, the dock's own (move, float, a window
// of its own), and × to hide it. In a floating window with several panels they follow the one shown
const slots = new Map<string, HTMLElement>()

function headerButtons(group: string, slot: HTMLElement) {
  slot.innerHTML = `
    <button type="button" class="module-more" aria-haspopup="true" aria-expanded="false">${ICONS.more}</button>
    <button type="button" class="module-close" tabindex="-1">×</button>`
  slots.set(group, slot)
  queueMicrotask(paintSlots)
  return () => { slots.delete(group) }
}

const layoutNow = () => dock.state.doc.layouts[dock.state.view.layout]

/** The panel a group shows. */
function shownIn(group: string): ModuleId | null {
  const l = layoutNow()
  const shown = (l.nodes[group]?.children ?? []).map(c => l.nodes[c]).filter(p => p?.instance && !p.hidden)
  const p = shown.find(x => x.instance === l.active[group]) ?? shown[0]
  return (p?.instance as ModuleId | undefined) ?? null
}

function paintSlots() {
  for (const [group, slot] of slots) {
    const id = shownIn(group)
    if (!id) continue
    const el = slot.closest<HTMLElement>('.tsl-group')
    if (el) el.dataset.panel = id
    const name = t(`module.${id}`)
    const more = slot.querySelector<HTMLElement>('.module-more')!
    more.dataset.menu = id
    more.title = t('menu.options')
    more.setAttribute('aria-label', t('menu.optionsOf', { name }))
    const close = slot.querySelector<HTMLElement>('.module-close')!
    close.dataset.close = id
    close.title = t('module.hide')
    close.setAttribute('aria-label', t('module.hide'))
  }
}

/** The dock's menu of a panel: move and resize it by steps, float it, send it to a window. */
export function openPanelMenu(anchor: HTMLElement, id: ModuleId) { mounted?.openPanelMenu(anchor, id) }

/** The dock's menu of layouts: export, import, lock, undo and redo, its preferences and keys. */
export function openLayoutMenu(anchor: HTMLElement) { mounted?.openLayoutMenu(anchor) }

// ─── Panels ──────────────────────────────────────────────────────────────────

const nodeOf = (id: ModuleId) => Object.values(layoutNow().nodes).find(n => n.kind === 'panel' && n.instance === id)

/** Whether a panel is in the layout and shown, on the board or in a window. */
export function isModuleShown(id: ModuleId): boolean {
  const n = nodeOf(id)
  return !!n && !n.hidden
}

export const shownModules = (): ModuleId[] => MODULE_IDS.filter(isModuleShown)

/** The board's cells that show a panel. */
function boardCells(): { grid: string; cells: TslCell[] } {
  const l = layoutNow()
  const grid = Object.values(l.nodes).find(n => n.kind === 'grid')
  if (!grid) return { grid: '', cells: [] }
  return { grid: grid.id, cells: (grid.cells ?? []).filter((_, i) => shownIn(grid.children![i]) !== null) }
}

/** Rows the board takes, for presentation to share the window's height among them. */
export const boardRows = () => boardCells().cells.reduce((m, c) => Math.max(m, c.row + c.rows), 0)

/** Shows a panel where it was in this layout, or at the bottom at its usual size; or hides it. */
export function showModule(id: ModuleId, shown: boolean) {
  if (shown === isModuleShown(id)) return
  if (!shown) { dock.dispatch({ type: 'panel.hide', instance: id }); return }
  if (nodeOf(id)) { dock.dispatch({ type: 'panel.show', instance: id }); return }
  const { grid } = boardCells()
  dock.dispatch({ type: 'panel.open', panelType: id, instance: id,
    at: { kind: 'cell', grid, cell: { col: 0, row: boardRows(), cols: MODULE_SIZE[id].w, rows: MODULE_SIZE[id].h } } })
}

// ─── Layouts ─────────────────────────────────────────────────────────────────

export type SavedLayout = { id: string; name: string }

/** The saved layouts, by name. */
export function savedLayouts(): SavedLayout[] {
  const { layouts, order } = dock.state.doc
  return order.filter(id => layouts[id] && !layouts[id].origin).map(id => ({ id, name: layouts[id].name ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const activeLayout = () => dock.state.view.layout

/** A ready-made layout changed since it was opened: it can go back to how it came. */
export const canResetLayout = () => !!layoutNow().origin && !!layoutNow().touched && !layoutNow().locked

export function resetLayout() { dock.dispatch({ type: 'layout.reset' }) }

export function openLayout(id: string) { if (id !== activeLayout()) dock.dispatch({ type: 'layout.switch', layout: id }) }

/** The layouts a window can show: the ready-made ones, then the saved ones by name. */
export function layoutChoices(): { id: string; label: string }[] {
  return [
    ...PRESET_IDS.map(p => ({ id: p as string, label: t(`layout.preset.${p}`) })),
    ...savedLayouts().map(l => ({ id: `saved:${l.name}`, label: l.name })),
  ]
}

/** A layout window's layout: a ready-made one's id or "saved:name". False when there is no such layout. */
export function useLayout(id: string): boolean {
  const found = (PRESET_IDS as readonly string[]).includes(id) ? id as PresetId
    : id.startsWith('saved:') ? savedLayouts().find(l => l.name === id.slice(6))?.id : undefined
  if (!found) return false
  openLayout(found)
  return true
}

/** One layout as it is now, to put it back later. */
function keep(id: string): TslDocument {
  const doc = dock.exportDocument()
  // The one in use is this one: a document that names a layout it does not have is refused
  return { ...doc, layouts: { [id]: doc.layouts[id] }, order: [id], byWidth: { [WIDTHS[0].id]: id } }
}

/** Puts back a layout kept before; the one shown stays, unless it was the one taken out. */
function putBack(kept: TslDocument, show: boolean) {
  const now = activeLayout()
  if (dock.dispatch({ type: 'layout.import', document: kept }).status === 'applied' && !show) openLayout(now)
}

/** Deletes a saved layout; returns what brings it back. */
export function deleteLayout(id: string): () => void {
  const kept = keep(id)
  const shown = activeLayout() === id
  dock.dispatch({ type: 'layout.remove', layout: id })
  return () => putBack(kept, shown)
}

/**
 * Saves the layout shown under a name, over the saved one that has it. Null when the name is empty or
 * a ready-made layout's; else `undo`, which brings back the one replaced.
 */
export function saveLayoutAs(name: string): { undo: (() => void) | null } | null {
  const same = savedLayouts().find(l => l.name.toLowerCase() === name.trim().toLowerCase())
  // Already the one shown: its changes are in it
  if (same && same.id === activeLayout()) return { undo: null }
  const kept = same ? keep(same.id) : null
  if (dock.dispatch({ type: 'layout.saveAs', name, ...(same ? { replace: same.id } : {}) }).status !== 'applied') return null
  return { undo: kept && (() => { dock.dispatch({ type: 'layout.remove', layout: same!.id }); putBack(kept, true) }) }
}
