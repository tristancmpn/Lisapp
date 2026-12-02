import { levelRng, type Rng } from '../../lib/rng'
import { tierFor, type Tier } from '../tiers'

export interface SudokuPuzzle {
  level: number
  /** 81 cells, 0 = empty. */
  givens: Uint8Array
  solution: Uint8Array
  tier: string
}

/**
 * Difficulty tiers. `clues` is the target number of given digits; `singles` means the grid
 * must be solvable with the two basic techniques only (naked + hidden singles).
 */
export const SUDOKU_TIERS: Tier<{ clues: number; singles: boolean }>[] = [
  { from: 1, name: 'Facile', params: { clues: 38, singles: true } },
  { from: 11, name: 'Moyen', params: { clues: 32, singles: true } },
  { from: 41, name: 'Difficile', params: { clues: 27, singles: false } },
  { from: 101, name: 'Expert', params: { clues: 23, singles: false } },
]

const ROW = (i: number) => Math.floor(i / 9)
const COL = (i: number) => i % 9
const BOX = (i: number) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3)

/** The 20 cells that share a row, column or box with each cell. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = []
  for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) out.push(j)
  return out
})

const UNITS: number[][] = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) =>
    Array.from({ length: 9 }, (_, k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)),
  ),
]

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

/** True if the grid can be finished using only naked and hidden singles. */
export function solvableWithSingles(start: Uint8Array): boolean {
  const g = start.slice()
  let progress = true
  while (progress) {
    progress = false
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue
      const m = candidates(g, i)
      if (popcount(m) === 1) {
        g[i] = Math.log2(m)
        progress = true
      }
    }
    for (const unit of UNITS) {
      for (let d = 1; d <= 9; d++) {
        let spot = -1
        let count = 0
        let placed = false
        for (const i of unit) {
          if (g[i] === d) placed = true
          else if (!g[i] && candidates(g, i) & (1 << d)) {
            spot = i
            count++
          }
        }
        if (!placed && count === 1) {
          g[spot] = d
          progress = true
        }
      }
    }
  }
  return g.every((v) => v !== 0)
}

const cache = new Map<number, SudokuPuzzle>()

export function generateSudoku(level: number): SudokuPuzzle {
  const hit = cache.get(level)
  if (hit) return hit
  const tier = tierFor(SUDOKU_TIERS, level)
  const rng = levelRng('sudoku', level)
  const solution = fillGrid(rng)
  const givens = solution.slice()
  const order = Array.from({ length: 81 }, (_, i) => i)
  for (let k = 80; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1))
    ;[order[k], order[j]] = [order[j], order[k]]
  }
  let clues = 81
  for (const i of order) {
    if (clues <= tier.params.clues) break
    const keep = givens[i]
    givens[i] = 0
    const ok = countSolutions(givens.slice(), 2) === 1 && (!tier.params.singles || solvableWithSingles(givens))
    if (ok) clues--
    else givens[i] = keep
  }
  const puzzle = { level, givens, solution, tier: tier.name }
  cache.set(level, puzzle)
  return puzzle
}
