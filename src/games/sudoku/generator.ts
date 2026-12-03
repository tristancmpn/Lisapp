import { levelRng, type Rng } from '../../lib/rng'
import { gradeSudoku } from './grade'

export interface SudokuPuzzle {
  level: number
  /** 81 cells, 0 = empty. */
  givens: Uint8Array
  solution: Uint8Array
}

export type SudokuDifficulty = 1 | 2 | 3 | 4

/**
 * The four book difficulties, rated by the hardest technique needed (see grade.ts):
 *  Facile    : hidden singles only, about 36 clues
 *  Moyen     : naked singles are needed, about 30 clues
 *  Difficile : pointing / claiming, pairs or triples
 *  Expert    : X-Wing, XY-Wing, Swordfish…
 * `floor` stops removing clues once the grid gets that sparse (easy grids stay roomy).
 */
export const SUDOKU_DIFFICULTIES: Record<SudokuDifficulty, { name: string; min: number; max: number; floor: number }> = {
  1: { name: 'Facile', min: 1, max: 1, floor: 36 },
  2: { name: 'Moyen', min: 2, max: 2, floor: 30 },
  3: { name: 'Difficile', min: 3, max: 5, floor: 0 },
  4: { name: 'Expert', min: 6, max: 7, floor: 0 },
}

const ROW = (i: number) => Math.floor(i / 9)
const COL = (i: number) => i % 9
const BOX = (i: number) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3)

/** The 20 cells that share a row, column or box with each cell. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = []
  for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) out.push(j)
  return out
})

const popcount = (m: number) => {
  let c = 0
  while (m) {
    m &= m - 1
    c++
  }
  return c
}

function candidates(grid: Uint8Array, i: number): number {
  let used = 0
  for (const p of PEERS[i]) if (grid[p]) used |= 1 << grid[p]
  return ~used & 0b1111111110
}

/** Counts solutions, stopping at `limit`. Optionally randomizes the digit order (for filling). */
export function countSolutions(grid: Uint8Array, limit = 2, rng?: Rng): number {
  let best = -1
  let bestMask = 0
  let bestCount = 10
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue
    const m = candidates(grid, i)
    const c = popcount(m)
    if (c === 0) return 0
    if (c < bestCount) {
      best = i
      bestMask = m
      bestCount = c
      if (c === 1) break
    }
  }
  if (best === -1) return 1
  const digits: number[] = []
  for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d)
  if (rng)
    for (let k = digits.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1))
      ;[digits[k], digits[j]] = [digits[j], digits[k]]
    }
  let total = 0
  for (const d of digits) {
    grid[best] = d
    total += countSolutions(grid, limit - total, rng)
    if (total >= limit) break
  }
  grid[best] = 0
  return total
}

function fillGrid(rng: Rng): Uint8Array {
  const grid = new Uint8Array(81)
  const fill = (): boolean => {
    let best = -1
    let bestMask = 0
    let bestCount = 10
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue
      const m = candidates(grid, i)
      const c = popcount(m)
      if (c < bestCount) {
        best = i
        bestMask = m
        bestCount = c
      }
    }
    if (best === -1) return true
    const digits: number[] = []
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d)
    for (let k = digits.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1))
      ;[digits[k], digits[j]] = [digits[j], digits[k]]
    }
    for (const d of digits) {
      grid[best] = d
      if (fill()) return true
    }
    grid[best] = 0
    return false
  }
  fill()
  return grid
}

const cache = new Map<string, SudokuPuzzle>()

/**
 * Level `level` of a difficulty: a full grid, then clues removed in symmetric pairs (like in
 * books) as long as the grid stays solvable with that difficulty's techniques. If it ends up
 * too easy, try another grid.
 */
export function generateSudoku(difficulty: SudokuDifficulty, level: number): SudokuPuzzle {
  const key = `${difficulty}:${level}`
  const hit = cache.get(key)
  if (hit) return hit
  const { min, max, floor } = SUDOKU_DIFFICULTIES[difficulty]
  for (let attempt = 0; ; attempt++) {
    const rng = levelRng(`sudoku${difficulty}`, level, attempt)
    const solution = fillGrid(rng)
    const givens = solution.slice()
    const order = Array.from({ length: 41 }, (_, i) => i)
    for (let k = 40; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1))
      ;[order[k], order[j]] = [order[j], order[k]]
    }
    let clues = 81
    for (const i of order) {
      if (clues <= floor) break
      const j = 80 - i
      const a = givens[i]
      const b = givens[j]
      givens[i] = 0
      givens[j] = 0
      if (gradeSudoku(givens, max) <= max) clues -= i === j ? 1 : 2
      else {
        givens[i] = a
        givens[j] = b
      }
    }
    if (gradeSudoku(givens, max) >= min) {
      const puzzle = { level, givens, solution }
      cache.set(key, puzzle)
      return puzzle
    }
  }
}
