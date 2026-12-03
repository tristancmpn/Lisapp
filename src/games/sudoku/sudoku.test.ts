import { describe, expect, it } from 'vitest'
import { countSolutions, generateSudoku, PEERS, type SudokuDifficulty } from './generator'
import { gradeSudoku, solveLogically } from './grade'

const clues = (g: Uint8Array) => g.filter((v) => v).length

describe('sudoku', () => {
  it('every generated grid has exactly one solution, consistent with its givens', () => {
    for (const d of [1, 2, 3, 4] as SudokuDifficulty[])
      for (const level of [1, 2, 7, 40, 150]) {
        const p = generateSudoku(d, level)
        expect(countSolutions(p.givens.slice(), 2), `${d}/${level}`).toBe(1)
        for (let i = 0; i < 81; i++) {
          if (p.givens[i]) expect(p.givens[i]).toBe(p.solution[i])
          for (const j of PEERS[i]) expect(p.solution[i]).not.toBe(p.solution[j])
        }
      }
  })

  it('each difficulty needs exactly its own techniques, like in books', () => {
    for (let level = 1; level <= 25; level++) {
      expect(gradeSudoku(generateSudoku(1, level).givens)).toBe(1)
      expect(gradeSudoku(generateSudoku(2, level).givens)).toBe(2)
      const hard = gradeSudoku(generateSudoku(3, level).givens)
      expect(hard).toBeGreaterThanOrEqual(3)
      expect(hard).toBeLessThanOrEqual(5)
      expect(gradeSudoku(generateSudoku(4, level).givens)).toBeGreaterThanOrEqual(6)
    }
  })

  it('the human-style solver never goes wrong (it finds the real solution)', () => {
    for (const d of [3, 4] as SudokuDifficulty[])
      for (let level = 1; level <= 40; level++) {
        const p = generateSudoku(d, level)
        expect(Array.from(solveLogically(p.givens).grid)).toEqual(Array.from(p.solution))
      }
  })

  it('easy grids give more clues', () => {
    expect(clues(generateSudoku(1, 5).givens)).toBeGreaterThanOrEqual(35)
    expect(clues(generateSudoku(2, 5).givens)).toBeGreaterThanOrEqual(29)
  })

  it('the grader solves a known X-Wing grid and rates it expert', () => {
    // Classic X-Wing example grid.
    const g = Uint8Array.from('100000569492056108056109240009640801064010000218035604040500016905061402621000005'.split('').map(Number))
    expect(gradeSudoku(g)).toBeGreaterThanOrEqual(6)
    expect(gradeSudoku(g)).not.toBe(Infinity)
  })
})
