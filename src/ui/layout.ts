// Page structure: the toolbar, the menus and the panels' contents. Every panel is built once, in a store
// out of sight, and the dock shows it where the layout puts it (ui/dock.ts). Behaviour inside the panels
// is wired in app.ts.

import type { AppState } from '../types'
import { ALL_KEYS, CHURCH_MODES } from '../theory/keys'
import type { StringKey } from '../i18n/en'
import { GM_INSTRUMENT_GROUPS, getCurrentInstrument, getVolume } from '../audio/audio'
import { setGuitarControlsVisible } from '../diagrams/guitar'
import { ANALYSIS_FIELD_KEYS, fieldTooltip, fieldLabel, rowLabel } from '../detector/analysis-panel'
import type { AnalysisFieldKey } from '../detector/analysis-panel'
import { loadBool, save } from './storage'
import { escapeHtml } from './html'
import { showUndo, dismiss as dismissUndo } from './undo'
import { fitSvg } from './fit'
import { activeLayout, canResetLayout, deleteLayout, isModuleShown, mountPanels, onLayoutChange, openLayout, openLayoutMenu, openPanelMenu, resetLayout, saveLayoutAs, savedLayouts, showModule, shownModules, zoom } from './dock'
import { byId, forEachDocument, queryAll, registerPanelRoot } from './windows'
import { buildSettings } from './settings'
import { ICONS, LOGO } from './icons'
import { wirePopover } from './popover'
import { prefMenuHtml } from './pref-menu'
import { STAFF_CLEFS, STAFF_NAMES } from '../diagrams/staff'
import { PIANO_KEYS } from '../diagrams/piano'
import { ISO_LAYOUTS, ISO_SIZES, ISO_ORIENTATIONS, ISO_COLORS, ISO_LABELS, ISO_OCTAVES } from '../diagrams/iso'
import type { Command } from './commands'
import { instrumentLabel } from '../i18n/instruments'
import { VIEW_NAMES, VIEW_BACKGROUNDS } from '../view/channel'
import { WINDOW_PANELS } from '../view/mirror'
import type { ViewName, ViewBackground } from '../view/channel'
import { t, keyLabel } from '../i18n/i18n'
import { MODULE_IDS, MODULE_GROUPS, PRESET_IDS } from '../layout/presets'
import type { ModuleId } from '../layout/presets'
import { metronomeMenuHtml } from '../metronome/panel'

export type Panels = AppState['panels']

const viewLabel = (v: ViewName) => t(`view.${v}`)

const $ = (id: string) => byId(id)!

/** Whether the Strings panel shows its controls, as last left. */
export function loadPanels(): Panels {
  return { guitarControls: loadBool('panel-guitarControls', true) }
}

// ─── Page ────────────────────────────────────────────────────────────────────

export function renderLayout(_panels: Panels, fieldsVisible: Record<AnalysisFieldKey, boolean>) {
  $('app').innerHTML =
    buildToolbar() +
    '<div class="workspace">' +
    '<div class="work-main"><div id="midi-banner"></div>' +
    `<main id="dock" aria-label="${t('a11y.panels')}"></main>` +
    '</div></div>' +
    buildTabbar() +
    `<div class="menu-store">${buildMenus()}</div>` +
    `<div id="panel-store" hidden>${MODULE_IDS.map(id => modulePanel(id, fieldsVisible)).join('')}</div>` +
    buildSettings()
  for (const id of MODULE_IDS) registerPanelRoot($(`mod-${id}`))
  mountPanels($('dock'))
  renderLayoutMenu()
  onLayoutChange(renderLayoutMenu)
  wireLayoutMenu()
  wirePanelMenus()
  watchFittedDiagrams()
}

/** The Strings menu's Controls item flips its flag, persists it and re-applies visibility. */
export function wirePanelToggles(panels: Panels) {
  queryAll<HTMLButtonElement>('.menu-item[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => {
      const panel = btn.dataset.panel as keyof Panels
      panels[panel] = !panels[panel]
      save(`panel-${panel}`, panels[panel])
      applyPanelVisibility(panels)
    })
  })
}

export function applyPanelVisibility(panels: Panels) {
  setGuitarControlsVisible(panels.guitarControls)
  byId('guitar-container')?.classList.toggle('strings-bare', !panels.guitarControls)
  queryAll('.menu-item[data-panel="guitarControls"]')[0]?.setAttribute('aria-pressed', String(panels.guitarControls))
}

