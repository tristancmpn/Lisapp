import { describe, expect, it } from 'vitest'
import { countSolutions, generateSudoku, PEERS, solvableWithSingles } from './generator'

describe('sudoku', () => {
  it('every generated level has exactly one solution, consistent with its givens', () => {
    for (const level of [1, 2, 5, 11, 25, 41, 70, 101, 150]) {
      const p = generateSudoku(level)
      expect(countSolutions(p.givens.slice(), 2), `level ${level}`).toBe(1)
      for (let i = 0; i < 81; i++) {
        if (p.givens[i]) expect(p.givens[i]).toBe(p.solution[i])
        for (const j of PEERS[i]) expect(p.solution[i]).not.toBe(p.solution[j])
      }
    }
  })

  it('easy and medium levels are solvable with simple techniques', () => {
    for (const level of [1, 3, 10, 12, 30, 40]) expect(solvableWithSingles(generateSudoku(level).givens)).toBe(true)
  })

  it('harder levels have fewer clues', () => {
    const clues = (l: number) => generateSudoku(l).givens.filter((v) => v).length
    expect(clues(1)).toBeGreaterThan(clues(50))
    expect(clues(120)).toBeLessThanOrEqual(28)
  })
})
