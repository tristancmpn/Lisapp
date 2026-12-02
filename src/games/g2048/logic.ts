import { levelRng } from '../../lib/rng'

export interface Tile {
  id: number
  v: number
  r: number
  c: number
  /** True on the turn the tile was created by a merge (for the "pop" animation). */
  merged?: boolean
  fresh?: boolean
}

export interface Level2048 {
  level: number
  size: number
  target: number
  rocks: number[]
}

export type Dir = 'up' | 'down' | 'left' | 'right'

/**
 * Levels ("paliers"):
 *  1–7  : classic 4×4, reach 128, 256 … 8192.
 *  8+   : 5×5 board with fixed rocks (more and more of them), reach 2048.
 *         Rock positions and the tiles that appear are fixed per level.
 */
export function levelSpec(level: number): Level2048 {
  if (level <= 7) return { level, size: 4, target: 2 ** (6 + level), rocks: [] }
  const size = 5
  const count = Math.min(7, 1 + Math.floor((level - 8) / 12))
  const rng = levelRng('g2048-rocks', level)
  const rocks = new Set<number>()
  while (rocks.size < count) {
    const i = Math.floor(rng() * size * size)
    // Keep the four corners free: corners are where players build.
    const r = Math.floor(i / size)
    const c = i % size
    if ((r === 0 || r === size - 1) && (c === 0 || c === size - 1)) continue
    rocks.add(i)
  }
  return { level, size, target: 2048, rocks: [...rocks] }
}

let nextId = 1
export const newId = () => nextId++
/** After restoring a saved game, make sure new tiles never reuse a saved id. */
export const reserveIds = (tiles: Tile[]) => {
  for (const t of tiles) nextId = Math.max(nextId, t.id + 1)
}

/** Adds a 2 (90%) or a 4 on a free cell, chosen deterministically from the spawn number. */
export function spawn(spec: Level2048, tiles: Tile[], spawnIndex: number): Tile | null {
  const taken = new Set([...spec.rocks, ...tiles.map((t) => t.r * spec.size + t.c)])
  const free: number[] = []
  for (let i = 0; i < spec.size * spec.size; i++) if (!taken.has(i)) free.push(i)
  if (!free.length) return null
  const rng = levelRng('g2048', spec.level, spawnIndex)
  const cell = free[Math.floor(rng() * free.length)]
  return { id: newId(), v: rng() < 0.9 ? 2 : 4, r: Math.floor(cell / spec.size), c: cell % spec.size, fresh: true }
}

export function initialTiles(spec: Level2048): Tile[] {
  const a = spawn(spec, [], 0)!
  const b = spawn(spec, [a], 1)!
  return [a, b]
}

/**
 * Slides every tile in `dir`. Rocks split lines into independent segments.
 * Returns null if nothing moves.
 */
export function slide(spec: Level2048, tiles: Tile[], dir: Dir): { tiles: Tile[]; gained: number } | null {
  const n = spec.size
  const rock = new Set(spec.rocks)
  const at = new Map<number, Tile>()
  for (const t of tiles) at.set(t.r * n + t.c, { ...t, merged: false, fresh: false })
  const out: Tile[] = []
  let gained = 0
  let moved = false

  for (let line = 0; line < n; line++) {
    // Cells of this line, ordered from the edge the tiles move towards.
    const cells: [number, number][] = []
    for (let k = 0; k < n; k++) {
      if (dir === 'left') cells.push([line, k])
      if (dir === 'right') cells.push([line, n - 1 - k])
      if (dir === 'up') cells.push([k, line])
      if (dir === 'down') cells.push([n - 1 - k, line])
    }
    let segment: [number, number][] = []
    const flush = () => {
      const row = segment.map(([r, c]) => at.get(r * n + c)).filter((t): t is Tile => !!t)
      let slot = 0
      let last: Tile | null = null
      for (const t of row) {
        if (last && !last.merged && last.v === t.v) {
          last.v *= 2
          last.merged = true
          last.id = newId()
          gained += last.v
          moved = true
          continue
        }
        const [r, c] = segment[slot++]
        if (t.r !== r || t.c !== c) moved = true
        t.r = r
        t.c = c
        out.push(t)
        last = t
      }
      segment = []
    }
    for (const [r, c] of cells) {
      if (rock.has(r * n + c)) flush()
      else segment.push([r, c])
    }
    flush()
  }
  return moved ? { tiles: out, gained } : null
}

export function canMove(spec: Level2048, tiles: Tile[]): boolean {
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => slide(spec, tiles, d) !== null)
}