/**
 * Opens and closes the ⋯ menus of the panels: one at a time; a click outside or Esc closes it. A menu
 * goes over the page (a popover), under its button: the panel would cut it. A panel with no options of
 * its own opens the dock's menu.
 */
function wirePanelMenus() {
  let open: { btn: HTMLElement, menu: HTMLElement } | null = null
  const close = (focus = false) => {
    if (!open) return
    const { btn, menu } = open
    open = null
    menu.hidden = true
    if (menu.isConnected) menu.hidePopover?.()
    btn.setAttribute('aria-expanded', 'false')
    btn.closest('.tsl-group')?.classList.remove('module-menu-open')
    if (focus) btn.focus()
  }
  const place = () => {
    if (!open) return
    const { btn, menu } = open
    const win = btn.ownerDocument.defaultView!
    const r = btn.getBoundingClientRect(), z = zoom()
    menu.style.maxHeight = `${(win.innerHeight - 16) / z}px`
    const m = menu.getBoundingClientRect()
    const below = r.bottom + 4
    menu.style.left = `${Math.max(8, Math.min(r.right - m.width, win.innerWidth - m.width - 8)) / z}px`
    menu.style.top = `${Math.max(8, Math.min(below, win.innerHeight - m.height - 8)) / z}px`
  }
  forEachDocument(doc => {
    doc.addEventListener('click', e => {
      const target = e.target as HTMLElement
      const hide = target.closest<HTMLElement>('[data-close]')
      if (hide) { showModule(hide.dataset.close as ModuleId, false); return }
      const btn = target.closest<HTMLElement>('.module-more')
      if (btn) {
        const was = open?.btn === btn
        close()
        if (was) return
        const id = btn.dataset.menu as ModuleId
        const menu = byId(`menu-${id}`)
        if (!menu) { openPanelMenu(btn, id); return }
        menu.hidden = false
        menu.showPopover?.()
        btn.setAttribute('aria-expanded', 'true')
        btn.closest('.tsl-group')?.classList.add('module-menu-open')
        open = { btn, menu }
        place()
        // Opened from the keyboard (a click with no pointer, detail 0), the focus goes to its first option
        if ((e as MouseEvent).detail === 0) menu.querySelector<HTMLElement>('button, input, select')?.focus()
        return
      }
      const move = target.closest<HTMLElement>('[data-panel-move]')
      if (move && open) {
        const { btn } = open
        close()
        openPanelMenu(btn, move.dataset.panelMove as ModuleId)
        return
      }
      // composedPath: a menu that redraws its items on the click no longer contains the target
      if (open && !e.composedPath().includes(open.menu)) close()
    })
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(true) } }, true)
    // A menu that grows with an option, or the page moving under it
    doc.addEventListener('scroll', e => { if (open && !open.menu.contains(e.target as Node)) place() }, true)
    doc.defaultView?.addEventListener('resize', place)
  })
  onLayoutChange(() => { if (open && !open.btn.isConnected) close() })
}

// The bar: the key, a field for a chord or an order, two statuses (what comes in, with the
// computer keyboard's and the mic's icons while they are on; what sounds) that open their
// menus, the page (layout, presentation, view windows), Settings and Help. Each once.
function buildToolbar(): string {
  return `
    <div id="z1-toolbar" class="toolbar" role="toolbar" aria-label="${t('a11y.toolbar')}">
      <span class="brand" title="Modus">${LOGO}<span class="brand-name">modus</span></span>
      <div class="pop-anchor">
        <button id="btn-key" class="key-btn" title="${t('key.menu.title')}"><span id="key-btn-name"></span><span id="key-btn-auto" class="key-btn-auto"></span></button>
      </div>
      <div class="tb-search pop-anchor">
        ${ICONS.search}
        <input id="typed-chord" class="typed-chord" placeholder="${t('typed.placeholder')}" title="${t('typed.title')}" autocomplete="off" spellcheck="false"
          role="combobox" aria-expanded="false" aria-controls="cmd-results" aria-autocomplete="list">
        <kbd class="tb-kbd" aria-hidden="true">/</kbd>
        <div id="cmd-results" class="cmd-results" role="listbox" aria-label="${t('cmd.results')}" hidden></div>
      </div>
      <div class="tb-status">
        <div class="pop-anchor pop-end">
          <button id="btn-input-status" class="status-btn" title="${t('a11y.group.input')}"><span id="midi-status" class="midi-status">MIDI</span><span id="mode-status" class="status-sub"></span><span class="status-act" data-on="keyboard" title="${t('input.keyboard')}" hidden>${ICONS.keyboard}</span><span class="status-act" data-on="mic" title="${t('input.mic')}" hidden>${ICONS.mic}</span></button>
        </div>
        <div class="pop-anchor pop-end">
          <button id="btn-sound-status" class="status-btn" title="${t('a11y.group.sound')}"><span id="sound-status" class="sound-status"></span></button>
        </div>
        <span class="tb-sep tb-page" aria-hidden="true"></span>
        <div class="pop-anchor pop-end tb-page">
          <button id="btn-layout" class="ctrl-btn icon-btn ghost" title="${t('layout.title')}">${ICONS.layout}</button>
        </div>
        <button id="btn-present" class="ctrl-btn icon-btn ghost tb-page" title="${t('present.title')}">${ICONS.present}</button>
        <div class="pop-anchor pop-end tb-page">
          <button id="btn-views" class="ctrl-btn icon-btn ghost" title="${t('views.title')}">${ICONS.views}</button>
        </div>
        <span class="tb-sep tb-page" aria-hidden="true"></span>
        <button id="btn-settings" class="ctrl-btn icon-btn ghost" title="${t('set.title.button')}" aria-haspopup="dialog">${ICONS.settings}</button>
        <button id="btn-help" class="ctrl-btn icon-btn ghost help-q" title="${t('help.title')}">?</button>
      </div>
    </div>`
}

