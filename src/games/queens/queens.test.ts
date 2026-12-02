import { describe, expect, it } from 'vitest'
import { countQueens, generateQueens } from './logic'

describe('reines', () => {
  it('each level has exactly one solution, and the stored one is valid', () => {
    for (const level of [1, 2, 3, 10, 16, 30, 46, 60, 91]) {
      const p = generateQueens(level)
      const { n, regions, solution } = p
      expect(countQueens(n, regions), `level ${level}`).toBe(1)
      expect(new Set(solution).size).toBe(n)
      expect(new Set(solution.map((c, r) => regions[r * n + c])).size).toBe(n)
      for (let r = 1; r < n; r++) expect(Math.abs(solution[r] - solution[r - 1])).toBeGreaterThan(1)
      expect(new Set(regions).size).toBe(n)
    }
  })
})
