import { levelRng } from '../../lib/rng'
import { tierFor, type Tier } from '../tiers'

export interface MinesPuzzle {
  level: number
  cols: number
  rows: number
  mines: Uint8Array
  /** Number of neighbouring mines for every cell. */
  counts: Uint8Array
  /** Where Lisa should start: a guaranteed empty area. */
  start: number
  total: number
}

export const MINES_TIERS: Tier<{ cols: number; rows: number; mines: number }>[] = [
  { from: 1, name: 'Facile', params: { cols: 8, rows: 10, mines: 12 } },
  { from: 11, name: 'Moyen', params: { cols: 9, rows: 12, mines: 19 } },
  { from: 31, name: 'Difficile', params: { cols: 10, rows: 14, mines: 27 } },
  { from: 61, name: 'Expert', params: { cols: 10, rows: 15, mines: 32 } },
  { from: 101, name: 'Maître', params: { cols: 10, rows: 16, mines: 37 } },
]

export function neighbours(i: number, cols: number, rows: number): number[] {
  const r = Math.floor(i / cols)
  const c = i % cols
  const out: number[] = []
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue
      const rr = r + dr
      const cc = c + dc
      if (rr >= 0 && cc >= 0 && rr < rows && cc < cols) out.push(rr * cols + cc)
    }
  return out
}

export function countsOf(mines: Uint8Array, cols: number, rows: number): Uint8Array {
  const counts = new Uint8Array(cols * rows)
  for (let i = 0; i < counts.length; i++) for (const j of neighbours(i, cols, rows)) counts[i] += mines[j]
  return counts
}

/** Reveals a cell; empty cells (0) open their whole area. Mutates `revealed`. */
export function flood(start: number, counts: Uint8Array, revealed: Uint8Array, flagged: Uint8Array, cols: number, rows: number) {
  const stack = [start]
  while (stack.length) {
    const i = stack.pop()!
    if (revealed[i] || flagged[i]) continue
    revealed[i] = 1
    if (counts[i] === 0) for (const j of neighbours(i, cols, rows)) if (!revealed[j]) stack.push(j)
  }
}

/**
 * Plays the board with pure logic from the start cell (single-cell rules, then the
 * "subset" rule between pairs of numbers, then the total mine count).
 * Returns true if the whole board can be cleared without ever guessing.
 */
export function solvableWithoutGuessing(p: Omit<MinesPuzzle, 'level'>): boolean {
  const { cols, rows, mines, counts, start, total } = p
  const size = cols * rows
  const revealed = new Uint8Array(size)
  const flagged = new Uint8Array(size)
  flood(start, counts, revealed, flagged, cols, rows)

  const reveal = (i: number) => {
    if (mines[i]) throw new Error('logic error: revealed a mine')
    flood(i, counts, revealed, flagged, cols, rows)
  }

  for (let guard = 0; guard < 10_000; guard++) {
    let changed = false
    const constraints: { cells: number[]; need: number }[] = []
    for (let i = 0; i < size; i++) {
      if (!revealed[i] || !counts[i]) continue
      const unknown: number[] = []
      let flags = 0
      for (const j of neighbours(i, cols, rows)) {
        if (flagged[j]) flags++
        else if (!revealed[j]) unknown.push(j)
      }
      if (!unknown.length) continue
      const need = counts[i] - flags
      if (need === 0) {
        unknown.forEach(reveal)
        changed = true
      } else if (need === unknown.length) {
        unknown.forEach((j) => (flagged[j] = 1))
        changed = true
      } else constraints.push({ cells: unknown, need })
    }
    if (changed) continue

    // Subset rule: if A's unknown cells are all inside B's, the rest of B holds (B.need − A.need) mines.
    outer: for (const a of constraints)
      for (const b of constraints) {
        if (a === b || a.cells.length >= b.cells.length) continue
        if (!a.cells.every((x) => b.cells.includes(x))) continue
        const rest = b.cells.filter((x) => !a.cells.includes(x))
        const restNeed = b.need - a.need
        if (restNeed === 0) {
          rest.forEach(reveal)
          changed = true
          break outer
        }
        if (restNeed === rest.length) {
          rest.forEach((j) => (flagged[j] = 1))
          changed = true
          break outer
        }
      }
    if (changed) continue

    // Mine count rule.
    let unknownLeft = 0
    let flagsLeft = total
    for (let i = 0; i < size; i++) {
      if (flagged[i]) flagsLeft--
      else if (!revealed[i]) unknownLeft++
    }
    if (unknownLeft === 0) return true
    if (flagsLeft === 0) {
      for (let i = 0; i < size; i++) if (!revealed[i] && !flagged[i]) reveal(i)
      return true
    }
    if (flagsLeft === unknownLeft) return true
    return false
  }
  return false
}

const cache = new Map<number, MinesPuzzle>()

export function generateMines(level: number): MinesPuzzle {
  const hit = cache.get(level)
  if (hit) return hit
  const { cols, rows, mines: total } = tierFor(MINES_TIERS, level).params
  const size = cols * rows
  for (let attempt = 0; ; attempt++) {
    const rng = levelRng('mines', level, attempt)
    const sr = 2 + Math.floor(rng() * (rows - 4))
    const sc = 1 + Math.floor(rng() * (cols - 2))
    const start = sr * cols + sc
    const safe = new Set([start, ...neighbours(start, cols, rows)])
    const mines = new Uint8Array(size)
    let placed = 0
    while (placed < total) {
      const i = Math.floor(rng() * size)
      if (mines[i] || safe.has(i)) continue
      mines[i] = 1
      placed++
    }
    const counts = countsOf(mines, cols, rows)
    const p = { level, cols, rows, mines, counts, start, total }
    if (solvableWithoutGuessing(p)) {
      cache.set(level, p)
      return p
    }
  }
}
