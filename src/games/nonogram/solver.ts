/**
 * Nonogram line solver.
 * A puzzle accepted by `isLineSolvable` can be finished by pure logic, one row or
 * column at a time, with no guessing — and therefore has exactly one solution.
 */

export const UNKNOWN = -1
export const EMPTY = 0
export const FILLED = 1
export type Known = -1 | 0 | 1

/** Lengths of consecutive filled runs. An empty line has the clue [] (displayed as "0"). */
export function runs(line: ArrayLike<number>): number[] {
  const out: number[] = []
  let c = 0
  for (let i = 0; i < line.length; i++) {
    if (line[i] === FILLED) c++
    else if (c) {
      out.push(c)
      c = 0
    }
  }
  if (c) out.push(c)
  return out
}

/**
 * Deduce what can be deduced on one line.
 * Returns the refined line, or null if the line contradicts its clue.
 */
export function solveLine(clue: number[], line: Known[]): Known[] | null {
  const n = line.length
  const k = clue.length
  // memo[pos * (k + 1) + j] : can blocks j..k-1 fit in cells pos..n-1 ? (0 = unknown, 1 = yes, 2 = no)
  const memo = new Uint8Array((n + 1) * (k + 1))

  const fits = (pos: number, j: number): boolean => {
    const key = pos * (k + 1) + j
    if (memo[key]) return memo[key] === 1
    let ok = false
    if (j === k) {
      ok = true
      for (let i = pos; i < n; i++) if (line[i] === FILLED) { ok = false; break }
    } else if (pos < n) {
      // option A: cell `pos` is empty
      if (line[pos] !== FILLED && fits(pos + 1, j)) ok = true
      // option B: block j starts at `pos`
      if (!ok && canPlace(pos, clue[j])) ok = fits(Math.min(pos + clue[j] + 1, n), j + 1)
    }
    memo[key] = ok ? 1 : 2
    return ok
  }

  const canPlace = (pos: number, len: number): boolean => {
    if (pos + len > n) return false
    for (let i = pos; i < pos + len; i++) if (line[i] === EMPTY) return false
    return pos + len === n || line[pos + len] !== FILLED
  }

  if (!fits(0, 0)) return null

  const canFill = new Uint8Array(n)
  const canEmpty = new Uint8Array(n)
  const seen = new Uint8Array((n + 1) * (k + 1))
  const stack: [number, number][] = [[0, 0]]
  while (stack.length) {
    const [pos, j] = stack.pop()!
    const key = pos * (k + 1) + j
    if (seen[key]) continue
    seen[key] = 1
    if (j === k) {
      for (let i = pos; i < n; i++) canEmpty[i] = 1
      continue
    }
    if (pos >= n) continue
    if (line[pos] !== FILLED && fits(pos + 1, j)) {
      canEmpty[pos] = 1
      stack.push([pos + 1, j])
    }
    const len = clue[j]
    if (canPlace(pos, len)) {
      const next = Math.min(pos + len + 1, n)
      if (fits(next, j + 1)) {
        for (let i = pos; i < pos + len; i++) canFill[i] = 1
        if (pos + len < n) canEmpty[pos + len] = 1
        stack.push([next, j + 1])
      }
    }
  }

  const out = line.slice()
  for (let i = 0; i < n; i++) {
    if (canFill[i] && !canEmpty[i]) out[i] = FILLED
    else if (!canFill[i] && canEmpty[i]) out[i] = EMPTY
  }
  return out
}

/** Repeatedly solves rows and columns. Returns true if the whole grid gets determined. */
export function isLineSolvable(rowClues: number[][], colClues: number[][]): boolean {
  return lineSolve(rowClues, colClues) > 0
}

/**
 * Returns how many row+column sweeps the logic needs (a rough difficulty score),
 * or 0 if the puzzle cannot be finished without guessing.
 */
export function lineSolve(rowClues: number[][], colClues: number[][]): number {
  const h = rowClues.length
  const w = colClues.length
  const grid: Known[] = new Array(w * h).fill(UNKNOWN)
  const dirtyRows = new Array(h).fill(true)
  const dirtyCols = new Array(w).fill(true)
  let changed = true
  let sweeps = 0
  while (changed) {
    changed = false
    sweeps++
    for (let r = 0; r < h; r++) {
      if (!dirtyRows[r]) continue
      dirtyRows[r] = false
      const line = grid.slice(r * w, r * w + w) as Known[]
      const res = solveLine(rowClues[r], line)
      if (!res) return 0
      for (let c = 0; c < w; c++) {
        if (res[c] !== line[c]) {
          grid[r * w + c] = res[c]
          dirtyCols[c] = true
          changed = true
        }
      }
    }
    for (let c = 0; c < w; c++) {
      if (!dirtyCols[c]) continue
      dirtyCols[c] = false
      const line: Known[] = []
      for (let r = 0; r < h; r++) line.push(grid[r * w + c])
      const res = solveLine(colClues[c], line)
      if (!res) return 0
      for (let r = 0; r < h; r++) {
        if (res[r] !== line[r]) {
          grid[r * w + c] = res[r]
          dirtyRows[r] = true
          changed = true
        }
      }
    }
  }
  return grid.every((v) => v !== UNKNOWN) ? sweeps : 0
}
