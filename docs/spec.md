# Modus — Design Spec
_Rev 11 · 2026-12-26_

Purpose, design and behaviour. Stack, build and commands: `README.md`. UMT API contract: `docs/umt-contract.md`. What is open: `state.md`.

## Purpose

See and understand the harmony of what you play, in real time. Modus aims to be a complete, professional, useful, universal and didactic app. No marketing or profit goals.

**Uses**
- Studying theory and harmony
- Transcribing songs: seeing the harmony of what you work out
- Composing: trying progressions, documenting the structure of a piece
- Teaching: explaining concepts and giving examples in class
- Making videos and other content about music

**For whom:** any musician, from learners to teachers and content creators.

**Universal** means all of:
- With or without a MIDI controller; on desktop, phone or tablet
- In English and Spanish
- Accessible by keyboard and screen reader
- Not limited to Western tonal harmony: other systems, modes and tunings. This is the aim and it is **not built yet**: the key menu offers major, minor and the church modes, and only the metronome's cycles come from other traditions. UMT has ragas, maqamat, EDOs and Scala; what Modus would show is not designed (see Out of scope)

**Didactic:** the app does not only name things (V7/V, borrowed from dorian); it can explain what they mean.

All theory comes from UMT, developed for Modus. What UMT lacks is added to UMT, never worked around in Modus.

## Structure

The core is the **Detector**: input → chord detection → harmonic analysis, shown at once. A chord history extends it over time. The song builder (chart, form strip, sections as text, songs as tabs, playing the song) is part of the app; it was frozen on 2026-10-10 and reopened on 2026-10-13.

## Design principles

**Information density over decoration.** The app exposes everything UMT can compute. Each field can be shown or hidden. Theory added to UMT reaches Modus through a pin bump.

**Two ways to look.** The full view is for studying; presentation (P) is for teaching and recording: the layout with no controls, filling the screen.

