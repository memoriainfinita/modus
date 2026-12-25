// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { addSection, replaceSectionProgression, updateSection } from '../src/song/model'
import { listSongs, loadActiveSong, saveSong, openSong, newSong, deleteSong, restoreSong, songTabs, savedSongs, addSongs, songsUnsaved, onSongsChangedElsewhere } from '../src/song/library'
import { songsFile, songsFileName, readSongsFile, songContent } from '../src/song/file'

beforeEach(() => localStorage.clear())

describe('song library: migration', () => {
  it('the single schema-1 song becomes the first saved song, with the selected key', () => {
    localStorage.setItem('modus-song', JSON.stringify({ schemaVersion: 1, title: 'Old tune', sections: [{ id: 's', name: 'Verse', color: 'verse', measures: [], collapsed: false, repeatCount: 1 }] }))
    localStorage.setItem('active-key', 'Db Minor')
    const song = loadActiveSong()
    expect(song.title).toBe('Old tune')
    expect(song.sections).toHaveLength(1)
    expect(song.key).toBe('C# Minor')   // spelled as the key selector does
    expect(listSongs().map(m => m.title)).toEqual(['Old tune'])
    expect(localStorage.getItem('modus-song')).not.toBeNull()   // left in place
  })

  it('migrates once: a later load does not duplicate it', () => {
    localStorage.setItem('modus-song', JSON.stringify({ schemaVersion: 1, title: 'Old tune', sections: [] }))
    loadActiveSong()
    loadActiveSong()
    expect(listSongs()).toHaveLength(1)
  })

  it('without any saved song, starts with one empty song', () => {
    const song = loadActiveSong()
    expect(song.title).toBe('Untitled')
    expect(listSongs()).toHaveLength(1)
  })
})

describe('song library: several songs', () => {
  it('New keeps the previous song; both are listed, newest change first', () => {
    const first = { ...addSection(loadActiveSong(), 'Verse', 'verse'), title: 'First' }
    saveSong(first)
    const second = newSong()
    expect(loadActiveSong().id).toBe(second.id)
    expect(listSongs().map(m => m.id)).toEqual([second.id, first.id])
  })

  it('opening a song makes it the one loaded next time, with its key', () => {
    const first = { ...loadActiveSong(), title: 'First', key: 'A Minor' }
    saveSong(first)
    newSong()
    expect(openSong(first.id)?.key).toBe('A Minor')
    expect(loadActiveSong().id).toBe(first.id)
  })

  it('opening a song that no longer exists returns null and changes nothing', () => {
    const open = loadActiveSong()
    expect(openSong('missing')).toBeNull()
    expect(loadActiveSong().id).toBe(open.id)
  })

  it('deleting the open song opens the most recent remaining one; restore brings it back', () => {
    const first = { ...loadActiveSong(), title: 'First' }
    saveSong(first)
    const second = { ...newSong(), title: 'Second' }
    saveSong(second)
    const { deleted, open } = deleteSong(second.id)
    expect(deleted?.title).toBe('Second')
    expect(open.id).toBe(first.id)
    expect(listSongs().map(m => m.title)).toEqual(['First'])
    restoreSong(deleted!)
    expect(loadActiveSong().title).toBe('Second')
    expect(listSongs()).toHaveLength(2)
  })

  it('deleting the last song leaves a new empty one', () => {
    const only = loadActiveSong()
    const { open } = deleteSong(only.id)
    expect(open.id).not.toBe(only.id)
    expect(listSongs().map(m => m.id)).toEqual([open.id])
  })

  it('persistent storage is asked once, only when a song has content', async () => {
    const persist = vi.fn(async () => true)
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist, persisted: async () => false } })
    newSong()                                           // blank: no request
    await Promise.resolve()
    expect(persist).not.toHaveBeenCalled()
    saveSong({ ...loadActiveSong(), title: 'Mine' })
    saveSong({ ...loadActiveSong(), title: 'Mine again' })
    await new Promise(r => setTimeout(r, 0))
    expect(persist).toHaveBeenCalledTimes(1)
    Reflect.deleteProperty(navigator, 'storage')
  })

  it('a renamed song shows its new title in the list', () => {
    const song = loadActiveSong()
    saveSong({ ...song, title: 'Renamed' })
    expect(listSongs()[0].title).toBe('Renamed')
  })
})

const written = (title: string, bars: string[][]) => {
  const s = addSection({ ...loadActiveSong(), title, key: 'A Minor', tempo: 90 }, 'Verse', 'verse')
  return updateSection(replaceSectionProgression(s, s.sections[0].id, bars), s.sections[0].id, { repeatCount: 2 })
}