// On a phone the page's buttons of the top bar give way to a bar along the bottom, in reach of the thumb, each icon
// with its name; its menus rise from the bottom as sheets (ui/popover.ts). What a phone has no
// use for stays out: the computer keyboard and the view windows for OBS.
function buildTabbar(): string {
  const tab = (id: string, icon: string, label: string, attrs = '') =>
    `<button id="${id}" class="tab-btn"${attrs}>${icon}<span class="tab-label">${escapeHtml(label)}</span></button>`
  return `
    <nav id="tabbar" class="tabbar" aria-label="${t('a11y.tabbar')}">
      ${tab('tab-input', ICONS.midi, t('tab.input'))}
      ${tab('tab-sound', ICONS.sound, t('tab.sound'))}
      ${tab('tab-mic', ICONS.mic, t('tab.mic'), ' data-act="mic"')}
      ${tab('tab-layout', ICONS.layout, t('tab.panels'))}
      ${tab('tab-more', ICONS.more, t('tab.more'))}
    </nav>`
}

// The menus start in a store, closed; each opens under the button pressed (ui/popover.ts).
// A list of choices stands for each select, which stays hidden as the value's holder.
function buildMenus(): string {
  return `
    <div id="input-menu" class="view-menu pop-menu" role="group" aria-label="${t('a11y.group.input')}">
      <div class="view-menu-title">${t('input.playWith')}</div>
      <select id="midi-device" class="ctrl-select" hidden aria-label="${t('a11y.midiDevice')}"></select>
      <div id="midi-device-list" class="choice-list" role="group" aria-label="${t('a11y.midiDevice')}"></div>
      <button id="menu-keyboard" class="choice-row" data-act="keyboard" title="${t('keyboard.title')}">${ICONS.keyboard}<span>${t('input.keyboard')}</span><span id="keyboard-status" class="choice-hint"></span></button>
      <button id="menu-mic" class="choice-row" data-act="mic" title="${t('mic.title')}">${ICONS.mic}<span>${t('input.mic')}</span></button>
      <div class="view-menu-title">${t('a11y.group.mode')}</div>
      <div class="seg seg-full" role="group" aria-label="${t('a11y.group.mode')}">
        <button id="btn-normal" class="mode-btn" data-mode="normal" title="${t('mode.normal.title')}">${t('mode.normal')}</button>
        <button id="btn-hold" class="mode-btn" data-mode="hold" title="${t('mode.hold.title')}">${t('mode.hold')}</button>
        <button id="btn-arpeggio" class="mode-btn" data-mode="arpeggio" title="${t('mode.arpeggio.title')}">${t('mode.arpeggio')}</button>
      </div>
      <div id="mode-hint" class="view-menu-hint"></div>
    </div>
    <div id="sound-menu" class="view-menu pop-menu sound-menu" role="group" aria-label="${t('a11y.group.sound')}">
      <div class="sound-row">
        <button id="btn-play-chord" class="play-btn" title="${t('audio.play.title')}">${ICONS.play}</button>
        <input id="audio-volume" type="range" min="0" max="1" step="0.05" value="${getVolume()}" title="${t('audio.volume.title')}" aria-label="${t('audio.volume.title')}" class="volume-slider">
        <span id="volume-value" class="choice-hint"></span>
      </div>
      <div id="audio-progress" class="audio-progress" title="${t('audio.title')}">
        <div id="audio-progress-fill" class="audio-progress-fill"></div>
        <span id="audio-status" class="audio-status">${t('audio.idle')}</span>
      </div>
      <input id="instrument-filter" class="ctrl-select" placeholder="${t('sound.filter')}" aria-label="${t('sound.filter')}" autocomplete="off" spellcheck="false">
      <select id="audio-instrument" hidden title="${t('audio.instrument.title')}">
        ${GM_INSTRUMENT_GROUPS.map(g =>
          `<optgroup label="${t(g.label)}">${g.instruments.map(i =>
            `<option value="${i}"${i === getCurrentInstrument() ? ' selected' : ''}>${escapeHtml(instrumentLabel(i))}</option>`
          ).join('')}</optgroup>`
        ).join('')}
      </select>
      <div id="instrument-list" class="choice-list choice-scroll" role="group" aria-label="${t('audio.instrument.title')}"></div>
    </div>
    <div id="key-menu" class="view-menu pop-menu key-menu" role="group" aria-label="${t('a11y.key')}">
      <select id="key-select" hidden aria-label="${t('a11y.key')}">
        <option value="">${t('key.auto')}</option>
        ${ALL_KEYS.map(k => `<option value="${k}">${keyLabel(k)}</option>`).join('')}
      </select>
      <div class="key-menu-top">
        <button id="key-auto" class="choice-chip" title="${t('key.auto.title')}">${t('key.autoShort')}</button>
        <span id="auto-key-label" class="auto-key-label"></span>
      </div>
      <div class="seg" role="group" aria-label="${t('a11y.key')}">
        <button class="mode-btn" data-keymode="major">${t('key.majorCap')}</button>
        <button class="mode-btn" data-keymode="minor">${t('key.minorCap')}</button>
      </div>
      <div class="key-modes" role="group" aria-label="${t('key.modes')}">
        ${CHURCH_MODES.map(m => `<button class="choice-chip" data-keymode="${m.toLowerCase()}" title="${escapeHtml(t('key.mode.title', { mode: t(`key.mode.${m.toLowerCase()}` as StringKey) }))}">${t(`key.mode.${m.toLowerCase()}` as StringKey)}</button>`).join('')}
      </div>
      <div id="key-grid" class="key-pick-grid"></div>
      <div class="view-menu-hint">${t('key.menu.hint')}</div>
    </div>
    <div id="layout-menu" class="view-menu pop-menu"></div>
    <div id="more-menu" class="view-menu pop-menu">
      <button id="more-present" class="choice-row">${ICONS.present}<span>${t('tab.present')}</span></button>
      <div class="view-menu-title">${t('views.save')}</div>
      ${exportRows()}
    </div>
    <div id="view-menu" class="view-menu pop-menu">
      <div class="view-menu-title" title="${escapeHtml(t('views.windows.hint'))}">${t('views.windows')}</div>
      <div id="window-list" class="window-list"></div>
      <div class="view-menu-title" title="${escapeHtml(t('views.hint'))}">${t('views.single')}</div>
      <div class="choice-chips">${VIEW_NAMES.map(v => `<button class="choice-chip" data-view="${v}">${viewLabel(v)}</button>`).join('')}</div>
      <div class="view-menu-title" title="${escapeHtml(t('views.bg.hint'))}">${t('views.background')}</div>
      <div class="choice-chips" role="group" aria-label="${t('views.background')}">${(Object.keys(VIEW_BACKGROUNDS) as ViewBackground[]).map(b =>
        `<button class="choice-chip" data-view-bg="${b}" aria-pressed="false">${t(`views.bg.${b}`)}</button>`).join('')}</div>
      <div class="view-menu-title" title="${escapeHtml(t('views.panels.hint'))}">${t('views.panels')}</div>
      <div class="choice-chips" role="group" aria-label="${t('views.panels')}">${WINDOW_PANELS.map(p =>
        `<button class="choice-chip" data-window-panels="${p}" aria-pressed="false">${t(`views.panels.${p}`)}</button>`).join('')}</div>
    </div>`
}

