import { describe, expect, it } from 'vitest'
import { countSolutions, probeSolve } from '../nonogram/advanced'
import { cluesOf } from '../nonogram/generator'
import { lineSolve } from '../nonogram/solver'
import { HARD_NONOGRAMS } from './puzzles'

describe('nonogramme difficile', () => {
  it('has 20 grids of 15×15', () => {
    expect(HARD_NONOGRAMS).toHaveLength(20)
    for (const p of HARD_NONOGRAMS) {
      expect(p.rows).toHaveLength(15)
      for (const r of p.rows) expect(r).toHaveLength(15)
    }
  })

  HARD_NONOGRAMS.forEach((p, k) => {
    it(`défi ${k + 1}: one solution, too hard for line logic, solvable without guessing`, () => {
      const g = new Uint8Array(p.rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0)))
      const { rowClues, colClues } = cluesOf(g, 15)
      expect(lineSolve(rowClues, colClues)).toBe(0)
      const res = probeSolve(rowClues, colClues)
      expect(res.solved).toBe(true)
      expect(res.probes).toBe(p.probes)
      expect(countSolutions(rowClues, colClues, 2)).toBe(1)
    })
  })
})
