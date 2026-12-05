import { levelRng, type Rng } from '../../lib/rng'
import { tierFor, type Tier } from '../tiers'

/**
 * Queens: an n×n grid split into n coloured regions. Place n queens so that every row,
 * every column and every region holds exactly one, and no two queens touch (even diagonally).
 */
export interface QueensPuzzle {
  level: number
  n: number
  /** Region index of each cell, row-major. */
  regions: number[]
  /** Column of the queen in each row. */
  solution: number[]
}

export const QUEENS_TIERS: Tier<{ n: number }>[] = [
  { from: 1, name: '7 × 7', params: { n: 7 } },
  { from: 16, name: '8 × 8', params: { n: 8 } },
  { from: 46, name: '9 × 9', params: { n: 9 } },
  { from: 91, name: '10 × 10', params: { n: 10 } },
  { from: 151, name: '11 × 11', params: { n: 11 } },
]

/** Soft pastel region colours, all readable under a dark crown. */
export const REGION_COLORS = [
  '#B9A3E3', // lavande
  '#FFC992', // abricot
  '#96BEFF', // ciel
  '#B3DFA0', // vert tendre
  '#7FC8A9', // jade
  '#FF7B60', // corail
  '#E6F388', // citron
  '#D29BE8', // orchidée
  '#62EFEA', // menthe
  '#FFB7D5', // rose
  '#D7B990', // sable
]

function shuffle<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A random placement of n non-touching queens, one per row and column. */
function randomQueens(n: number, rng: Rng): number[] | null {
  const cols: number[] = []
  const used = new Array(n).fill(false)
  const place = (r: number): boolean => {
    if (r === n) return true
    for (const c of shuffle([...Array(n).keys()], rng)) {
      if (used[c]) continue
      if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue
      cols[r] = c
      used[c] = true
      if (place(r + 1)) return true
      used[c] = false
    }
    return false
  }
  return place(0) ? cols.slice() : null
}

/** Grows one region around each queen until the grid is covered. */
function growRegions(n: number, queens: number[], rng: Rng): number[] {
  const regions = new Array(n * n).fill(-1)
  queens.forEach((c, r) => (regions[r * n + c] = r))
  let left = n * n - n
  while (left > 0) {
    const region = Math.floor(rng() * n)
    const frontier: number[] = []
    for (let i = 0; i < n * n; i++) {
      if (regions[i] !== region) continue
      const r = Math.floor(i / n)
      const c = i % n
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr
        const cc = c + dc
        if (rr >= 0 && cc >= 0 && rr < n && cc < n && regions[rr * n + cc] === -1) frontier.push(rr * n + cc)
      }
    }
    if (!frontier.length) continue
    regions[frontier[Math.floor(rng() * frontier.length)]] = region
    left--
  }
  return regions
}

/** Finds a valid placement different from `avoid`, or null if `avoid` is the only one. */
export function findOtherSolution(n: number, regions: number[], avoid: number[] | null): number[] | null {
  const colUsed = new Array(n).fill(false)
  const regUsed = new Array(n).fill(false)
  const cols: number[] = []
  let result: number[] | null = null
  const place = (r: number): boolean => {
    if (r === n) {
      if (avoid && cols.every((c, i) => c === avoid[i])) return false
      result = cols.slice()
      return true
    }
    for (let c = 0; c < n; c++) {
      const reg = regions[r * n + c]
      if (colUsed[c] || regUsed[reg]) continue
      if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue
      cols[r] = c
      colUsed[c] = regUsed[reg] = true
      if (place(r + 1)) return true
      colUsed[c] = regUsed[reg] = false
    }
    return false
  }
  place(0)
  return result
}

/** Counts solutions (0, 1 or 2 meaning "2 or more"). */
export function countQueens(n: number, regions: number[]): number {
  const first = findOtherSolution(n, regions, null)
  if (!first) return 0
  return findOtherSolution(n, regions, first) ? 2 : 1
}

/** Is `region` still in one piece if we remove `cell` from it? */
function staysConnected(n: number, regions: number[], region: number, cell: number): boolean {
  const cells: number[] = []
  for (let i = 0; i < n * n; i++) if (regions[i] === region && i !== cell) cells.push(i)
  if (!cells.length) return false
  const seen = new Set([cells[0]])
  const stack = [cells[0]]
  while (stack.length) {
    const i = stack.pop()!
    const r = Math.floor(i / n)
    const c = i % n
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr
      const cc = c + dc
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue
      const j = rr * n + cc
      if (j !== cell && regions[j] === region && !seen.has(j)) {
        seen.add(j)
        stack.push(j)
      }
    }
  }
  return seen.size === cells.length
}

/**
 * Removes other solutions one by one: each time we find one, a cell it uses is handed to a
 * neighbouring region, which breaks that solution while keeping ours valid.
 */
function makeUnique(n: number, regions: number[], target: number[], rng: Rng): boolean {
  const isQueen = (i: number) => target[Math.floor(i / n)] === i % n
  for (let step = 0; step < 400; step++) {
    const other = findOtherSolution(n, regions, target)
    if (!other) return true
    const rows = shuffle([...Array(n).keys()].filter((r) => other[r] !== target[r]), rng)
    let fixed = false
    for (const r of rows) {
      const cell = r * n + other[r]
      if (isQueen(cell)) continue
      const own = regions[cell]
      if (!staysConnected(n, regions, own, cell)) continue
      const c = other[r]
      const options = shuffle(
        [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .map(([dr, dc]) => [r + dr, c + dc])
          .filter(([rr, cc]) => rr >= 0 && cc >= 0 && rr < n && cc < n)
          .map(([rr, cc]) => regions[rr * n + cc])
          .filter((reg) => reg !== own),
        rng,
      )
      if (!options.length) continue
      regions[cell] = options[0]
      fixed = true
      break
    }
    if (!fixed) return false
  }
  return false
}

const cache = new Map<number, QueensPuzzle>()

export function generateQueens(level: number): QueensPuzzle {
  const hit = cache.get(level)
  if (hit) return hit
  const { n } = tierFor(QUEENS_TIERS, level).params
  for (let attempt = 0; ; attempt++) {
    const rng = levelRng('queens', level, attempt)
    const queens = randomQueens(n, rng)
    if (!queens) continue
    const regions = growRegions(n, queens, rng)
    if (makeUnique(n, regions, queens, rng)) {
      // Shuffle which colour each region gets, so the palette varies between levels.
      const perm = shuffle([...Array(n).keys()], rng)
      const puzzle = { level, n, regions: regions.map((r) => perm[r]), solution: queens }
      cache.set(level, puzzle)
      return puzzle
    }
  }
}