/** A diagram saved as SVG or PNG: in the view menu, and in More on a phone. */
const exportRows = () => (['staff', 'cof', 'guitar', 'piano', 'iso'] as const).map(v => `
  <div class="view-menu-export"><span>${viewLabel(v)}</span>
    <button class="ctrl-btn" data-export="${v}" data-format="svg">SVG</button>
    <button class="ctrl-btn" data-export="${v}" data-format="png">PNG</button>
  </div>`).join('')

// ─── Panels ──────────────────────────────────────────────────────────────────

// A panel's options live in a ⋯ menu of its header, out of sight until asked for
const item = (id: string, label: string, title = '', on?: boolean) =>
  `<button type="button" id="${id}" class="menu-item"${on !== undefined ? ` aria-pressed="${on}"` : ''}${title ? ` title="${escapeHtml(title)}"` : ''}><span class="menu-check" aria-hidden="true"></span><span class="menu-label">${escapeHtml(label)}</span></button>`
const steps = (minus: string, plus: string) =>
  `<div class="menu-row"><span class="menu-label">${t('menu.size')}</span>
    <button type="button" id="${minus}" class="menu-step" title="${t('ctrl.smaller')}">−</button>
    <button type="button" id="${plus}" class="menu-step" title="${t('ctrl.larger')}">+</button></div>`
