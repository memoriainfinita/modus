// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { midiToNoteName } from '../src/theory/notes'
import { isNoteOff, isSustain, setMode, setNoteChangeCallback, setSoundCallbacks, handleMidiMessage, setInputChannel, getVelocity, setHeardNotes, initMidi, chooseDevice, releaseKeptNotes, getMode } from '../src/input/midi'

describe('midiToNoteName', () => {
  it('converts middle C (MIDI 60) to C4', () => {
    expect(midiToNoteName(60)).toBe('C4')
  })
  it('converts A4 (MIDI 69) to A4', () => {
    expect(midiToNoteName(69)).toBe('A4')
  })
  it('converts Bb3 (MIDI 58) to Bb3', () => {
    expect(midiToNoteName(58)).toBe('Bb3')
  })
  it('converts lowest MIDI note 0 to C-1', () => {
    expect(midiToNoteName(0)).toBe('C-1')
  })
})

describe('isNoteOff', () => {
  it('treats 0x80 status as note-off', () => {
    expect(isNoteOff(0x80, 64)).toBe(true)
  })
  it('treats note-on with velocity=0 as note-off', () => {
    expect(isNoteOff(0x90, 0)).toBe(true)
  })
  it('treats note-on with velocity>0 as note-on', () => {
    expect(isNoteOff(0x90, 64)).toBe(false)
  })
  it('handles all MIDI channels for note-off (0x8F)', () => {
    expect(isNoteOff(0x8F, 64)).toBe(true)
  })
})

describe('isSustain', () => {
  it('is CC 64 on any channel', () => {
    expect(isSustain(0xB0, 64)).toBe(true)
    expect(isSustain(0xBF, 64)).toBe(true)
  })
  it('ignores other controllers and note messages', () => {
    expect(isSustain(0xB0, 1)).toBe(false)
    expect(isSustain(0x90, 64)).toBe(false)
  })
})

describe('setMode', () => {
  it('does not touch the detector when no MIDI notes were active', () => {
    const cb = vi.fn()
    setNoteChangeCallback(cb)
    setMode('hold')
    setMode('normal')
    expect(cb).not.toHaveBeenCalled()
  })
})

describe('input channel filter', () => {
  const msg = (...bytes: number[]) => handleMidiMessage({ data: new Uint8Array(bytes) })
  const setup = () => {
    const on = vi.fn(), off = vi.fn(), sustain = vi.fn()
    setSoundCallbacks({ noteOn: on, noteOff: off, sustain })
    setNoteChangeCallback(() => {})
    setMode('normal')
    return { on, off, sustain }
  }

  it('all channels by default; with a channel set, the others are ignored', () => {
    const { on } = setup()
    setInputChannel(0)
    msg(0x93, 60, 100); msg(0x83, 60, 0)
    expect(on).toHaveBeenCalledTimes(1)
    setInputChannel(2)
    msg(0x90, 62, 100)                       // channel 1
    expect(on).toHaveBeenCalledTimes(1)
    msg(0x91, 64, 100); msg(0x81, 64, 0)     // channel 2
    expect(on).toHaveBeenCalledTimes(2)
    setInputChannel(0)
  })

  it('a note let in is let out after the filter changes, and the pedal is released', () => {
    const { off, sustain } = setup()
    setInputChannel(1)
    msg(0x90, 65, 90)
    msg(0xB0, 64, 127)
    setInputChannel(3)
    expect(sustain).toHaveBeenLastCalledWith(false, 'controller')
    msg(0x80, 65, 0)
    expect(off).toHaveBeenCalledWith(65, 'controller')
    msg(0x80, 67, 0)                         // never let in, other channel
    expect(off).toHaveBeenCalledTimes(1)
    setInputChannel(0)
  })

  it('keeps the velocity each note was struck with', () => {
    setup()
    msg(0x90, 70, 37); msg(0x80, 70, 0)
    expect(getVelocity(70)).toBe(37)
    expect(getVelocity(71)).toBeNull()
  })
})

describe('heard notes', () => {
  it('each source keeps its own: the microphone stopping does not let go of the Player\'s chord', () => {
    const cb = vi.fn()
    setNoteChangeCallback(cb)
    setMode('normal')
    setHeardNotes([48, 52, 55], 80, 'player')
    setHeardNotes([57], 80, 'mic')
    expect(cb.mock.lastCall?.[0]).toEqual([48, 52, 55, 57])
    setHeardNotes([], 0, 'mic')
    expect(cb.mock.lastCall?.[0]).toEqual([48, 52, 55])
    setHeardNotes([], 0, 'player')
    expect(cb.mock.lastCall?.[0]).toEqual([])
  })
})

describe('a controller that goes away', () => {
  const port = (id: string, name: string) => ({ id, name, state: 'connected', onmidimessage: null as null | ((e: { data: Uint8Array }) => void) })
  async function connected() {
    const a = port('a', 'Keys'), b = port('b', 'Other')
    const access = { inputs: new Map([['a', a], ['b', b]]), outputs: new Map(), onstatechange: null as null | (() => void) }
    Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: async () => access })
    localStorage.clear()
    setMode('normal')
    let shown: number[] = []
    const off: number[] = [], pedal: boolean[] = []
    setNoteChangeCallback(n => { shown = n })
    setSoundCallbacks({ noteOn: () => {}, noteOff: n => off.push(n), sustain: d => pedal.push(d) })
    await initMidi()
    chooseDevice('a')
    const play = (p: typeof a, ...bytes: number[]) => p.onmidimessage?.({ data: new Uint8Array(bytes) })
    return { a, b, access, play, off, pedal, shown: () => shown }
  }

  it('unplugged with a chord and the pedal down, it lets go of both', async () => {
    const m = await connected()
    for (const n of [60, 64, 67]) m.play(m.a, 0x90, n, 100)
    m.play(m.a, 0xB0, 64, 127)
    expect(m.shown()).toEqual([60, 64, 67])
    m.a.state = 'disconnected'
    m.access.onstatechange!()
    expect(m.shown()).toEqual([])
    expect(m.off).toEqual([60, 64, 67])
    expect(m.pedal).toEqual([true, false])
  })

  it('changed for another, its chord does not stay under the new one\'s notes', async () => {
    const m = await connected()
    for (const n of [60, 64, 67]) m.play(m.a, 0x90, n, 100)
    chooseDevice('b')
    m.play(m.b, 0x90, 62, 100)
    expect(m.shown()).toEqual([62])
    releaseKeptNotes()
  })

  it('another port plugged in leaves the chord held alone', async () => {
    const m = await connected()
    for (const n of [60, 64, 67]) m.play(m.a, 0x90, n, 100)
    m.access.inputs.set('c', port('c', 'Third'))
    m.access.onstatechange!()
    expect(m.shown()).toEqual([60, 64, 67])
    releaseKeptNotes()
  })

  it('Esc lets go of a note whose release never came', async () => {
    const m = await connected()
    m.play(m.a, 0x90, 60, 100)
    releaseKeptNotes()
    expect(m.shown()).toEqual([])
    expect(m.off).toEqual([60])
  })
})

describe('the playing mode', () => {
  it('is kept without Web MIDI: the page loads with it', async () => {
    localStorage.setItem('midi-mode', 'hold')
    Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: undefined })
    vi.resetModules()
    const fresh = await import('../src/input/midi')
    expect(fresh.getMode()).toBe('hold')
    expect(getMode()).not.toBe('hold')
    localStorage.removeItem('midi-mode')
  })
})
