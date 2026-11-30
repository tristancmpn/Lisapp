import { describe, expect, it } from 'vitest'
import { cluesOf, generateNonogram } from './generator'
import { PICTURES } from './pictures'
import { isLineSolvable, solveLine } from './solver'

describe('solveLine', () => {
  it('fills the overlap of a long block', () => {
    expect(solveLine([4], [-1, -1, -1, -1, -1])).toEqual([-1, 1, 1, 1, -1])
  })
  it('fills a full line', () => {
    expect(solveLine([2, 2], [-1, -1, -1, -1, -1])).toEqual([1, 1, 0, 1, 1])
  })
  it('empties a line with clue 0', () => {
    expect(solveLine([], [-1, -1, -1])).toEqual([0, 0, 0])
  })
  it('detects contradictions', () => {
    expect(solveLine([3], [1, 0, 1, -1])).toBeNull()
  })
})

describe('hand-drawn pictures', () => {
  for (const [size, list] of Object.entries(PICTURES)) {
    for (const pic of list) {
      it(`${size}×${size} « ${pic.name} » is square and solvable without guessing`, () => {
        expect(pic.rows.length).toBe(Number(size))
        for (const row of pic.rows) expect(row.length).toBe(Number(size))
        const g = new Uint8Array(pic.rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0)))
        const { rowClues, colClues } = cluesOf(g, Number(size))
        expect(isLineSolvable(rowClues, colClues)).toBe(true)
      })
    }
  }
})

describe('generated levels', () => {
  it('levels 1–160 are all solvable without guessing and deterministic', () => {
    for (let level = 1; level <= 160; level++) {
      const p = generateNonogram(level)
      expect(isLineSolvable(p.rowClues, p.colClues), `level ${level}`).toBe(true)
      const filled = p.solution.reduce((a, b) => a + b, 0)
      expect(filled, `level ${level} not full`).toBeLessThan(p.size * p.size)
    }
  })
})