const heading = (text: string) => `<div class="menu-heading">${escapeHtml(text)}</div>`

/** The options in a panel's ⋯ menu, then its preferences (also in Settings); '' for a panel without any. */
function panelMenu(id: ModuleId, fieldsVisible: Record<AnalysisFieldKey, boolean>): string {
  const own = ownMenu(id, fieldsVisible)
  const prefs = prefMenuHtml(id)
  const options = own && prefs ? `${own}<div class="menu-sep"></div>${prefs}` : own || prefs
  return options && `${options}<div class="menu-sep"></div>
    <button type="button" class="menu-item menu-action" data-panel-move="${id}" title="${escapeHtml(t('menu.move.title'))}"><span class="menu-label">${t('menu.move')}</span></button>`
}

// The diagrams that save to a file: in their own ⋯ menu, as SVG or PNG on a transparent ground
const EXPORTABLE = ['staff', 'cof', 'guitar', 'piano', 'iso'] as const
const exportMenu = (id: typeof EXPORTABLE[number]) => `<div class="menu-sep"></div>
  <div class="menu-row" title="${escapeHtml(t('views.save'))}"><span class="menu-label">${t('menu.export')}</span>
    <button type="button" class="menu-step menu-export" data-export="${id}" data-format="svg">SVG</button>
    <button type="button" class="menu-step menu-export" data-export="${id}" data-format="png">PNG</button></div>`

function ownMenu(id: ModuleId, fieldsVisible: Record<AnalysisFieldKey, boolean>): string {
  const own = ownMenuBody(id, fieldsVisible)
  return (EXPORTABLE as readonly string[]).includes(id) ? own + exportMenu(id as typeof EXPORTABLE[number]) : own
}

