import { levelRng, type Rng } from '../../lib/rng'
import { PICTURES } from './pictures'
import { lineSolve, runs } from './solver'

export interface NonogramPuzzle {
  level: number
  size: number
  /** Row-major, 1 = filled. */
  solution: Uint8Array
  rowClues: number[][]
  colClues: number[][]
  /** Name of the hand-drawn picture, if this level has one. */
  name?: string
}

/**
 * Lisa plays a lot: we start directly on 10×10, then move to 15×15 for good.
 * Difficulty keeps rising inside 15×15 through sparser grids that need more logic.
 */
const BUCKETS: { from: number; size: number }[] = [
  { from: 1, size: 10 },
  { from: 13, size: 15 },
]

/** Minimum number of logic sweeps a generated level must need (higher = harder). */
export function minSweeps(level: number, size: number): number {
  if (size < 15) return 4
  return Math.min(9, 5 + Math.floor((level - 13) / 25))
}

export function sizeForLevel(level: number): { size: number; indexInBucket: number } {
  let b = BUCKETS[0]
  for (const x of BUCKETS) if (level >= x.from) b = x
  return { size: b.size, indexInBucket: level - b.from }
}

export function cluesOf(solution: Uint8Array, size: number) {
  const rowClues: number[][] = []
  const colClues: number[][] = []
  for (let r = 0; r < size; r++) rowClues.push(runs(solution.subarray(r * size, r * size + size)))
  for (let c = 0; c < size; c++) {
    const col: number[] = []
    for (let r = 0; r < size; r++) col.push(solution[r * size + c])
    colClues.push(runs(col))
  }
  return { rowClues, colClues }
}

function fromRows(rows: string[]): Uint8Array {
  const size = rows.length
  const out = new Uint8Array(size * size)
  rows.forEach((row, r) => [...row].forEach((ch, c) => (out[r * size + c] = ch === '#' ? 1 : 0)))
  return out
}

/** A random, blobby, often symmetric pattern — looks like a little motif, not noise. */
function randomPattern(size: number, rng: Rng, density: number): Uint8Array {
  let g = new Uint8Array(size * size)
  const mirror = rng() < 0.7
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cc = mirror && c >= size / 2 ? size - 1 - c : c
      if (mirror && c !== cc) g[r * size + c] = g[r * size + cc]
      else g[r * size + c] = rng() < density ? 1 : 0
    }
  }
  // One smoothing pass: each cell follows the majority of its neighbourhood.
  const next = new Uint8Array(g.length)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let sum = 0
      let count = 0
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr
          const c2 = c + dc
          if (rr < 0 || c2 < 0 || rr >= size || c2 >= size) continue
          sum += g[rr * size + c2]
          count++
        }
      next[r * size + c] = sum * 2 > count ? 1 : sum * 2 === count ? g[r * size + c] : 0
    }
  }
  g = next
  return g
}

function fillRatio(g: Uint8Array) {
  let s = 0
  for (const v of g) s += v
  return s / g.length
}

const cache = new Map<number, NonogramPuzzle>()

export function generateNonogram(level: number): NonogramPuzzle {
  const hit = cache.get(level)
  if (hit) return hit
  const { size, indexInBucket } = sizeForLevel(level)

  let solution: Uint8Array | undefined
  let name: string | undefined
  const picture = PICTURES[size]?.[indexInBucket]
  if (picture) {
    solution = fromRows(picture.rows)
    name = picture.name
  } else {
    // Try many candidates; keep the first one hard enough, else the hardest valid one.
    let best: { g: Uint8Array; sweeps: number } | undefined
    const target = minSweeps(level, size)
    for (let attempt = 0; attempt < 600; attempt++) {
      const rng = levelRng('nonogram', level, attempt)
      const density = 0.44 + rng() * 0.12
      const g = randomPattern(size, rng, density)
      const ratio = fillRatio(g)
      if (ratio < 0.35 || ratio > 0.7) continue
      const { rowClues, colClues } = cluesOf(g, size)
      const sweeps = lineSolve(rowClues, colClues)
      if (!sweeps) continue
      if (!best || sweeps > best.sweeps) best = { g, sweeps }
      if (sweeps >= target) break
    }
    solution = best?.g
    // Safety net (practically never reached): a full-but-one-row grid is always solvable.
    if (!solution) solution = new Uint8Array(size * size).fill(1)
  }

  const { rowClues, colClues } = cluesOf(solution, size)
  const puzzle = { level, size, solution, rowClues, colClues, name }
  cache.set(level, puzzle)
  return puzzle
}

/** XP for finishing a level: bigger grids are worth more. */
export const nonogramXp = (level: number) => 10 + generateNonogram(level).size * 2
