import { levelRng } from '../../lib/rng'

/** A tube is a list of colour indices, bottom first. */
export type Tubes = number[][]
export const CAPACITY = 4

/** Distinct colours that also differ in lightness (easier to tell apart). */
export const SORT_COLORS = [
  '#E5484D', // rouge
  '#3B6FE0', // bleu
  '#F5C518', // jaune
  '#2BB673', // vert
  '#8E44AD', // violet
  '#F28C28', // orange
  '#FF8FB8', // rose
  '#1FC7D4', // turquoise
  '#7A4B2A', // marron
  '#1E2235', // nuit
  '#A3E048', // vert pomme
  '#B9B4E6', // lilas
]

export function colorsForLevel(level: number): number {
  return Math.min(SORT_COLORS.length, 3 + Math.floor(Math.log2(level) * 1.5))
}

const top = (t: number[]) => t[t.length - 1]

/** How many units of the top colour sit together at the top of the tube. */
export function topRun(t: number[]): number {
  if (!t.length) return 0
  let n = 1
  while (n < t.length && t[t.length - 1 - n] === top(t)) n++
  return n
}

export function canPour(tubes: Tubes, from: number, to: number): boolean {
  if (from === to) return false
  const a = tubes[from]
  const b = tubes[to]
  if (!a.length || b.length >= CAPACITY) return false
  return !b.length || top(b) === top(a)
}

/** Pours as much of the top colour as fits. Returns the new tubes and how many units moved. */
export function pour(tubes: Tubes, from: number, to: number): { tubes: Tubes; moved: number } {
  if (!canPour(tubes, from, to)) return { tubes, moved: 0 }
  const moved = Math.min(topRun(tubes[from]), CAPACITY - tubes[to].length)
  const next = tubes.map((t) => t.slice())
  for (let k = 0; k < moved; k++) next[to].push(next[from].pop()!)
  return { tubes: next, moved }
}

export const isTubeDone = (t: number[]) => t.length === 0 || (t.length === CAPACITY && t.every((c) => c === t[0]))
export const isSolved = (tubes: Tubes) => tubes.every(isTubeDone)

const key = (tubes: Tubes) =>
  tubes
    .map((t) => t.join(','))
    .sort()
    .join('|')

/** Depth-first search with memory of seen positions. Returns true if the puzzle can be solved. */
export function isSolvable(start: Tubes, maxNodes = 300_000): boolean {
  return solvability(start, maxNodes) === 'yes'
}

/** Same search, but tells "no" (a real dead end) apart from "unknown" (search too big). */
export function solvability(start: Tubes, maxNodes = 300_000): 'yes' | 'no' | 'unknown' {
  const seen = new Set<string>()
  const stack: Tubes[] = [start]
  let nodes = 0
  while (stack.length) {
    const t = stack.pop()!
    if (isSolved(t)) return 'yes'
    const k = key(t)
    if (seen.has(k)) continue
    seen.add(k)
    if (++nodes > maxNodes) return 'unknown'
    for (let from = 0; from < t.length; from++) {
      const src = t[from]
      if (!src.length || isTubeDone(src)) continue
      const uniform = topRun(src) === src.length
      let triedEmpty = false
      for (let to = 0; to < t.length; to++) {
        if (!canPour(t, from, to)) continue
        if (!t[to].length) {
          // Moving a single-colour tube into an empty one is pointless; one empty target is enough.
          if (uniform || triedEmpty) continue
          triedEmpty = true
        }
        stack.push(pour(t, from, to).tubes)
      }
    }
  }
  return 'no'
}

const cache = new Map<number, Tubes>()

export function generateSort(level: number): Tubes {
  const hit = cache.get(level)
  if (hit) return hit
  const k = colorsForLevel(level)
  for (let attempt = 0; ; attempt++) {
    const rng = levelRng('sort', level, attempt)
    const units: number[] = []
    for (let c = 0; c < k; c++) for (let n = 0; n < CAPACITY; n++) units.push(c)
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[units[i], units[j]] = [units[j], units[i]]
    }
    const tubes: Tubes = []
    for (let c = 0; c < k; c++) tubes.push(units.slice(c * CAPACITY, c * CAPACITY + CAPACITY))
    tubes.push([], [])
    // No tube should start already sorted, nor almost (3 of the same colour on top).
    if (tubes.some((t) => t.length && topRun(t) >= 3)) continue
    if (isSolvable(tubes) || attempt > 50) {
      cache.set(level, tubes)
      return tubes
    }
  }
}
