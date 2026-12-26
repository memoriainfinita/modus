// The page can be in several windows: a panel sent to a window of its own (tessellae) is the same
// element in another document. What looks an element up or listens on the document goes through
// here, so it works wherever the panel is.

const roots: HTMLElement[] = []
const hooks: ((doc: Document) => void)[] = []
let last: Document | null = null

/** A panel's element, found by what is in it whatever window it is in. */
export function registerPanelRoot(el: HTMLElement) { roots.push(el) }

const elsewhere = () => roots.filter(r => r.ownerDocument !== document || !r.isConnected)

/** An element by its id: on the page, or in a panel that is in another window. */
export function byId(id: string): HTMLElement | null {
  const here = document.getElementById(id)
  if (here) return here
  for (const r of elsewhere()) {
    const el = r.id === id ? r : r.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
    if (el) return el
  }
  return null
}

/** Every element that matches, on the page and in the panels of other windows. */
export function queryAll<T extends Element = HTMLElement>(selector: string): T[] {
  const docs = new Set(elsewhere().map(r => r.ownerDocument))
  return [document, ...[...docs].filter(d => d !== document)].flatMap(d => [...d.querySelectorAll<T>(selector)])
}

/** Runs for the page's document now and for the one of each window a panel goes to: its listeners. */
export function forEachDocument(f: (doc: Document) => void) {
  hooks.push(f)
  if (typeof document !== 'undefined') f(document)
}

/** A window of a panel has opened. */
export function addWindow(win: Window) { hooks.forEach(f => f(win.document)) }

/** The document the user acted in last: where a message about it shows. */
export function activeDocument(): Document {
  return last?.defaultView && !last.defaultView.closed ? last : document
}

forEachDocument(doc => {
  for (const type of ['pointerdown', 'keydown'] as const) doc.addEventListener(type, () => { last = doc }, true)
})