**Quiet and neutral.** Neutral black (#141414, panels #1d1d1d) and one accent, parchment #d9c9a3, for what is on, focus, terms and cadences. Colour carries meaning only: the harmonic function (tonic green, subdominant amber, dominant red) and borrowed chords. Quiet controls: a panel's options sit in its ⋯ menu, panels have no border and are 10 px apart, icons are line icons, each control appears once. Destructive actions run at once and offer Undo, never a confirmation. Plain CSS (`src/styles.css`). Four themes (see Theme).

**User-configurable.** Every panel can be moved, resized and hidden on the board, floated over the page or given a window of its own; layouts, visible fields and options persist in localStorage.

**Serverless, the data is the user's.** Pure HTML + JS from any static host. No backend, no account; songs live in the browser or in the user's files.

## Browser compatibility

Web MIDI: Chrome, Edge, Firefox (Firefox asks for permission per site). Safari has none. Tried by hand: Chrome and Firefox on desktop, Chrome on a phone (installed, microphone included). Not tried: Safari and iOS, a real tablet.

Without Web MIDI a dismissible warning says a controller cannot connect. Song builder, CoF and history keep working.

## Layout

Single page (see Theme): the bar on top, which stays, and under it the board, which scrolls. The board is [tessellae](https://github.com/memoriainfinita/tessellae)'s (`vendor/tessellae.js`; mounted in `ui/dock.ts`, its panels and layouts in `layout/dock.ts`): 12 columns and rows of 30 px, panels 10 px apart that snap to it. Every panel is built once, in a store out of sight, and the dock moves its element to where the layout puts it. The panels a moved one lands on go below it, and each rises to the one above it, never past it, so they never overlap; a hidden panel leaves no gap, and shown again it goes back to its place. Diagrams (staff, circle, strings, piano) scale to fill their panel, so a panel's size is its diagram's size.

**A panel's header:** its handle (⠿, seen when the panel is pointed at or the handle has the focus), its title, ⋯ and × to hide it. It is dragged by the handle or the title and resized from its corner. ⋯ has the panel's options and, last, **Move and window…**, the dock's own menu, which a panel without options opens at once: move and resize it by steps, without dragging; float it over the page; give it a window of its own; let it fill the board.

**A panel in a window of its own** keeps working: it is the same element in another document. What looks an element up or listens on the document goes through `ui/windows.ts` (`byId`, `queryAll`, `forEachDocument`), so shortcuts, menus, the computer keyboard and the on-screen piano work there. The window closed, the panel goes back to its place; after a reload a button offers to open it again.

**Panels fit what they show** (`FITTED` in `layout/dock.ts`, `contentHeight` in `ui/dock.ts`): the layout keeps each panel's full height; what is drawn is the rows each text or list panel (Key, Explanation, History, Song, Tuner, Progressions, Ear training, Next) needs for its content, at least three and at most its size in the layout. Empty, such a panel stays small; filled, it grows and the ones under it move. Diagrams, the player and the metronome keep their size. While a panel is dragged, and while presenting, the layout is drawn at its own sizes.

Panels (18): Chord (name, card, alternatives), Staff, Analysis, Explanation, Next, Circle of fifths, Strings, Key, Piano, Isomorphic, Velocity, Progressions, Ear training, Player, Tuner, Metronome, History, Song. A stored layout with the Fretboard panel of before (now the strings panel's Neck view) drops it.

The layout menu (▦ in the bar):
- **Layouts:** Standard (every panel but Velocity, Next and Isomorphic: the chord as a header across the page, the four diagrams under it, the key and its explanation, then the piano, the practice panels, the history and the song, and the tools last: player, tuner and metronome), Study (key and analysis large, with Next and ear training), Class (the chord and its history across the top, then staff, circle, strings and piano, large, and Next; made to be presented with P), Transcription (the player and tuner on top, history and song next to piano and strings), Recording (chord, staff, strings, piano). Each keeps what is changed in it; **Reset** brings back the one shown as it came
- **Saved:** the layout shown saved under a name; opened or deleted from the menu, and changed as it is used. Deleting one, or saving over it, offers Undo. A ready-made layout's name is not taken
- **More…:** the dock's menu: undo and redo of the layout's changes, lock, save the layout to a file and open one, the dock's preferences and keys
- **Panels:** a box per panel to show or hide it, under three headings (`MODULE_GROUPS` in `layout/presets.ts`): Harmony (chord, staff, analysis, explanation, next, circle, strings, key, piano, isomorphic, velocity, history, song), Practice (progressions, ear training) and Tools (tuner, player, metronome), which work beside the analysis, not as part of it; a panel shown again goes back to its place in the layout, or to the bottom, at its usual size, when the layout never had it

The layouts are kept in localStorage (`dock`, tessellae's document), exported and reset with the settings; two tabs keep each other's. The layouts stored before the dock (`layout`, `layouts`) are read when there is no `dock` (`documentFromGrids`): the saved ones with their names, and the one in use as the ready-made or saved one it is, or as "My layout"; those keys are left as they were. A document that cannot be read is kept apart (`dock-unreadable`) and Standard opens.

**Phone** (720 px wide or less): the same panels in one column, in layout order (top to bottom, left to right); each keeps the rows it has in the layout (tessellae's `stackBelow`) and a text that does not fit scrolls inside it (nothing is fitted, so a panel that grew with a chord does not push the piano from under the fingers); the chord, first on the page, keeps its height auto; no dragging.

**Between 721 and 1000 px** (a tablet upright) the page has two columns (tessellae's `twoColumnsBelow`; before it the 12-column grid gave a 190 px column at 768 px, the circle 148 px wide with text under 5 px). The panels go in layout order, top to bottom and left to right: a panel that is 7 columns wide or more in the layout takes both columns, the others go in pairs, both as tall as the taller, and a narrow panel with no partner (the next is wide, or it is the last) takes both. Each panel keeps the rows it has in the layout and nothing is fitted to content, as on a phone; panels are not dragged or resized there and the stored layout is not changed. Not while presenting, which draws the layout as it is. Above 1000 px the 12-column grid, at 720 px or less the single column.

**Touch:** each finger on the on-screen piano holds its own key, so a chord can be pressed with several; on a phone the piano shows two octaves (C3–B4), widened to every note shown. A long press on a history chip removes it, as a right click does; a tap on a song chord shows its buttons, which a mouse gets on hover. No double-tap zoom (the circle sets a key with two taps); buttons, selects and chips are at least 34 px with a coarse pointer, and the corner that resizes a panel is larger.

## Detector

### The bar

**The bar**, left to right (`buildToolbar` in `ui/layout.ts`, wired in `app.ts`); each control appears once, and there is no side rail (it was removed on 2026-10-26). Below 1000 px the brand's name, the playing mode and the `/` hint hide:
- **Key:** the key in use, marked "auto" when it is read from what is played. It opens the key menu: Auto, Major or Minor, the church modes (Dorian, Phrygian, Lydian, Mixolydian, Locrian), and the twelve tonics in the order of their signatures. A mode is a key as UMT reads it (since 0.9): its chords keep the function of their degree, a diatonic dominant seventh is the mode's own; its tonic is spelled as the degree of its parent major (C# Dorian, not Db Dorian), its signature that major's (the staff writes `K:Ddor`), and on the circle the diatonic block is the parent major's with the tonic marked on its ring. On Auto the key detected drives the whole app; the choice belongs to the open song (see Song).
- **Field (/):** a chord or an order (`ui/commands.ts`). A chord name, in letters or in solfège (Am7, Lam7), is offered first as "Play …": Enter shows and plays it like a chord picked from history, and an unknown name is marked red. Any other text finds the orders whose name has a word starting with each word typed, without regard to case or accents: a mode, the computer keyboard, the microphone, a key, a layout, showing or hiding a panel, every option of the panels' ⋯ menus, playing the chord, sending it to the song, clearing the history, letting go of a held chord (Esc), presentation, a view window, saving a diagram, Settings and each of its rows (it opens Settings on that row), Help, the guided tour, an instrument. So whatever has only a key or a gesture can be done by touch too. The arrows move through the list and Enter does the one marked; Esc closes the list, and then leaves the field.
- **Input status:** the device in use, with a dot (green connected, grey none, red disconnected), and the mode; the computer keyboard's and the microphone's icons show in it while they are on. It opens the input menu, which also turns the computer keyboard (M) and the microphone on.
- **Sound status:** the instrument, with a dot for the soundfont (amber waiting for a gesture, green ready, red failed). It opens the sound menu.
- **The page:** ▦ (layouts and panels), ⛶ (P, presentation) and ⧉ (view windows).
- **⚙ (,):** Settings (see Settings). **? :** help: the keys, mouse gestures, what each panel is for, the guided tour. On a touch screen without a mouse or trackpad (no fine pointer, taken as no keyboard) the keys and the mouse give way to the touch gestures, first; on a phone help fills the screen.

**The bottom bar** takes the page's buttons on a phone (`buildTabbar` in `ui/layout.ts`), always in view, in reach of the thumb, each icon with its name: Input, Sound, Mic, Panels, More. What a phone has no use for stays out: the computer keyboard, and the view windows for OBS. Panels is the layout menu; More holds presentation and saving a diagram (SVG, PNG).

**Menus** (`ui/popover.ts`): one open at a time, below the bar's button that opened it; a press outside or Esc closes it. Lists of buttons stand for the selects, which stay hidden as the holders of the values. On a phone the input, sound, layout and More menus, from the bottom bar or from the top bar's statuses, rise from the bottom as sheets across the screen, over a dimmed page, with touch-sized rows; a swipe down on the handle at their top closes them too. There the input menu leaves out the computer keyboard, and the layout menu shows the layouts and then each panel as a switch, without saving a layout or the hint on dragging (panels are not dragged on a phone).
- **Input:** the MIDI devices (updated on connect and disconnect; Firefox reports neither, so the list is rescanned every 2 s while the page is visible, and on focus; the device the user picks, or the first one used, is preferred by name and taken back when it reappears, and a fallback used meanwhile does not replace it), the computer keyboard with its octave and velocity, the microphone, and the mode: Normal, Hold, Arpeggio, which apply to every input (controller, computer keyboard, on-screen piano), with what the one chosen does.
- **Sound:** play (▶, same as Space), volume, the soundfont's status, and the instruments by family with a search; the names are the General MIDI ones, in Spanish in the Spanish interface (`i18n/instruments.ts`).

The bar keeps what is touched while playing; setup (MIDI channels and out, language, theme…) is in Settings.

### MIDI input

`navigator.requestMIDIAccess()` on load. Denied: non-blocking banner.

| Mode | Behaviour |
|---|---|
| Normal | Chord shown while ≥1 note is held; updates on every note-on/off |
| Hold | Chord stays after all keys are released; the next note-on after a full release starts a new chord |
| Arpeggio | Note-ons accumulate until 1.2 s pass with no new note; then the display clears. Note-off is ignored |

Changing mode drops the notes held by the previous mode. Esc drops the notes Hold or Arpeggio keep, and any the controller never let go. The mode is kept without Web MIDI too. A controller unplugged, or changed for another, lets go of its keys and pedal: their release will never come.

### Input without a controller

Both go through the same path as MIDI: modes, sound, spelling in the key, history, MIDI fill.

**Computer keyboard** (⌨ or M; M or Esc to stop), laid out like Ableton Live's and Logic's: home row A S D F G H J K L Ñ ' = white keys from C, W E · T Y U · O P = black keys; Z / X octave down / up (C1–C7), C / V velocity −/+20 (default C4, velocity 100); Tab = sustain pedal. Keys are read by physical position (`event.code`), so any keyboard language works. While on, the keys it uses never reach the shortcuts. Each key sounds while held; leaving the window releases everything. Laptop keyboards may not register more than two or three keys at once: Arpeggio builds bigger chords.

**On-screen piano:** press a key to play it (velocity 90). Normal and Arpeggio: like a controller key, it sounds while pressed. Hold: each click adds the note to the chord and a second click takes it out, so a chord is built note by note with the mouse; a controller phrase replaces it.

**Spelling.** MIDI has no spelling of its own: with a key (selected, or detected on Auto) everything the controller plays is written in that key, through UMT (`spellPitchInKey`, `spellChordInKey`, `spellChord`): chord names and readings, notes, the single note, intervals, the staff and the diagrams. G#m in E major, Abm in C minor. Key notes take the key's letters; chromatic notes follow the harmonic chromatic scale without needless double accidentals; chord tones are named by interval (Cm7b5: Gb). A key change rewrites what is on screen. A chord picked from history, song or CoF keeps the spelling it was given, and its notes are named by interval. History chips are shown in the current key. Without a key, MIDI input stays in flats.

### Detection

| Notes active | Shown |
|---|---|
| 0 (Hold) | Last state kept |
| 0 (Normal) | Panel cleared |
| 1 | Note name + octave + MIDI number |
| 2 | Interval name + semitones + inversion |
| ≥3 | Chord detection via UMT `detectChordsScored`, best reading first; readings may leave out the fifth, so shells (G B F → G7) are named |

Every source — MIDI, history, song, CoF, arrow keys — goes through the same detector path; analysis and diagrams derive from it.

### Chord summary

The Chord panel, a header across the page in Standard: the chord's name, sized by the panel's height and shrunk to its width (`fitChordName`, after each chord and on resize), its notes (pitch class), its degree and its function in the function's colour, the cadence from the chord before ("from G7 · V7 · Authentic"), and the other readings of the same notes as chips. A fixed card beside the name has three rows, Position, Voicing and Degrees ("R 3 ♭7 ♯9": each member once from the bass up, a note outside the chord as "+E"; "—" for a row UMT cannot read), from `analyzeVoicing` (`voicingCard` in `detector/analyzer.ts`); beside the name where it fits, under it in a narrow panel. The chord's header and the diagrams' (staff, circle, piano, velocity) float over the panel and are seen on hover or focus; panels whose text starts at the top keep theirs in place, and on touch and on a phone all stay. Selecting one (click or `1`–`9`) switches the whole analysis to it. A note or an interval is shown the same way. In a narrow panel the line from the chord before is left out (the cadence stays in Analysis) and the rest goes on two lines.

One colour code for harmony across the app, the function: tonic green, subdominant amber, dominant red; a chord with no function in the key is drawn in a neutral tone. The quality is read in the name.

### Analysis fields

Key reference: the key selector (or the detected key on Auto).

| Field | Source |
|---|---|
| Roman numeral | `analyzeProgression`; secondary dominants written `V7/x` |
| Harmonic function | Tonic / Subdominant / Dominant / Unknown |
| Figured bass | `FiguredBass.fromChord` |
| Voicing | `analyzeVoicing` on the notes played: inversion, close / open, drop 2 / 3, doubled, missing (`no 5`) and added notes |
| Diatonic / borrowed | Source mode shown |
| Suggested scales | `Harmony.getSuggestedScales` |
| Fits | `findScalesForNotes`: scales holding every note on screen, the key's tonic first, fewest added notes first; the chromatic scale left out. For single notes and intervals, the melody played note by note: the pitch classes struck since the last chord, Esc or a pause over 6 s, shown in brackets |
| Substitutions | `getSubstitutions` |
| Cadence | `Harmony.analyzeCadence` against the previous chord |
| P/L/R | Neo-Riemannian moves from the previous triad: the shortest chain of UMT's `NeoRiemannian.P / L / R`, up to three (C → Am: R); only between major and minor triads |
| Voices | Voice leading from the previous chord, when its notes are known (played, or a history or song chord captured from MIDI): each voice bass first (`B→C ↑1`, `G =` held, `+ F` enters, `− D` drops out), then the outer voices' motion (parallel, similar, contrary, oblique, held), the semitones moved in all and the notes held. Voices are read in pitch order; with as many notes in both chords the nth goes to the nth; otherwise bass to bass, top to top, and the inner voices pair in order with the least motion (`detector/voice-leading.ts`) |
| Rules | Four-part rules broken from the previous chord, from `Harmony.checkVoiceLeading` (strict) with the key and both chords: parallel fifths and octaves, hidden fifths and octaves in the outer voices, crossing, overlap, wide leaps, a leading tone of V that does not rise to the tonic, a doubled leading tone, a seventh that does not fall by step. Only when both chords have as many notes (UMT pairs voices by position). UMT's false relations are left out: it marks any chromatic neighbour in another voice as possible |
| Upper structures | Upper-structure triads over a dominant (`getUpperStructures`) whose three notes all sound: `II UST (D: 9 #11 13)` |
| Set class | `SetTheory`: Forte number, prime form, interval vector, for any 3 notes or more (`3-11 · [037] · <001110>`) |
| Key detection | `KeyDetection.detect` over the history note pool; with `modes: true` (Settings › Theory, Auto finds modes, on by default) a church mode when it outweighs major and minor |

Each field is shown or hidden from the panel's ⋯ menu, which also sets the text size (10–24 px, 13 by default). The panel scrolls when it is taller than its place.

**What a row shows** (`renderZone1Analysis` in `detector/analysis-panel.ts`):
- **At rest** (nothing played, picked or typed): one line, "Play or type a chord to see it analysed here", instead of a row of dashes per field. The Chord panel says the ways to start: MIDI keyboard, computer keyboard (with the key the user has for it), piano, microphone, or typing a chord (with the key for the field); with a finger alone and no fine pointer, without the keys. No chord is shown that nobody played
- **A chord:** first its own fields, in a fixed order: Roman, Function, Figured bass, Voicing, Diatonic, Scales and Cadence, each with "—" when it cannot be read (Roman without a key says a key is missing). Then, only when they have a value, Fits, P/L/R, Voices, Rules, Secondary, Substitutions, Upper structures, Slash, Movable do and Set class
- **A note or an interval:** its own row (note and MIDI number, or interval and inversion) and, when they have a value, Fits, Movable do and Set class; none of the chord's fields

### Explanation

A panel that says, of the chord on screen and in its key, what each term of the analysis means (`detector/explain.ts`): the degree it stands on and its name (tonic … leading tone; subtonic for the whole-step 7th of a minor key; a lowered or raised degree is a note outside the scale), how numerals are written, the function, and then whichever applies: diatonic, a secondary dominant or leading-tone chord with the chord it tonicizes (D7 in C: the dominant of G), borrowed from a named mode with its notes from outside the key, a tritone substitute, or chromatic. Then the figured bass, close / open position and drop voicings, the cadence from the chord before, each P / L / R move with an example, each substitution type UMT offers, upper structures and each voice-leading rule broken. An interval gets its size and its inversion. Nothing is decided here: the sentences come from the same analysis the panel shows. The cadence tags of the history carry the same explanation as a tooltip.

**Hear and Practise.** A term that has an example or a kind of ear training carries a button for it (`links` of each entry in `detector/explain.ts`; left out in layout windows and in presentation). Only where there is a real match: a cadence has **Hear** (its example in the Progressions panel: authentic, plagal, deceptive, half, Phrygian half, minor plagal, backdoor, Picardy) and, for the four that ear training asks (authentic, plagal, deceptive, half), **Practise**; a borrowed ♭VI or ♭VII has **Hear** (the ♭VI-♭VII-I example of modal mixture); an interval has **Practise** (Intervals). Hear picks the progression in the Progressions panel and plays it in the analysis key; Practise opens that kind in Ear training and asks nothing (New question is the user's). Either shows the panel first if the layout hides it, and brings it into view (`wireExplainLinks` in `app.ts`, `showProgression` and `showEarMode`). What is answered in Ear training goes to the detector and is explained here: the loop closes.


### Next

Where the chord on screen can go (`detector/next.ts`; in Study and Class, not in Standard; added from the layout menu). Each chord is offered once with every reason it has: where it resolves (a secondary to its target), the cadence it makes with each of the key's chords (UMT `analyzeCadence`), and the named progressions that follow the current chord with it (only those written in the key's mode, a two-chord match first). The key's usual borrowings (UMT `common`) that UMT's `getSubstitutions` gives as its `modal` substitutes come in by mode ("F … or Fm from aeolian"). Under the list, "In place of Dm7": the substitutes of the chord on screen with their type (`ex.sub.*` in the tooltip). A click plays a chord and shows it after the chord it follows; one picked from the substitutes is shown in its place. Released, the panel keeps the last chord played. There is no rule of function flow (S to D): that would be theory decided in Modus.

### Progressions

Every named progression of UMT (`PROGRESSIONS`, `getProgression`): ii-V-I and ii-V-i, the jazz turnaround, the backdoor ii-V, rhythm changes, Coltrane changes, the opening of Giant Steps, the 12-bar, minor, jazz and Bird blues, I-V-vi-IV, I-vi-IV-V, I-IV-V, Pachelbel's Canon and the Andalusian cadence; and UMT's examples of each cadence (authentic, plagal, deceptive, half, Phrygian half, minor plagal) and of modal mixture (♭VI-♭VII-I, the Picardy third) (`ui/progressions.ts`). The one picked is written in the analysis key, in the progression's mode (ii-V-i, the minor blues, the Andalusian cadence and the examples UMT marks `mode: 'minor'` in the parallel minor of a major key); with no key, in its own (rhythm changes in B♭) or in C major / A minor. It is drawn bar by bar as the history draws its chips: each chord with its numeral and function colour, cadence tags and the key where UMT finds a modulation, all from `analyzeProgression`, with `style: 'blues'` for the 12-bar, jazz and Bird blues (their I7, IV7, V7 are the key's own). A sentence says what the progression is, written by Modus in both languages (UMT's descriptions are English only).

Picked by kind (Jazz, Blues, Pop and classical, Cadences, Modal mixture) and then by name, as buttons. A click on a chord shows and plays it, compared with the one before it in the progression (cadence, voice leading); ▶ walks the whole progression, a bar every 2.4 s, two chords sharing a bar, ■ stops. Showing a chord sets the analysis key to the progression's when it differs, without storing it in the open song. The panel is drawn again when the analysis key changes; the progression picked is remembered (`progression`).

### Microphone and tuner

🎤 in the input menu, or the Tuner panel's button, turns the microphone on (`input/mic.ts`, `input/pitch.ts`); the browser asks for it the first time. It is read raw (no echo cancelling, noise suppression or gain control, which bend a sung note), every 40 ms, below a level gate as silence. Two modes, remembered (`mic-mode`):
- **Notes:** the one note sung or played, by YIN (de Cheveigné & Kawahara, 2002) over the newest 2048 samples, 50–1600 Hz. A note that holds for three frames (~120 ms) is held in the detector like a key, and let go after five frames (~200 ms) without it; so a melody sung feeds Fits (the scales of the melody) as one played on keys does, and chords played note by note on a guitar are read as an arpeggio is
- **Chords:** every 300 ms while there is sound, the last ~0.7 s (the analyser's 32768 samples) goes to the notes worker (`audio-notes/`: Spotify's Basic Pitch, Apache-2.0, on TensorFlow.js, in a Web Worker built apart as `dist/notes-worker.js`, its model in `vendor/basic-pitch/`, loaded on first use). The notes sounding 0.1 s before the window's end, two or more, are the chord, held until the next reading or a silence, with their real octaves. Under a second behind what is played. On FluidR3 guitar samples it names the chord 92–94 % of the time just after the strum (the chromagram it replaced, 16 %; `pnpm bench:audio`)

Nothing heard is sounded, sent to MIDI out or played back: the microphone would hear it again. Its notes go through the same path as the controller's (mode, history, analysis), with a velocity from their level. The Tuner panel shows the note heard, how many cents off (green within 5, red beyond 15) and its frequency.

### Player

A recording being transcribed, from a local file opened with Open… or dropped on the panel (`ui/player.ts`). It is played by an `<audio>` element, apart from the instrument sound, and is not stored: it stays on the computer and is opened again after a reload. Its waveform (the first channel, decoded once, the loudest sample per pixel column) fills the panel; a click goes to that point, the playhead moves while it plays. Speed 50 %–125 % in steps (− and +) without changing the pitch (`preservesPitch`), remembered (`player-speed`). A sets the loop start where the playhead is, B its end; from B (or the end of the file with no B) it goes back to A; × removes the loop; the loop is drawn on the waveform. ⟲5 goes back 5 seconds, not before A. The time shows tenths, so a loop can be set to a beat. Opened, the recording is read once by the notes worker (the same Basic Pitch as the microphone's chords; its progress next to the name); with Chords on (on by default, remembered: `player-chords`) the notes sounding at the playhead go to the detector as heard notes, never sounded, while it plays, where it jumps to and paused. Off lets them go. The Player's notes and the microphone's are held apart: one stopping does not let go of the other's

### Metronome

A panel (`metronome/`) where the drawing leads. Its head holds ▶ / ■, the tempo (20–300 bpm, − and +, typed, or tapped: the mean of the last taps, a pause of 2 s starts over), the mode in force as a button ("2+2+3/8 ▾"), the subdivision as another ("♪ 2 ▾", 1–6, for meters, cycles and Euclidean rhythms) and the view (Necklace or Pulses). The mode's button opens a menu over the drawing: the recent modes on top (the last four chosen, kept as `metronome-recent`), the kinds on the left, the choices of the kind picked on the right; a kind keeps it open, a choice closes it, as do Esc and a press outside:
- **Meter:** any, typed as 4/4, 6/8 or additive (2+2+3/8), or one of the six most played; the first pulse is strong, the first of each other group accented
- **Cycle:** UMT's `RHYTHMIC_CYCLES` by tradition (Hindustani and Carnatic talas, flamenco compás, aksak), each pulse struck as `cycleStrokes` says (sam strong, tali accented, khali a soft low click, flamenco accents) and counted as `cycleCounts` (bulerías from 12)
- **Clave:** UMT's `CLAVE_PATTERNS`, its onsets over a bar of four beats, each beat a soft tick under it
- **Euclidean:** k onsets in n steps (UMT `Polyrhythm.euclidean`), set with − and + and applied with Use
- **Polyrhythm:** a:b, set with − and + and applied with Use, the second voice in its own sound

The subdivision's clicks are softer. Two views, each with the count sounding large (the cycle's own count; in the accent colour on an accent; Large count in the ⋯ menu, on by default, kept as `metronome-count`), as metronome apps show the beat: the necklace, a dot a pulse round a circle, groups as arcs outside it, the counts beside, the count in the middle, a polyrhythm's second voice as an inner ring; and the pulses, a block a pulse in a row, groups apart, the first pulse and the accents taller, a khali hollow, a polyrhythm as two rows. While it runs the pulses wait dimmed and the one sounding is lit and larger; the drawing flashes on the first pulse, softer on each accent (Flash on the accents in the ⋯ menu, on by default; the view and the flash kept as `metronome-view`, `metronome-flash`). Clicks are made with Web Audio through the master volume, scheduled ahead on the audio clock (`metronome/engine.ts`). A new mode or subdivision starts its cycle at the next click; a new tempo goes on without a break. The tempo trainer in the ⋯ menu raises the tempo by N bpm every M cycles up to a limit. Settings kept (`metronome`). While it runs, the history's harmonic rhythm is read at its tempo and over its cycle.

### Ear training

The app plays without showing and the user names what was heard (`ui/ear.ts`). Four kinds of question, each with its own score (right / asked, kept in `ear-score`; the kind in `ear-mode`):
- **Intervals:** minor 2nd to octave, from a random note G3–F#4: the two notes one after the other, then together
- **Chords:** major, minor, diminished, augmented, sus4, dominant 7th, major 7th, minor 7th, half-diminished, diminished 7th, on a random root, as UMT spells it
- **Cadences:** authentic (V7 I), plagal (IV I), deceptive (V7 vi), half (IV V) in a random major key: the tonic first so the key is heard, then the two chords. Each chord is kept between G3 and F#4 with its root doubled in the bass, read from UMT's `parseRomanProgression`
- **Degrees:** I IV V7 I in a random major key, then one note of its scale between C4 and B4; answered in movable do (do re mi fa sol la ti, as UMT names the degrees); the note goes to the detector in that key, so the analysis reads it as a degree

New question plays one, ↺ plays it again; answers open only while a question waits. Once answered the panel says right or what it was (and the key, for a cadence), marks the right button and the one picked, and the answer goes to the detector as any chord does: the notes for an interval, the chord for a chord, the last chord compared with the one before it in its key for a cadence (the analysis key is set to it, without storing it in the song).

### Staff, circle and strings

**Staff:** detected notes in ABC notation, rendered by abcjs. Grand staff by default: notes from middle C up on the treble staff, the rest on the bass staff, split by the written letter (B♯3 sounds as C4 and goes below); an empty staff stays blank, nothing at all shows a rest on both. The staves (Grand, Treble or Bass) are chosen in the panel's ⋯ menu, the three in view and the one chosen marked. Key signature from the active key, read from UMT's letter-spelled scale. The drawing is cropped to what abcjs draws and fills its panel. Chord before (in the ⋯ menu here or on the piano, one setting for both) writes the previous chord first, faded and in a bar of its own so its accidentals do not carry, to see each voice move. Names (⋯ menu: None by default, Notes or Degrees) puts a column of labels right of the staff, each at its note's height, eased apart from the bass up across both staves (`placeNames` in `diagrams/staff.ts`, `staffLabels` in `detector/analyzer.ts`); degrees come from `analyzeVoicing` (a note outside the chord as "+D"), names are used below three notes or with no chord; drawn in `currentColor`, so an export keeps them.

**Circle of Fifths:** custom SVG (`diagrams/cof.ts`). Rings: major, minor, diminished. Active key filled; active chord root outlined. Its ⋯ menu: flats or sharps, minor/dim rings, degree labels, seventh labels. The enharmonic segments are spelled by the key in effect (selected, or detected on Auto): sharps for a sharp signature, flats otherwise. b/♯ only apply with no key, and are greyed out while one decides. Click a segment: play and show its chord, key unchanged. Double-click a major or minor segment: set that key. A minor key sits on its relative major's segment with its tonic lit on the minor ring. Degrees are the ones the analysis fields give (`analyzeProgression`), counted from the tonic: F#° in C is ♯iv°.

**Strings:** one panel for any fretted instrument, drawn by notae. Instruments (`theory/instruments.ts`, open strings as MIDI, thickest first): guitar (standard, drop D, open G, open D, DADGAD), 7-string guitar, bass and 5-string bass (standard, drop D), ukulele (standard reentrant G4 C4 E4 A4, low G), baritone ukulele, mandolin, 5-string banjo (open G, the short string first); each with a custom tuning per string, whose octaves are the instrument's usual ones (a ukulele's G stays high). Changing the instrument goes back to its usual tuning. The panel shows the view (Shapes or Neck) on top, the drawing between two arrows, the shapes as dots (a count past 16) and a line saying where the shape is played (open; open strings from fret N; a barre at fret N; from fret N) and on what instrument and tuning. That line opens the ⋯ menu, which holds the instrument, the tuning, the strings (one field each, lowest first, in the note names chosen: typing a note makes a tuning of one's own) and the labels under the strings (nothing, tuning, notes), with Controls to hide the view, arrows, dots and line (as presentation and view windows do). The chord's name is drawn over the shape only when no Chord panel names it. Two views:
- **Shapes:** `UMT.getFretboardVoicings(chord, tuning)` kept only when playable — bass lowest (not asked of a reentrant tuning, which plays chords in any inversion), contiguous strings, four sounding strings (three on a four-string instrument), four-fret span, open strings only in first position — ordered with the open shapes first (the fullest first), then up the neck; the arrows go through them
- **Neck:** every place the sounding notes are over frets 0–12, each dot named by its spelled name (E# in F# major); standing in a panel taller than wide, lying in a wide one, and drawn again when the panel changes shape. In a panel narrower than 520 px (`NARROW_NECK` in `diagrams/guitar.ts`: a phone, Class at 1280 and 1440) it goes four frets at a time with ‹ ›
- **Scale** (`theory/scales.ts`): the analysis key's scale or, from the ⋯ menu, its pentatonic, blues, harmonic or melodic minor on the same tonic. Whole neck (frets 0–12, four at a time when narrow), CAGED (UMT, only where it gives shapes) and 3 per string (only scales of seven notes or more); positions with ‹ › and "Em shape · frets 5–8", a warning past 6 frets. The tonic in the accent, the notes of the chord sounding in its function's colour, the rest `--scale-dot`; labels degrees (♭3, ♯4), notes or none. The piano has Scale in its ⋯ menu (off by default): the key's scale on every octave drawn, the tonic stronger

### Key panel

What the analysis key (selected, or detected on Auto) offers, without playing. Without a key it says how to get one.

| Section | Source |
|---|---|
| Diatonic chords, triads or sevenths | `parseScaleSymbol(key).getDiatonicChords`; degree and function from `analyzeProgression`, the same call as the analysis fields. Listed by degree (VII7); a secondary reading (V7/III) is in the tooltip |
| Negative harmony of each diatonic chord | `Harmony.getNegativeHarmony`, written in the key |
| Parallel modes | `Harmony.getBorrowedChords`: seventh chords of each mode on the tonic that use a note outside the key, grouped by mode, brightest first. The ⋯ menu's Usual borrowings only (on by default) keeps those UMT marks `common` (in major the parallel minor's chords, in minor the Picardy third and the dorian IV); a church mode has no such list and shows them all |
| Coltrane axis | `Harmony.getColtraneAxis`, written in the key |

Its ⋯ menu: text size (12 px by default), triads / sevenths (`7`), show/hide Neg, Par, Colt. A click plays the chord and shows it in the detector like a CoF segment; the key does not change. The chord on screen is outlined in every section where it appears (matched by pitch, so G#7 lights Ab7).

### Piano and velocity

**Piano:** notae, as many octaves as the panel holds at its height, centred on middle C (from two, C3–B4, to seven, C1–B7; two on a phone, see Layout), widened to every note shown; key labels in the note names chosen. Pressing a key plays it through the input path (see Input without a controller); notae tags each key with `data-note`. The keys that sound are lit whole in the colour of the chord's function (default), or carry a dot of that colour (⋯ menu › Keys played). With Chord before the keys of the previous chord that are not held now carry a dot in the neutral colour, and the scale's dots are quieter: neither lights its keys, so what sounds stands out.

**Isomorphic:** an isomorphic keyboard (notae `hexGrid` and `renderHexGrid`), a grid of hexagons where an interval keeps its shape in every key. It is not in any preset; it is added from the ▦ menu. The grid fills the panel at the cell size chosen, the centre note in the middle; when a note sounding falls outside, the grid is laid around the notes (the centre chosen stays). The notes sounding are lit in their function's colour and, with Chord shape, joined by a line where they are neighbours; the same notes in other octaves are drawn softer, or not marked. Pressing a cell plays it as a piano key does. Its ⋯ menu:
- Layout: harmonic table (fifth up, thirds on the diagonals; the default), Wicki-Hayden, Gerhard, Jankó, or custom (semitones one cell right and one up-right, −12 to +12)
- Cell size: small, medium (default), large; Centre note: C2–C6, middle C by default
- Orientation: rows or columns, kept per layout (the harmonic table and Gerhard in columns, Wicki-Hayden and Jankó in rows by default)
- Colour: function (default: only what sounds), pitch class (a hue per note along the fifths, brighter by octave), piano (naturals light, sharps dark)
- Labels: note names written in the key, degrees over its tonic, movable do, none (degrees and do need a key; without one, the names); the octave on each C at the larger sizes
- Other octaves: soft (default) or hidden; Chord shape (on); Scale: the key's scale marked, its tonic stronger, the notes outside it faded
- Save as SVG or PNG. A view window of its own; layout windows draw it like the main window

**Velocity:** one bar per note on screen, highest on top, with the MIDI velocity (1–127) it was struck with on any input. Kept after release, so Hold still shows it. A chord picked from history, song or circle has none and shows nothing. No dynamic marks (p, mf…): there is no standard mapping from velocity.


## History

```ts
type HistoryEntry = {
  id: string
  symbol: string    // top candidate at capture time
  notes: string[]   // note names that produced it
}
```

Roman numeral and badge are computed on render from `symbol` + current key.

- Horizontal strip of chips, newest on the left
- Cadences: with a key, a tag between two chips names the cadence from the older to the newer (`analyzeProgression` → `cadenceWithNext`, i.e. `analyzeCadence`): Authentic, Half, Plagal, Deceptive, Phrygian… Full name and chords in the tooltip.
- Modulations: where UMT finds one (three chords or more in a new key; fewer is a tonicization), a tag `→ G Major` sits next to the first chip in the new key, and from there each chip's numeral and the cadences are read in it (`ChordAnalysis.key`). The numeral is in the chip's tooltip with its key. Harmonic rhythm: each played chord keeps when it started and when it was last released; a line under the strip gives UMT's changes per bar when a tempo is set (History ⋯ menu or Settings: bpm and beats per bar), otherwise the mean seconds per change; each chip says in its tooltip how long it sounded
- Auto-append: a chord that lasts 0.8 s from its first strike, held or struck again in rhythm, not twice in a row; another chord in between starts the wait again
- Max 200 entries; oldest dropped
- Click: load in the detector, play, mark active
- Right-click: remove (Undo)
- Drag onto a song measure to insert
- → Song (shown with the Song panel) / `S`: insert the active chip, or the newest, at the song cursor
- Clear / `C`: empty the strip (Undo)
- The note pool feeds key detection

## Song

Quick scratchpad or full song editor.

```ts
type SongChord = { id: string; symbol: string; notes?: string[]; valid: boolean }
type Measure = { id: string; chords: SongChord[] }
type SectionColor = 'intro' | 'verse' | 'prechorus' | 'chorus' | 'bridge' | 'outro' | 'custom'
type Section = {
  id: string; name: string; color: SectionColor
  measures: Measure[]; collapsed: boolean; repeatCount: number
}
type Song = { schemaVersion: 2; id: string; title: string; key: string | null; updatedAt: number; sections: Section[]; tempo?: number; beatsPerBar?: number }
```

Several songs, each under its own localStorage key `modus-song:<id>`; the index `modus-songs` lists them and holds the open one. Each song keeps its key (`null` = Auto): opening a song restores it, picking a key stores it in the open song. The single schema-1 song of earlier versions (`modus-song`, or the older `harmony-companion-song`) is migrated once as the first song, with the key that was selected (`active-key`); the old keys are left in place. An unreadable song is skipped. Empty chord slots are never persisted. The first time a song with content is saved, the app asks the browser for persistent storage (once ever), so songs and preferences are not evicted under storage pressure: Firefox shows its permission prompt then, Chromium decides silently.

### Chord chip

```
Cmaj7      ← symbol
I △7       ← Roman numeral + quality (recomputed on key change)
```

Its left edge in its function's colour (T green, S amber, D red), as on the history chips; a borrowed numeral in amber. Invalid: red, `?`. No key: `—`. The key the song is read in is the one chosen; on Auto, the one its own chords give (three or more, through `KeyDetection` on their notes), else the history's, so a song shows its numerals with an empty history.

### Layout

The songs as tabs above, in the order they were made (they do not move as songs change; a double click renames, + starts a new song; a tab is never closed: Delete is in ⋯, with Undo). The head: the song's name (edited in place), what it is (key, marked auto when read; bars counting repeats; the form), then + Section (Intro, Verse, Pre-Chorus, Chorus, Bridge, Outro), Paste chords and ⋯ (New song, Transpose up 1–11 semitones, Export or print, Save to a file, Save all songs to a file, Open from a file, Delete the song). With two sections or more a strip above the chart shows the form: a block per section as long as its bars (×N counted), coloured by its section; a click goes to the section, dragging a block reorders the sections, + adds one, and the block of the chord in play (cursor, MIDI fill) is marked. Each section has its name, colour, ×N, duplicate and delete in a margin on the left, quiet until pointed at, and its bars as a chord chart, four to a line (two in a narrow panel), a bar line between them and a double one at its end; the + of a bar shows when it is pointed at (always on a touch screen). A section is written with chips, or as text ("Am F | C G", in letters or Do Re Mi; what is understood shows below as it is typed, Enter keeps it, Esc leaves it): nothing between two bar lines is an empty bar ("Am | | C"), and the text is framed in bar lines when an end bar is empty; a chord the text keeps in its place keeps its captured voicing. On a phone the margin goes above the chart.

### Interactions

**Chords:** click → load in the detector, play, set cursor. Del removes the selected chord (Undo). Inline edit, parsed by UMT on confirm; Esc leaves the chord as it was. Drag within a measure; drag in from history. MIDI fill: ⊙ arms a slot; each chord played fills it and arms the next, across measures and sections, until the song ends or Esc. Duplicate (⧉).

**Measures:** add (+ Bar), delete (× on the bar, when the section has more than one; Undo).

**Sections:** rename, colour, collapse, repeat count (×N), duplicate, reorder by dragging their block in the form strip, delete (Undo), write as text.

**Playing the song** (`song/playback.ts`): ▶ in the head plays it from the chord selected, or from the top: the sections in order, each as many times as its ×N; a bar lasts its beats at the song's tempo and its chords share it equally (as the Progressions panel plays); an empty bar or an invalid chord is a rest. Each chord sounds as long as it lasts, its captured notes when it has them. The chord sounding is outlined in the chart and kept in view, its section marked in the form strip, and shown in the detector read from the chord before it. ■ or Esc stops it; opening another song too. The tempo (40–240 bpm, 100 by default) and the beats per bar (1–12, 4) are the song's own (`tempo`, `beatsPerBar`, unset in songs saved before), shown in the head as ♩ 100 · 4/4 and edited in its menu.

**Song:** song list (most recently changed first; opening one resets the cursor, MIDI fill and any pending Undo), title, New (a new empty song on Auto; the current one stays in the list; nothing happens on an empty untitled song), Delete (Undo; opens the most recent remaining song, or a new one), quick-add templates (Intro, Verse, Pre-Chorus, Chorus, Bridge, Outro), Transpose (⇄, +1 to +11 semitones; with a key set, spelling follows the transposed key; stored voicings move too), Export (⎙, browser print), Paste (`|` separates measures; without bars, one chord per measure).

**Undo of a removal** puts the chord, bar, section or history chip back in its place; what was done since stays. Transposing withdraws the offer: what was removed would come back in the old key.

**Songs in a file** (`song/file.ts`): JSON, `<title>.modus.json` or `modus-songs.json` for all of them. Opening one adds its songs as new ones, with Undo, and shows the first; none is written over, and one already here, the same in everything, is left out. What the file holds is checked piece by piece; an unknown chord name comes in as an invalid chord.

**Storage** (`song/library.ts`): each song under its own `localStorage` key, saved at every change. Songs changed in another tab are taken at once, so neither tab writes over the other; a song deleted there gives way to the one open. With the storage full or blocked the songs go on working in the page, and the panel says they are not saved, with a button that saves them to a file; each later change tries to store them again.

### Cursor

The active slot is the last chord that received focus. →song and `S` insert after it and advance it. No active slot → append to the last section. ← → walk the whole song.

## Audio

soundfont-player + FluidR3_GM. 128 GM instruments grouped by family.

**States:** idle → loading (progress bar) → suspended (until a click, key or touch anywhere on the page; a MIDI note does not count) → ready; error if the instrument or the soundfont-player script fails to load. Without the script the rest of the app runs, silent.

The instrument starts loading at page load; the first gesture (click, key or touch, anywhere) resumes the AudioContext.

**Volume:** one master gain; the slider also moves notes already sounding.

**Controller notes:** sound with their velocity (gain = velocity / 127) while the key is held, in every input mode; release on note-off. Sustain pedal (CC 64, down at ≥ 64) holds released notes until it lifts. A repeated key retriggers.

**Previews** — history and song chip click, CoF segment click, ← → navigation, Space (current chord, or the last one after the keys are released): fixed duration; a new preview stops the previous one. Controller notes are never cut by a preview. A piano key click plays one note and cuts nothing.

Notes requested before the instrument can sound (still loading, or suspended with no user gesture) are dropped, not queued, and the audio bar flashes.

## View windows and export

For recording and streaming (`view/`, `ui/export.ts`).

Two kinds of window, both opened from the ⧉ menu; neither starts MIDI, audio or the microphone. An OBS Browser Source cannot be either: it is another browser, with no channel to the tab where one plays, and on Windows 10 the controller usually cannot be opened by two programs at once. Capture with Window Capture.

**Layout windows** (`view/mirror.ts`): a window per layout, the presets and the saved ones, showing the whole layout without controls on the windows' background, in a layout other than the one played in. Each is the same page with `?window=<preset or saved:name>&bg=&panels=`: `initLayoutWindow` runs instead of `init()`, and storage is read-only (`setStorageReadOnly`: the layout and songs of the main window stay its own). The main window sends its state (`mirrorState()`: detector, analysis, history, key, song and its playing step) over the `modus-mirror` BroadcastChannel, once per task, and the window sets it and draws with the same functions; what a panel draws from must be in `MirrorState`. Preferences reach it by reloading on a `storage` event. The tools panels (ear training, metronome, tuner, player) show their own idle state there.

**One-diagram windows** (`view/viewer.ts`): Chord (name in its function's colour, degree and function below), Staff, Circle of Fifths, Piano, Strings, Isomorphic. Each is the same page with `?view=<name>&bg=`: it draws only that element filling the window. The main window sends what the detector shows over the `modus-view` BroadcastChannel (`view/channel.ts`); anything a view should follow goes through `publishView()` in `app.ts`. A view that opens asks for the current state. Strings' tuning and CoF options are read from localStorage; when the main window changes them, the views reload. Note names beside the staff follow too.

**Background:** magenta by default (`#ff00ff`; OBS's key colour Magenta, similarity 400 or less: the dominant's red is 0.485 from magenta in CbCr, and the tonic's green was keyed out of a green chroma), green, black or dark, one choice for all windows, remembered. **Panels:** ground (default) or clear; clear panels take the windows' background, so the Chroma Key takes them out too, text and drawings get a `--glow` shadow, and the circle gets an opaque disc behind its rings (its minor ring is see-through). Title `Modus view: <name>`, so OBS Window Capture keeps finding it; opening a view again brings its window back. In OBS a covered window does not freeze. The delay seen in OBS is its Window Capture, not Modus (measured: the main window paints the chord in a median of 112 ms, a layout window about 10 ms later); try the capture method (Windows 10 1903+ or BitBlt). The window titles stay "Modus view: …" in every language.

**Presentation** (⛶ or P; Esc or P to leave), for teaching and recording: the current layout with no bar, panel headers or controls, its rows stretched so the layout fills the window, full screen when the browser allows it. The Class preset is made for it; any layout can be presented. MIDI, audio and shortcuts keep working; leaving the browser's full screen leaves it too.

**Export.** The same menu saves the staff, circle, guitar or piano on screen as SVG or PNG (3× the screen size), transparent background, cropped to the drawing, named `modus-<diagram>-<chord or key>`. The circle gets the page colour behind its rings (its minor ring is transparent).

## Language

The interface is in English or Spanish: the browser's first language when it is Spanish, otherwise English, and changeable in Settings › General. Note names are a separate choice, letters (C D E) or fixed-do solfège (Do Re Mi): they follow the language until chosen. Changing either reloads the page; the history is carried over, songs and settings are stored anyway.

- Strings: one table per language (`src/i18n/en.ts`, `es.ts`); Spanish has every English key, with the same values filled in (checked by a test)
- Notes and chords in solfège come from UMT: `localizeNoteName` for notes, `formatChordSymbol(…, { roots: 'solfege' })` for chords (root and slash bass: Sibm7/Re). They apply wherever a note or chord is shown: detector, analysis, history, song, key panel, circle and strings labels, velocity, view windows and presentation. Key names are Modus's (C Major / Do mayor / C mayor)
- Chords typed in solfège (chord field, song chords, pasted progressions) are stored in letters, through UMT `translateSymbol` with `SOLFEGE_ROOTS` and `QUALITY_ALIASES_ES`. A name that starts with a syllable reads as solfège first ("Do7" is C7, not D°7); when that is no chord the letters stand ("Fadd9")
- Theory names come from UMT in the interface language: scales and modes (`scaleName`, root as notes are named: "Re dórico"), cadences (`cadenceName`, the short form on the history tags: "Rota"), substitution types (`substitutionTypeName`). With English and Do Re Mi only the root changes ("Sol mixolydian")
- View window titles stay "Modus view: …" in every language: OBS finds the window by its title. A view reloads when the language or the note names change in the main window
- A new song and new sections are named in the interface language (Sin título, Estrofa); after that the name is the user's

## Theme

Dark, light, high contrast (black ground, bright marks, for a projector or a far screen), paper (warm light ground, ink colours), or as the system (the default: dark or light), chosen in Settings › General; the change applies in place, without a reload. With "as the system" the page follows the operating system while it is open.

- Every colour is a token in `src/styles.css`: one block per theme (`:root` is dark, `[data-theme="light"]` and so on), all with the same tokens; a new theme is one more block and its name in `ui/theme.ts` (checked by a test, as is that the rest of the stylesheet writes no colour)
- The page takes the tokens through `var()`. The SVG diagrams (circle, piano, strings) write their colours into the drawing: they read the tokens through `ui/theme.ts` and are drawn again when the theme changes, so exported SVG and PNG carry the theme's colours
- A script in `index.html` sets `<html data-theme>` before the first paint: no flash of the other theme
- Harmony colours (function, sections) keep their hues in every theme: brighter in high contrast, ink tones in paper; labels that would not read on a light ground are darker there. The history chips take the key panel's function colours (T green, S amber, D red)
- View windows stay dark whatever the theme: their light text and dark glow are made for chroma and the dark background. Presentation mode follows the theme
- The song's print view is always black on white

## Customization

Persisted to localStorage:
- Layout: where each panel is and its size, which panels show; saved layouts; whether the Strings panel shows its controls
- Analysis fields and font scale
- Staff clef; the previous chord shown on staff and piano (`show-prev-chord`); the piano's keys lit or with a dot (`piano-keys`)
- CoF b/♯ (without a key), minor/dim rings, degrees, sevenths
- Key panel font scale, triads / sevenths, sections shown
- View window background
- Strings: instrument, tuning (including custom strings), view, label mode
- MIDI device, input channel, input mode, instrument, volume (the key is stored with each song)
- Interface language and note names
- Theme
- The progression picked, the ear-training kind and score, the microphone mode, the player speed
- Whether the guided tour was seen (`tour-done`)

## Help and guided tour

The ? panel (a dialog, scrolling when it is taller than the window) lists the keys as the user has them (with a button to change them in Settings), the keys that never change, the mouse gestures and what each panel is for. Its Guided tour button starts the tour; Settings › General has one too.

The tour (`ui/tour.ts`) runs by itself on the first visit: ten steps, each dimming the page around what it is about (the input device, the key, analysis, explanation, the circle, history, the layout menu, the practice panels, help) with a card that says what it is for; a step whose panel is hidden shows its card in the middle. Next / Back or the arrows move through it, Skip or Esc ends it, and it is not shown again (`tour-done`). It never starts by itself in a browser driven by tests (`navigator.webdriver`), where it would cover the page.

## Settings

⚙ in the bar, or its shortcut (`,`), opens a dialog (`ui/settings.ts`): an index of sections on the left, a search across every section at the top. Changes apply at once and are kept; Esc or × closes it, and the focus goes back where it was.

Each setting is a row: its name with its value under it, its explanation behind ⓘ (a tooltip, or shown under the row when pressed), a switch on the right for on/off, a slider in the row for a number. A choice is the row itself: it opens a list to pick one (the select stays hidden as the holder of the value); a set of options opens the list with boxes, closed with Done. A section's ⋮ menu holds "Reset this section".

On a phone, as Android's settings: full screen; first the search and the sections, a row each with its icon, name and the values of its first settings ("Español · Do Re Mi · Como el sistema"); a section opens its page, with ← back to the list. Esc closes the list or the ⋮ menu first, then leaves the page for the list, then closes Settings.

- **General:** interface language and note names (both reload the page; history and songs stay), theme (in place), interface size (80–150 %, applied when the slider is let go: rescaling while dragging moves the slider under the pointer), the guided tour
- **Input and output:** input channel (only notes and pedal on that channel are read; a note let in is always let out on its own channel, and a pedal held is released when the filter changes), MIDI out port, output channel, Thru (see MIDI out). The input device and mode are in the input menu
- **Sound:** length of previews (0.5–4 s), the MIDI velocity of the on-screen piano and previews (how loud they sound, and what MIDI out sends)
- **Theory:** chord symbols (Cmaj7 / CΔ7 / CM7, UMT `formatChordSymbol`), the key profile Auto detects with (Krumhansl-Kessler, Temperley-Kostka-Payne, Aarden-Essen, Bellman-Budge, simple; UMT `KEY_PROFILES`), whether Auto finds church modes, voice-leading rules (strict, contemporary, species: UMT `checkVoiceLeading`), movable do in the explanation of the degree (UMT `Solfege.movableDo`)
- **Detector and history:** how long a chord holds before it is logged (0.8 s), chips kept (200), arpeggio window (1.2 s), the pause that starts a new melody (6 s), the settle time of MIDI fill (250 ms)
- **A panel's preferences** are in its ⋯ menu as well (`ui/pref-menu.ts`): Analysis the voice-leading rules, Explanation movable do, Piano the velocity of its keys, History the hold and the chips kept, Progressions the tempo, Ear training how intervals sound, the chords and cadences it asks and its score back to zero, Tuner A4, sensitivity and response; a change in one place shows in the other at once
- **Panels:** every panel's ⋯ options, panel by panel (`renderMirrors` in `ui/settings.ts`): a group of chips is a choice, an item with `aria-pressed` a switch, a row of − + its steps; a change clicks the menu's own control and the rows are drawn again. A new ⋯ option shows here by itself if it follows those forms
- **Windows:** the views menu's windows, background and panels, drawn the same way
- **Practice:** progression tempo (60–160 bpm), how intervals are played (rising, falling, together), which chord kinds and cadences ear training asks (none ticked asks all), its score back to zero
- **Microphone and tuner:** notes or chords, A4 (415–466 Hz), sensitivity (the silence gate), response (frames a note holds before it counts)
- **Shortcuts:** see Keyboard shortcuts
- **Data:** export the settings, shortcuts and layouts to `modus-settings.json`; import one (it replaces them, after a reload, with Undo); reset them all as they came (with Undo). Songs (they have files of their own, in the Song panel's ⋯ menu), history, the ear-training score and whether the tour was seen are never exported nor reset here

Each preference is in one table (`settings/prefs.ts`): its type, range or options and default, stored as `pref-<name>`; a value out of range falls back to the default.

## Keyboard shortcuts

Disabled while typing in a field or with a dropdown focused, and with Ctrl/Cmd/Alt held. Each action takes up to two keys, changed in Settings › Shortcuts (`input/bindings.ts`, stored as `shortcuts`): Change, then the new key (Esc keeps the old one); + adds a second; × removes one; ↺ puts the factory key back. A key another action has asks first, in a card floating under the row (the list does not move): give it (the other loses it) or pick another. Esc, 1–9, Tab and Enter cannot be taken. The factory keys:

| Key | Action |
|---|---|
| `Space` | Play current chord (or the last one) |
| `←` `→` | Previous / next chord: song when a song chord is selected, else history; plays it |
| `Del` / `Backspace` | Remove the selected song chord (Undo) |
| `H` | Toggle Hold |
| `A` | Toggle Arpeggio |
| `S` | Send the active history chip to the song cursor |
| `C` | Clear history (Undo) |
| `1`–`9` | Select the Nth alternative reading |
| `Esc` | Close help or leave presentation; otherwise drop a Hold / Arpeggio chord, stop MIDI fill and clear the cursor |
| `M` | Computer keyboard as a piano (M or Esc to stop) |
| `P` | Presentation mode (P or Esc to leave) |
| `/` | Type a chord name |
| `?` | Help |
| `,` | Settings |

## MIDI out

`output/midi-out.ts`. Settings › Input and output picks a Web MIDI output (off by default; remembered by name, and an unplugged one stays chosen and listed as absent), **ch** its channel 1–16.

| Sent | When |
|---|---|
| Previews (chips, CoF, key panel, arrows, Space, typed chord), velocity 90 | always; they cut and end as the internal sound does |
| Clicked piano key | always; cuts nothing |
| Computer keyboard and on-screen piano: note on/off with velocity, sustain (CC 64) | always |
| Controller notes and pedal | only with **Thru** (off by default: a DAW usually hears the controller itself) |

Every note sent is tracked: changing port or channel, turning Thru off and leaving the page release them (pedal up, note-offs, CC 123). An output on the same port the controller is read from sends nothing (it would come back as input) and the selector turns red. The internal sound keeps playing; the volume slider silences it.

## Accessibility

Everything can be used from the keyboard and read by a screen reader (`ui/a11y.ts`):
- **Keyboard:** Tab reaches every control, the circle's segments, the history and song chips and each panel's title; Enter or Space presses them (Enter twice on a circle segment sets its key, as a double click does; Delete on a history chip removes it). On a focused panel title the arrows move the panel a cell and Shift + arrows resize it, said aloud. The app's shortcuts leave Enter and Space to the button that has the focus. The help panel is a dialog: Esc closes it and the focus goes back where it was. Every focused element shows an outline in the theme's cursor colour
- **Screen reader:** a polite live region says what the detector shows once it holds for 350 ms: the chord's long name with its degree and function ("G major, V, Dominant"), a note, an interval. The bar is a toolbar, the bottom bar on a phone a navigation region, and the panels a main region; each panel is a section named by its title. Buttons that only carry an icon are named by their tooltip; the menu buttons say whether their menu is open. The staff, piano and strings drawings are images named by what they show ("Staff: C4 E4 G4", "Strings: C x 3 2 0 1 0"); the computer keyboard (M) plays the piano for someone who cannot point

## Offline and installation

Everything the page loads is served with it: UMT, notae, abcjs and soundfont-player in `vendor/`, and the samples of the default instrument (acoustic grand piano, FluidR3_GM). `scripts/vendor.mjs` (`pnpm vendor`) copies them at the versions pinned there; the files are tracked, as `dist/` is. Any other instrument comes from the soundfont's host (`gleitz.github.io`) the first time it is played.

`sw.js` makes it work offline once opened: on install it keeps the page, the build, the libraries, the piano and the icons. Files of the page are taken from the network when there is one (a new build is seen at once) and from that cache without it; the server is always asked, whatever the browser has kept, so the page never runs the code of another build; a view window is the same page. Instrument samples from the soundfont's host are kept the first time and taken from the cache after, so an instrument played once plays offline. `manifest.webmanifest` and `icons/` make it installable (standalone window, the app's dark background). A script that fails to load shows a banner. The service worker is registered over http(s) only.

## Out of scope

What contradicts the principles, and so is never built:

- Cloud sync and accounts
- Analytics, telemetry and monetization

## Open

What is not built and is left open on purpose; the list is kept in `state.md`. Nothing here is decided against.

- **Non-Western and microtonal systems, modes and tunings.** The aim of "universal" (see Purpose). UMT has ragas, maqamat, EDOs and Scala; what Modus would show, in the key menu, the circle, the strings and the isomorphic grid, is not designed. Microtonal isomorphic grids also wait on notae, whose grid knows only MIDI semitones
- **Song builder:** share by URL, MIDI file import and export, MusicXML and chord-sheet PDF, chord durations within the measure, lyrics and notes per measure, undo and redo of edits, free colour for sections, a click under the song playing, takes recorded into bars
- **Metronome:** metric modulation. **Player:** pitch shift, markers. **Ear training:** answering by playing, more cadences, minor keys
- **Offline:** the other 127 instruments come from the soundfont's host on first use (shipping them all is ~250 MB)
- **Not tried:** Safari and iOS, a real tablet, Thru with a controller, HTML5 drag on touch