function ownMenuBody(id: ModuleId, fieldsVisible: Record<AnalysisFieldKey, boolean>): string {
  switch (id) {
    case 'staff': return `
      ${heading(t('menu.clef'))}
      <div class="menu-chips" role="group" aria-label="${t('menu.clef')}" title="${t('staff.clef.title')}">${STAFF_CLEFS.map(c =>
        `<button type="button" class="menu-chip" data-clef="${c}" data-label="${escapeHtml(`${t('menu.clef')}: ${t(`staff.clef.${c}`)}`)}" aria-pressed="false">${t(`staff.clef.${c}`)}</button>`).join('')}</div>
      ${heading(t('menu.staffNames'))}
      <div class="menu-chips" role="group" aria-label="${t('menu.staffNames')}" title="${t('staff.names.title')}">${STAFF_NAMES.map(n =>
        `<button type="button" class="menu-chip" data-staff-names="${n}" data-label="${escapeHtml(`${t('menu.staffNames')}: ${t(`staff.names.${n}`)}`)}" aria-pressed="false">${t(`staff.names.${n}`)}</button>`).join('')}</div>
      ${item('btn-staff-prev', t('menu.prev'), t('staff.prev.title'))}`
    case 'piano': return `
      ${heading(t('menu.pianoKeys'))}
      <div class="menu-chips" role="group" aria-label="${t('menu.pianoKeys')}" title="${t('piano.keys.title')}">${PIANO_KEYS.map(k =>
        `<button type="button" class="menu-chip" data-piano-keys="${k}" data-label="${escapeHtml(`${t('menu.pianoKeys')}: ${t(`piano.keys.${k}`)}`)}" aria-pressed="false">${t(`piano.keys.${k}`)}</button>`).join('')}</div>
      ${item('btn-piano-prev', t('menu.prev'), t('piano.prev.title'))}${item('btn-piano-scale', t('menu.scale'), t('piano.scale.title'))}`
    case 'iso': return isoMenu()
    case 'analysis': return `
      ${steps('btn-analysis-minus', 'btn-analysis-plus')}
      ${heading(t('menu.fields'))}
      <div class="menu-grid">${ANALYSIS_FIELD_KEYS.map(f =>
        `<button type="button" id="btn-field-${f}" class="menu-item${fieldsVisible[f] ? ' active' : ''}" aria-pressed="${fieldsVisible[f]}" data-label="${escapeHtml(fieldLabel(f))}" data-name="${escapeHtml(rowLabel(f))}"><span class="menu-check" aria-hidden="true"></span><span class="menu-label">${escapeHtml(fieldTooltip(f))}</span></button>`
      ).join('')}</div>`
    case 'cof': return `
      ${item('btn-cof-flat', t('menu.flat'), t('cof.flat.title'))}
      ${item('btn-cof-sharp', t('menu.sharp'), t('cof.sharp.title'))}
      <div class="menu-sep"></div>
      ${item('btn-cof-minor', t('menu.minor'), t('cof.minor.title'))}
      ${item('btn-cof-deg', t('menu.degrees'), t('cof.degrees.title'))}
      ${item('btn-cof-7', t('menu.sevenths'), t('cof.sevenths.title'))}`
    case 'key': return `
      ${steps('btn-key-minus', 'btn-key-plus')}
      ${item('btn-key-7', t('menu.sevenths'), t('keyPanel.sevenths.title'))}
      ${item('btn-key-neg', t('menu.negative'), t('keyPanel.neg.title'))}
      ${item('btn-key-par', t('menu.parallel'), t('keyPanel.par.title'))}
      ${item('btn-key-usual', t('menu.usualBorrowings'), t('keyPanel.usual.title'))}
      ${item('btn-key-colt', t('menu.coltrane'), t('keyPanel.colt.title'))}`
    case 'metronome': return metronomeMenuHtml()
    case 'guitar': return `<div id="strings-menu"></div><div class="menu-sep"></div><button type="button" class="menu-item" data-panel="guitarControls"><span class="menu-check" aria-hidden="true"></span><span class="menu-label">${t('menu.controls')}</span></button>`
    default: return ''
  }
}

// The isomorphic keyboard's options: each a row of chips (the one in use pressed), the
// custom layout's two intervals and the centre note with − and +
function isoMenu(): string {
  const chips = (name: string, attr: string, values: readonly string[]) => `
    ${heading(t(`iso.${name}` as StringKey))}
    <div class="menu-chips" role="group" aria-label="${t(`iso.${name}` as StringKey)}" title="${escapeHtml(t(`iso.${name}.title` as StringKey))}">${values.map(v =>
      `<button type="button" class="menu-chip" data-${attr}="${v}" data-label="${escapeHtml(`${t(`iso.${name}` as StringKey)}: ${t(`iso.${name}.${v}` as StringKey)}`)}" aria-pressed="false">${t(`iso.${name}.${v}` as StringKey)}</button>`).join('')}</div>`
  const stepper = (id: string, label: string, title: string) =>
    `<div class="menu-row" title="${escapeHtml(title)}"><span class="menu-label">${escapeHtml(label)}</span>
      <button type="button" id="${id}-down" class="menu-step" aria-label="${escapeHtml(`${label}: ${t('iso.down')}`)}">−</button>
      <span id="${id}-value" class="menu-value" aria-live="polite"></span>
      <button type="button" id="${id}-up" class="menu-step" aria-label="${escapeHtml(`${label}: ${t('iso.up')}`)}">+</button></div>`
  return `
    ${chips('layout', 'iso-layout', ISO_LAYOUTS)}
    <div id="iso-custom">
      ${stepper('iso-right', t('iso.right'), t('iso.right.title'))}
      ${stepper('iso-up-right', t('iso.upRight'), t('iso.upRight.title'))}
    </div>
    ${chips('size', 'iso-size', ISO_SIZES)}
    ${stepper('iso-center', t('iso.center'), t('iso.center.title'))}
    ${chips('orientation', 'iso-orientation', ISO_ORIENTATIONS)}
    ${chips('colors', 'iso-colors', ISO_COLORS)}
    ${chips('labels', 'iso-labels', ISO_LABELS)}
    ${chips('octaves', 'iso-octaves', ISO_OCTAVES)}
    <div class="menu-sep"></div>
    ${item('btn-iso-links', t('iso.links'), t('iso.links.title'))}
    ${item('btn-iso-scale', t('menu.scale'), t('iso.scale.title'))}`
}

