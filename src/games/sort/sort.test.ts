import { describe, expect, it } from 'vitest'
import { CAPACITY, colorsForLevel, generateSort, isSolvable, pour, solvability } from './logic'

describe('tri de couleurs', () => {
  it('pours only on a matching colour and as much as fits', () => {
    const { tubes, moved } = pour([[0, 1, 1], [2, 1], []], 0, 1)
    expect(moved).toBe(2)
    expect(tubes).toEqual([[0], [2, 1, 1, 1], []])
    expect(pour([[0, 1], [2]], 0, 1).moved).toBe(0)
  })

  it('levels 1–150 are solvable, with every colour present exactly 4 times', () => {
    for (let level = 1; level <= 150; level++) {
      const tubes = generateSort(level)
      const counts = new Map<number, number>()
      for (const t of tubes) for (const c of t) counts.set(c, (counts.get(c) ?? 0) + 1)
      expect(counts.size).toBe(colorsForLevel(level))
      for (const n of counts.values()) expect(n).toBe(CAPACITY)
      expect(isSolvable(tubes), `level ${level}`).toBe(true)
    }
  })

  it('tells a real dead end apart from a position that can still be won', () => {
    expect(solvability([[0, 1, 0, 1], [1, 0, 1, 0]])).toBe('no')
    expect(solvability([[0, 1, 0, 1], [1, 0, 1, 0], []])).toBe('yes')
  })
})
