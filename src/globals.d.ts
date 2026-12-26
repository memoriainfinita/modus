declare const UMT: {
  parseNote: (str: string, defaultOctave?: number) => any
  parseChordSymbol: (symbol: string, tuning?: any) => any
  parseScaleSymbol: (symbol: string, tuning?: any) => {
    getNotes: (octaves?: number) => { name: string }[]
    getDiatonicChords: (type?: 'triad' | 'seventh') => any[]
  }
  getFretboardVoicings: (chord: any, tuning: readonly number[]) => any[]
  getFretboardScale: (scale: any, tuning: readonly number[], options?: { maxFret?: number }) => { frets: number[][]; degrees: number[][]; baseFret: number; root: string; tuning: string[] }
  getFretboardScaleShapes: (scale: any, tuning: readonly number[], options: { system: '3nps' | 'caged' }) => { name: string; frets: number[][]; degrees: number[][]; baseFret: number; startDegree: number; span: number; root: string; tuning: string[] }[]
  GUITAR_STANDARD: readonly number[]
  GUITAR_DROPPED_D: readonly number[]
  GUITAR_OPEN_G: readonly number[]
  Harmony: {
    detectChords: (notes: any[]) => string[]
    analyzeSlash: (chordOrNotes: any) => { type: 'inversion' | 'upper-structure' | 'polychord' | 'hybrid'; upperStructure?: { name: string }; lowerRoot?: { name: string }; lowerChord?: { name: string }; resultingTensions?: string[] }
    detectChordsScored: (notes: any[]) => { name: string; root: string; bass: string; quality: string; score: number; rootInBass: boolean; omitted: string[]; tensions: string[] }[]
    analyzeProgression: (chords: any[], key: string, opts?: { spelling?: 'key' | 'written'; durations?: number[]; beatsPerBar?: number; style?: 'blues' }) => { analysis: any[]; modulations: any[]; harmonicRhythm: number; harmonicRhythmUnit?: 'per-bar' | 'per-chord' }
    analyzeCadence: (c1: any, c2: any, key: string) => string
    getSuggestedScales: (chord: any) => { scale: string; hint?: string }[]
    getColtraneAxis: (key: string) => { root: string; majorThirds: [string, string, string] }
    getNegativeHarmony: (chord: any, key: string) => any
    getBorrowedChords: (key: string, opts?: { type?: 'triad' | 'seventh' }) => { chord: any; sourceMode: string; brightness: number; function: string; characteristic: boolean; common?: boolean }[]
    checkVoiceLeading: (chordA: any[], chordB: any[], ruleset?: 'strict' | 'contemporary' | 'species', context?: { keySymbol?: string; chordA?: any; chordB?: any }) => { type: string; voices: number[]; message: string }[]
  }
  FiguredBass: {
    fromChord: (chord: any, bassNote: any) => string
  }
  KeyDetection: {
    detect: (notes: any[], durations?: readonly number[], options?: { profile?: string; modes?: boolean }) => { key: string; confidence: number }[]
  }
  getSubstitutions: (chord: any, key: string) => any[]
  PROGRESSIONS: Record<string, { name: string; romanNumerals: string[]; description: string; style: string; defaultKey?: string; mode?: 'major' | 'minor' }>
  getProgression: (id: string, key: string) => any[]
  parseRomanProgression: (numerals: string, key: string) => any[]
  analyzeVoicing: (notes: any[], chord?: any) => {
    chord: string; voices: { note: string; degree: string | null }[]
    bass: string; bassDegree: string | null; inversion: number | null
    position: 'close' | 'open' | null; drop: string | null
    doubled: string[]; omitted: string[]; added: string[]
  }
  findScalesForNotes: (notes: any[], opts?: { tonic?: string; tonicOnly?: boolean; limit?: number }) => { name: string; root: string; type: string; notes: string[]; extra: string[]; tier: number }[]
  RHYTHMIC_CYCLES: Record<string, { name: string; tradition: 'hindustani' | 'carnatic' | 'flamenco' | 'aksak'; beats: number; groups: number[]; source: string }>
  cycleStrokes: (cycle: any) => ('sam' | 'tali' | 'khali' | 'accent' | 'beat')[]
  cycleCounts: (cycle: any) => number[]
  CLAVE_PATTERNS: Record<string, { name: string; steps: readonly boolean[]; description: string }>
  Polyrhythm: { euclidean: (pulses: number, steps: number) => boolean[] }
  getUpperStructures: (dominantChord: any) => { triad: { name: string; getNotes: () => { name: string }[] }; tensions: string[]; label: string }[]
  NeoRiemannian: { P: (chord: any) => any | null; L: (chord: any) => any | null; R: (chord: any) => any | null }
  SetTheory: {
    getPitchClasses: (notes: any[]) => number[]
    primeForm: (pcs: number[]) => number[]
    intervalVector: (pcs: number[]) => number[]
    getForteNumber: (pcs: number[]) => string
  }
  spellPitchInKey: (stepsFromA4: number, key: string) => string
  spellChord: (chord: any, rootName?: string) => string[]
  spellChordInKey: (chord: any, key: string) => any
  localizeNoteName: (name: string, language: 'en' | 'es', long?: boolean) => string
  Solfege: { movableDo: (note: any, key: string, options?: { syllables?: 'si' | 'ti' }) => string }
  formatChordSymbol: (chord: any, opts?: { style?: 'standard' | 'symbols' | 'short'; roots?: 'letters' | 'solfege' }) => string
  chordLongName: (chord: any, language?: 'en' | 'es') => string
  scaleName: (name: string, language?: 'en' | 'es', options?: { roots?: 'letters' | 'solfege' }) => string
  cadenceName: (cadence: string, language?: 'en' | 'es', options?: { short?: boolean }) => string
  substitutionTypeName: (type: string, language?: 'en' | 'es') => string
  translateSymbol: (input: string, aliases: Record<string, string>) => string
  SOLFEGE_ROOTS: Record<string, string>
  QUALITY_ALIASES_ES: Record<string, string>
}