function moduleBody(id: ModuleId): string {
  switch (id) {
    case 'chord': return '<div id="chord-summary"></div>'
    case 'staff': return '<div id="staff-container" class="fit"></div>'
    case 'analysis': return '<div id="analysis-content"></div>'
    case 'cof': return '<div id="cof-container" class="fit"></div>'
    case 'guitar': return '<div id="guitar-container"></div>'
    case 'key': return '<div id="key-container"></div>'
    case 'explain': return '<div id="explain-container"></div>'
    case 'next': return '<div id="next-container"></div>'
    case 'metronome': return '<div id="metronome-container"></div>'
    case 'progressions': return '<div id="progressions-container"></div>'
    case 'ear': return '<div id="ear-container"></div>'
    case 'player': return '<div id="player-container"></div>'
    case 'tuner': return '<div id="tuner-container"></div>'
    case 'piano': return '<div id="piano-container" class="fit"></div>'
    case 'iso': return '<div id="iso-container" class="fit"></div>'
    case 'velocity': return '<div id="velocity-container"></div>'
    case 'history': return '<div id="zone2-content"></div>'
    case 'song': return '<div id="zone3-content"></div>'
  }
}

/** A panel's content: its ⋯ menu, closed, and its body. The header is the dock's (ui/dock.ts). */
function modulePanel(id: ModuleId, fieldsVisible: Record<AnalysisFieldKey, boolean>): string {
  const menu = panelMenu(id, fieldsVisible)
  return `
    <div id="mod-${id}" class="module module-${id}" data-module="${id}">
      ${menu ? `<div id="menu-${id}" class="module-menu" popover="manual" role="group" aria-label="${t('menu.optionsOf', { name: t(`module.${id}`) })}" hidden>${menu}</div>` : ''}
      <div class="module-body">${moduleBody(id)}</div>
    </div>`
}

// Diagrams fill their panel: each SVG drawn into a .fit container scales to it.
function watchFittedDiagrams() {
  const fitAll = (el: HTMLElement) => {
    // abcjs fixes the height of the element it draws into and leaves part of its canvas empty
    el.style.height = ''
    const svgs = el.id === 'guitar-container' ? el.querySelectorAll('.strings-drawing svg') : el.querySelectorAll(':scope > svg')
    svgs.forEach(svg => fitSvg(svg as SVGSVGElement, el.id === 'staff-container'))
  }
  const containers = queryAll('.fit, #guitar-container')
  const observer = new MutationObserver(records => {
    const touched = new Set(records.map(r => (r.target as HTMLElement).closest<HTMLElement>('.fit, #guitar-container')))
    touched.forEach(el => el && fitAll(el))
  })
  containers.forEach(el => observer.observe(el, { childList: true, subtree: true }))
}

// ─── Layout menu ─────────────────────────────────────────────────────────────

function renderLayoutMenu() {
  const menu = document.getElementById('layout-menu')
  if (!menu) return
  const on = (id: string) => ` aria-pressed="${id === activeLayout()}"${id === activeLayout() ? ' class="ctrl-btn active-mode"' : ' class="ctrl-btn"'}`
  // Drawn again after each change: the box or the button in use keeps the focus
  const f = document.activeElement as HTMLElement | null
  const held = f && menu.contains(f) ? ['preset', 'saved', 'module', 'layoutDo'].flatMap(k => f.dataset[k] ? [`[data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${CSS.escape(f.dataset[k]!)}"]`] : [])[0] : undefined
  menu.innerHTML = `
    <div class="view-menu-title">${t('layout.presets')}</div>
    <div class="layout-presets">
      ${PRESET_IDS.map(p => `<button${on(p)} data-preset="${p}" title="${t(`layout.preset.${p}.title`)}">${t(`layout.preset.${p}`)}</button>`).join('')}
    </div>
    ${savedLayouts().length ? `<div class="view-menu-title">${t('layout.saved')}</div>` : ''}
    ${savedLayouts().map(l => `
      <div class="layout-saved-row">
        <button${on(l.id)} data-saved="${escapeHtml(l.name)}" data-layout-id="${escapeHtml(l.id)}">${escapeHtml(l.name)}</button>
        <button class="ctrl-btn" data-delete="${escapeHtml(l.name)}" data-layout-id="${escapeHtml(l.id)}" title="${t('layout.delete')}">×</button>
      </div>`).join('')}
    <div class="layout-save-row">
      <input id="layout-name" class="ctrl-select" placeholder="${t('layout.name')}" maxlength="40">
      <button id="layout-save" class="ctrl-btn">${t('layout.save')}</button>
    </div>
    <div class="layout-save-row">
      <button class="ctrl-btn" data-layout-do="reset" title="${t('layout.reset.title')}"${canResetLayout() ? '' : ' disabled'}>${t('layout.reset')}</button>
      <button class="ctrl-btn" data-layout-do="more" title="${t('layout.more.title')}" aria-haspopup="menu">${t('layout.more')}</button>
    </div>
    <div class="view-menu-title">${t('layout.panels')}</div>
    ${MODULE_GROUPS.map(g => `
    <div class="layout-group-title">${t(`layout.group.${g.id}`)}</div>
    <div class="layout-modules">
      ${g.modules.map(id => `
        <label class="layout-module"><input type="checkbox" data-module="${id}"${isModuleShown(id) ? ' checked' : ''}> ${t(`module.${id}`)}</label>`).join('')}
    </div>`).join('')}
    <div class="view-menu-hint">${t('layout.hint')}</div>`
  if (held) menu.querySelector<HTMLElement>(held)?.focus()
}

