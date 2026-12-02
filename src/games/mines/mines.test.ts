import { describe, expect, it } from 'vitest'
import { generateMines, MINES_TIERS, neighbours, solvableWithoutGuessing } from './logic'
import { tierFor } from '../tiers'

describe('démineur', () => {
  it('levels 1–120 can be cleared without guessing, from a safe empty start', () => {
    for (let level = 1; level <= 120; level++) {
      const p = generateMines(level)
      const { mines } = tierFor(MINES_TIERS, level).params
      expect(p.mines.reduce((a, b) => a + b, 0)).toBe(mines)
      expect(p.mines[p.start]).toBe(0)
      expect(p.counts[p.start]).toBe(0)
      for (const j of neighbours(p.start, p.cols, p.rows)) expect(p.mines[j]).toBe(0)
      expect(solvableWithoutGuessing(p), `level ${level}`).toBe(true)
    }
  })
})