declare const Notae: {
  renderPiano: (chord: { name: string; keys: string[]; colors?: string[]; highlights?: ('dot' | 'key' | 'both' | null)[]; root?: string; range?: { from: string; to: string } }, opts?: any) => string
  /** frets per string; `dotColors` / `dotLabels` parallel to them (notae 5a3ae1b). */
  renderFretboard: (chord: any, opts?: any) => string
  /** The isomorphic grid (notae 5ba68c2): cells laid out to fill an area, then drawn. */
  hexGrid: (opts: { layout: string | { right: number; upRight: number }; width: number; height: number; cellSize: number; center?: number; orientation?: 'rows' | 'columns' }) => NotaeHexGrid
  renderHexGrid: (grid: NotaeHexGrid, chord?: {
    classes?: (NotaeHexKey | null | undefined)[]
    notes?: Record<number, NotaeHexKey>
    links?: number[]
  }, opts?: any) => string
}
type NotaeHexGrid = { cells: { q: number; p: number; x: number; y: number; note: number }[]; cellSize: number; orientation: 'rows' | 'columns'; width: number; height: number }
type NotaeHexKey = { fill?: string; text?: string; stroke?: string; label?: string; bold?: boolean }

declare const ABCJS: {
  renderAbc: (target: string | HTMLElement, abc: string, options?: any) => any[]
}

declare const Soundfont: {
  instrument: (
    audioCtx: AudioContext,
    name: string,
    options?: { soundfont?: string; destination?: AudioNode; nameToUrl?: (name: string) => string }
  ) => Promise<{
    play: (note: number | string, when?: number, options?: { duration?: number; gain?: number }) => any
    stop: () => void
  }>
}

// ─── tessellae: what MODUS uses of it (its packages have the whole types) ─────

type TslCell = { col: number; row: number; cols: number; rows: number }
type TslWidthClass = { id: string; max?: number; mobile?: boolean }
type TslNode = { id: string; kind: string; parent: string | null; children?: readonly string[]; cells?: readonly TslCell[]; instance?: string; hidden?: boolean }
type TslLayout = { id: string; name?: string; origin?: { factory: string; version: number }; touched?: boolean; locked?: boolean; nodes: Readonly<Record<string, TslNode>>; roots: readonly string[]; active: Readonly<Record<string, string>> }
type TslDocument = { layouts: Readonly<Record<string, TslLayout>>; order: readonly string[]; instances: Readonly<Record<string, { type: string }>> } & Record<string, unknown>
type TslState = { doc: TslDocument; view: { layout: string } }
type TslPresentation = { id: string; edges?: boolean } & Record<string, unknown>
type TslFactoryLayout = { id: string; name?: string | (() => string); version?: number; presentation?: string; main: unknown }
type TslPanelContext = { host: HTMLElement; instance: string; signal: AbortSignal }
type TslPanelHandle = { visible?: (on: boolean) => void; contentHeight?: () => number; dispose?: () => void }
type TslPanelType = {
  id: string; name: string | (() => string); single?: boolean; size?: { min?: number }
  board?: { cols?: number; rows?: number; minCols?: number; minRows?: number; fit?: boolean }
  create?: (ctx: TslPanelContext) => TslPanelHandle
}
type TslStorage = {
  load: () => Promise<unknown>
  save: (doc: TslDocument) => Promise<void>
  update?: (change: (stored: unknown) => TslDocument) => Promise<void>
  backup: (original: unknown, reason: string) => Promise<void>
  watch?: (changed: () => void) => () => void
}
type TslCommand = { type: string } & Record<string, unknown>
type TslDock = {
  readonly state: TslState
  readonly ready: Promise<{ ok: boolean }>
  dispatch: (c: TslCommand) => { status: 'applied' | 'rejected' | 'pending'; reason?: string }
  subscribe: (f: (now: TslState, before: TslState) => void) => () => void
  layoutName: (id: string) => string | undefined
  exportDocument: () => TslDocument
  dispose: () => void
}
type TslMounted = {
  openLayoutMenu: (anchor: HTMLElement) => void
  openPanelMenu: (anchor: HTMLElement, instance: string) => void
  setBoardFit: (on: boolean) => void
  flush: () => void
  dispose: () => void
}

declare const tessellae: {
  build: { board: (options: { columns?: number; rowHeight?: number; compact?: boolean | 'flow' }, ...widgets: [TslCell, string][]) => unknown }
  boardPresentation: TslPresentation
  createDock: (options: {
    types: TslPanelType[]; layouts: TslFactoryLayout[]; widths?: readonly TslWidthClass[]; presentations?: TslPresentation[]
    storage?: TslStorage; prefs?: { resize?: 'live' | 'release'; closedWindow?: 'float' | 'place' }
  }) => TslDock
  mountDock: (dock: TslDock, container: HTMLElement, options?: {
    lang?: string; messages?: unknown; exportName?: string; hiddenPrefs?: string[]
    board?: { readonly stackBelow?: number; readonly twoColumnsBelow?: number }
    headerActions?: (group: string, slot: HTMLElement) => (() => void) | void
    windowSetup?: (win: Window) => (() => void) | void
    onError?: (error: unknown) => void
  }) => TslMounted
  es: unknown
}