function wireLayoutMenu() {
  const menu = $('layout-menu')
  wirePopover(menu, [$('btn-layout'), $('tab-layout')])
  menu.addEventListener('click', e => {
    e.stopPropagation()
    const el = e.target as HTMLElement
    const preset = el.closest<HTMLElement>('[data-preset]')?.dataset.preset
    const saved = el.closest<HTMLElement>('[data-saved]')?.dataset.layoutId
    const del = el.closest<HTMLElement>('[data-delete]')
    const act = el.closest<HTMLElement>('[data-layout-do]')?.dataset.layoutDo
    if (preset) openLayout(preset)
    else if (saved) openLayout(saved)
    else if (del) showUndo(t('layout.deleted', { name: del.dataset.delete! }), deleteLayout(del.dataset.layoutId!))
    else if (act === 'reset') resetLayout()
    else if (act === 'more') openLayoutMenu(menu.querySelector<HTMLElement>('[data-layout-do="more"]')!)
    else if (el.id === 'layout-save') saveCurrentAs()
  })
  menu.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'layout-name') saveCurrentAs() })
  menu.addEventListener('change', e => {
    const box = (e.target as HTMLElement).closest<HTMLInputElement>('input[data-module]')
    if (!box) return
    const id = box.dataset.module as ModuleId
    showModule(id, box.checked)
    box.checked = isModuleShown(id)   // a locked layout takes no change
  })
}

/** The layouts and the panels as orders for the bar's field. */
export function layoutCommands(): Command[] {
  const hint = t('layout.presets')
  return [
    ...PRESET_IDS.map(p => ({ label: t('cmd.layout', { name: t(`layout.preset.${p}`) }), hint, run: () => openLayout(p) })),
    ...savedLayouts().map(l => ({ label: t('cmd.layout', { name: l.name }), hint, run: () => openLayout(l.id) })),
    ...(canResetLayout() ? [{ label: t('layout.reset'), hint, run: resetLayout }] : []),
    ...MODULE_IDS.map(id => {
      const shown = isModuleShown(id)
      const name = t(`module.${id}`)
      return { label: t(shown ? 'cmd.hide' : 'cmd.show', { name }), hint: t('layout.panels'), run: () => showModule(id, !shown) }
    }),
  ]
}

/** The options in the ⋯ menus of the panels shown, as orders: each presses its item. */
export function panelMenuCommands(): Command[] {
  return shownModules().flatMap(id => {
    const menu = byId(`menu-${id}`)
    if (!menu) return []
    const panel = t(`module.${id}`)
    return [...menu.querySelectorAll<HTMLElement>('.menu-item:not([data-panel-move]), .menu-step, .menu-chip')].map(el => {
      const text = el.classList.contains('menu-step') ? `${t('menu.size')} ${el.textContent}` : el.dataset.label ?? (el.querySelector('.menu-label') ?? el).textContent ?? ''
      return { label: `${panel}: ${text.trim()}`, hint: el.getAttribute('aria-pressed') === 'true' ? t('cmd.on') : t('cmd.menu'), run: () => el.click() }
    })
  })
}

function saveCurrentAs() {
  const input = document.getElementById('layout-name') as HTMLInputElement | null
  const name = input?.value.trim()
  if (!name) { input?.classList.add('invalid'); return }
  dismissUndo()   // an Undo still on offer would write over what is saved now
  const done = saveLayoutAs(name)
  if (!done) { input!.classList.add('invalid'); return }
  if (done.undo) showUndo(t('layout.replaced', { name }), done.undo)
}
