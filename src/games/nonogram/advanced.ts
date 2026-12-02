import { solveLine, UNKNOWN, type Known } from './solver.ts'

/**
 * Advanced nonogram reasoning, used to build and check the "hard mode" grids.
 *
 * - `propagate`: line-by-line logic until nothing changes (what a careful player does first).
 * - `probeSolve`: when line logic is stuck, try a cell both ways; if one choice leads to a
 *   contradiction, the other one is forced. That is still pure logic (no guessing),
 *   but much harder for a human: the number of such steps is our difficulty score.
 * - `countSolutions`: exhaustive search, to prove a grid has exactly one solution.
 */

type Grid = Known[]

/** Runs line logic until a fixpoint. Mutates `grid`. Returns false on contradiction. */
export function propagate(grid: Grid, rowClues: number[][], colClues: number[][]): boolean {
  const h = rowClues.length
  const w = colClues.length
  const dirtyRows = new Array(h).fill(true)
  const dirtyCols = new Array(w).fill(true)
  let changed = true
  while (changed) {
    changed = false
    for (let r = 0; r < h; r++) {
      if (!dirtyRows[r]) continue
      dirtyRows[r] = false
      const line = grid.slice(r * w, r * w + w)
      const res = solveLine(rowClues[r], line)
      if (!res) return false
      for (let c = 0; c < w; c++)
        if (res[c] !== line[c]) {
          grid[r * w + c] = res[c]
          dirtyCols[c] = true
          changed = true
        }
    }
    for (let c = 0; c < w; c++) {
      if (!dirtyCols[c]) continue
      dirtyCols[c] = false
      const line: Known[] = []
      for (let r = 0; r < h; r++) line.push(grid[r * w + c])
      const res = solveLine(colClues[c], line)
      if (!res) return false
      for (let r = 0; r < h; r++)
        if (res[r] !== line[r]) {
          grid[r * w + c] = res[r]
          dirtyRows[r] = true
          changed = true
        }
    }
  }
  return true
}

export interface ProbeResult {
  solved: boolean
  /** Cells deduced by contradiction (the "hard" steps). */
  probes: number
  /** Unknown cells left when line logic first got stuck. */
  stuckAt: number
}

export function probeSolve(rowClues: number[][], colClues: number[][]): ProbeResult {
  const size = rowClues.length * colClues.length
  const grid: Grid = new Array(size).fill(UNKNOWN)
  if (!propagate(grid, rowClues, colClues)) return { solved: false, probes: 0, stuckAt: size }
  const stuckAt = grid.filter((v) => v === UNKNOWN).length
  let probes = 0
  while (grid.includes(UNKNOWN)) {
    let progress = false
    for (let i = 0; i < size && !progress; i++) {
      if (grid[i] !== UNKNOWN) continue
      const ifFilled = grid.slice()
      ifFilled[i] = 1
      const filledOk = propagate(ifFilled, rowClues, colClues)
      const ifEmpty = grid.slice()
      ifEmpty[i] = 0
      const emptyOk = propagate(ifEmpty, rowClues, colClues)
      if (!filledOk && !emptyOk) return { solved: false, probes, stuckAt }
      if (filledOk && emptyOk) continue
      grid[i] = filledOk ? 1 : 0
      if (!propagate(grid, rowClues, colClues)) return { solved: false, probes, stuckAt }
      probes++
      progress = true
    }
    if (!progress) return { solved: false, probes, stuckAt }
  }
  return { solved: true, probes, stuckAt }
}

/** Number of solutions, up to `limit`. */
export function countSolutions(rowClues: number[][], colClues: number[][], limit = 2): number {
  const size = rowClues.length * colClues.length
  let found = 0
  const search = (grid: Grid) => {
    if (found >= limit) return
    if (!propagate(grid, rowClues, colClues)) return
    const i = grid.indexOf(UNKNOWN)
    if (i === -1) {
      found++
      return
    }
    for (const v of [1, 0] as const) {
      const next = grid.slice()
      next[i] = v
      search(next)
    }
  }
  search(new Array(size).fill(UNKNOWN))
  return found
}
