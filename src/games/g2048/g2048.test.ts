import { describe, expect, it } from 'vitest'
import { CLASSIC, initialTiles, slide, type Tile } from './logic'

const t = (v: number, r: number, c: number): Tile => ({ id: Math.random(), v, r, c })
const values = (tiles: Tile[], n: number) => {
  const g = new Array(n * n).fill(0)
  for (const x of tiles) g[x.r * n + x.c] = x.v
  return g
}

describe('2048', () => {
  const spec = CLASSIC

  it('merges each pair only once per move', () => {
    const res = slide(spec, [t(2, 0, 0), t(2, 0, 1), t(2, 0, 2), t(2, 0, 3)], 'left')!
    expect(values(res.tiles, 4).slice(0, 4)).toEqual([4, 4, 0, 0])
    expect(res.gained).toBe(8)
  })

  it('does not merge 4 + 2 + 2 into 8', () => {
    const res = slide(spec, [t(4, 0, 0), t(2, 0, 1), t(2, 0, 2)], 'left')!
    expect(values(res.tiles, 4).slice(0, 4)).toEqual([4, 4, 0, 0])
  })

  it('returns null when nothing moves', () => {
    expect(slide(spec, [t(2, 0, 0), t(4, 0, 1)], 'left')).toBeNull()
  })

  it('rocks split a line in two', () => {
    const rocky = { size: 4, rocks: [1] }
    const res = slide(rocky, [t(2, 0, 0), t(2, 0, 3)], 'left')!
    expect(values(res.tiles, 4).slice(0, 4)).toEqual([2, 0, 2, 0])
  })

  it('each game is different, but a game replays the same from its seed', () => {
    const a = initialTiles(CLASSIC, 1).map(({ v, r, c }) => [v, r, c])
    expect(initialTiles(CLASSIC, 1).map(({ v, r, c }) => [v, r, c])).toEqual(a)
    const others = [2, 3, 4, 5].map((seed) => JSON.stringify(initialTiles(CLASSIC, seed).map(({ v, r, c }) => [v, r, c])))
    expect(others.some((o) => o !== JSON.stringify(a))).toBe(true)
  })
})
