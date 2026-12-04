import { runs } from './solver'

const EMPTY = 0
const FILL = 1
const MARK = 2

/**
 * After a move, puts a cross on the empty cells of every line that the move just completed
 * (its filled runs now match its clue). Lines that were already complete are left alone, so
 * a cross she removed on purpose doesn't come back.
 */
export function autoCross(before: ArrayLike<number>, after: Uint8Array, rowClues: number[][], colClues: number[][], n: number): Uint8Array {
  const done = (g: ArrayLike<number>, cells: number[], clue: number[]) => runs(cells.map((i) => (g[i] === FILL ? 1 : 0))).join() === clue.join()
  const out = after.slice()
  const lines: [number[], number[]][] = []
  for (let r = 0; r < n; r++) lines.push([Array.from({ length: n }, (_, c) => r * n + c), rowClues[r]])
  for (let c = 0; c < n; c++) lines.push([Array.from({ length: n }, (_, r) => r * n + c), colClues[c]])
  for (const [cells, clue] of lines)
    if (done(after, cells, clue) && !done(before, cells, clue)) for (const i of cells) if (out[i] === EMPTY) out[i] = MARK
  return out
}