describe('song library: storage blocked or full', () => {
  it('the songs go on working in the page, say they are not saved, and are stored once they can be', () => {
    const real = Storage.prototype.setItem
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError') })
    const song = { ...loadActiveSong(), title: 'Mine' }
    expect(() => saveSong(song)).not.toThrow()
    expect(songsUnsaved()).toBe(true)
    expect(loadActiveSong().title).toBe('Mine')
    expect(songTabs().map(m => m.title)).toEqual(['Mine'])
    spy.mockImplementation(real)
    spy.mockRestore()
    expect(localStorage.length).toBe(0)
    saveSong({ ...song, title: 'Mine, later' })
    expect(songsUnsaved()).toBe(false)
    expect(JSON.parse(localStorage.getItem(`modus-song:${song.id}`)!).title).toBe('Mine, later')
  })

  it('storage that cannot even be read does not stop the page', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError') })
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError') })
    const song = loadActiveSong()
    expect(songTabs().map(m => m.id)).toEqual([song.id])
    get.mockRestore(); set.mockRestore()
    deleteSong(song.id)
  })
})

describe('song library: another tab', () => {
  it('calls back once for the writes of one change, and not for other keys', () => {
    vi.useFakeTimers()
    const heard = vi.fn()
    onSongsChangedElsewhere(heard)
    const fire = (key: string) => window.dispatchEvent(new StorageEvent('storage', { key }))
    fire('layout')
    vi.advanceTimersByTime(200)
    expect(heard).not.toHaveBeenCalled()
    fire('modus-song:x'); fire('modus-songs')
    vi.advanceTimersByTime(200)
    expect(heard).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })
})

describe('songs in a file', () => {
  it('come back whole, as new songs; the same file again adds nothing', () => {
    const song = written('Tune', [['Am', 'Cb7'], [], ['F']])
    song.sections[0].measures[0].chords[0].notes = ['A3', 'C4', 'E4']
    saveSong(song)
    const body = songsFile(savedSongs())
    expect(addSongs(readSongsFile(body)!)).toHaveLength(0)
    localStorage.clear()
    const [back] = addSongs(readSongsFile(body)!)
    expect(back.id).not.toBe(song.id)
    expect(songContent(openSong(back.id)!)).toBe(songContent(song))
    expect(back.sections[0].measures.map(m => m.chords.map(c => [c.symbol, c.valid, c.notes]))).toEqual(
      [[['Am', true, ['A3', 'C4', 'E4']], ['Cb7', true, undefined]], [], [['F', true, undefined]]])
  })

  it('a song changed since the file was saved is not written over', () => {
    const song = written('Tune', [['Am']])
    saveSong(song)
    const body = songsFile(savedSongs())
    saveSong({ ...song, title: 'Tune, changed' })
    addSongs(readSongsFile(body)!)
    expect(songTabs().map(m => m.title)).toEqual(['Tune, changed', 'Tune'])
  })

  it('anything else is refused, and what a file says wrong is put right', () => {
    for (const bad of ['', 'not json', 'null', '{}', '{"app":"modus","kind":"settings","data":{}}', '{"app":"modus","kind":"songs","songs":[]}', '{"app":"modus","kind":"songs","songs":[{"title":"x"}]}'])
      expect(readSongsFile(bad), bad).toBeNull()
    const [song] = readSongsFile(JSON.stringify({ app: 'modus', kind: 'songs', songs: [{ id: 'x"]', title: 7, key: 'H Major', tempo: 9999, beatsPerBar: 'a', sections: [
      null, { id: 'x"]', name: null, color: 'url(x)', repeatCount: -3, measures: [] }, { color: 'verse', measures: [{ chords: [{ symbol: 'Zz' }, { symbol: 3 }, { symbol: 'C', notes: ['C4', 'x', 1] }] }] },
    ] }] }))!
    expect(song).toMatchObject({ schemaVersion: 2, title: '', key: null, tempo: 240 })
    expect(song.beatsPerBar).toBeUndefined()
    expect(song.id).not.toBe('x"]')
    expect(song.sections).toHaveLength(2)
    expect(song.sections[0]).toMatchObject({ name: '', color: 'custom', repeatCount: 1, collapsed: false })
    expect(song.sections[0].measures).toHaveLength(1)
    expect(song.sections[1].measures[0].chords.map(c => [c.symbol, c.valid, c.notes])).toEqual([['Zz', false, undefined], ['C', true, ['C4']]])
  })

  it('the file is named after the song', () => {
    expect(songsFileName('AC/DC: "Más" ñ')).toBe('AC DC Más ñ.modus.json')
    expect(songsFileName('  ')).toBe('song.modus.json')
    expect(songsFileName()).toBe('modus-songs.json')
  })
})
