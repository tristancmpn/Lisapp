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

export interface Board2048 {
  size: number
  /** Cells that tiles can't enter (the engine supports them; the classic game has none). */
  rocks: number[]
}

export type Dir = 'up' | 'down' | 'left' | 'right'

export const CLASSIC: Board2048 = { size: 4, rocks: [] }

/** Milestones ("paliers") celebrated during a game: 128, 256 … and on. */
export const FIRST_MILESTONE = 128

let nextId = 1
export const newId = () => nextId++
/** After restoring a saved game, make sure new tiles never reuse a saved id. */
export const reserveIds = (tiles: Tile[]) => {
  for (const t of tiles) nextId = Math.max(nextId, t.id + 1)
}

/**
 * Adds a 2 (90%) or a 4 on a free cell. Random per game (seed) but fixed by the spawn number,
 * so a resumed game continues exactly as it would have.
 */
export function spawn(spec: Board2048, tiles: Tile[], seed: number, spawnIndex: number): Tile | null {
  const taken = new Set([...spec.rocks, ...tiles.map((t) => t.r * spec.size + t.c)])
  const free: number[] = []
  for (let i = 0; i < spec.size * spec.size; i++) if (!taken.has(i)) free.push(i)
  if (!free.length) return null
  const rng = levelRng('g2048', seed, spawnIndex)
  const cell = free[Math.floor(rng() * free.length)]
  return { id: newId(), v: rng() < 0.9 ? 2 : 4, r: Math.floor(cell / spec.size), c: cell % spec.size, fresh: true }
}

export function initialTiles(spec: Board2048, seed: number): Tile[] {
  const a = spawn(spec, [], seed, 0)!
  const b = spawn(spec, [a], seed, 1)!
  return [a, b]
}

/**
 * Slides every tile in `dir`. Rocks split lines into independent segments.
 * Returns null if nothing moves.
 */
export function slide(spec: Board2048, tiles: Tile[], dir: Dir): { tiles: Tile[]; gained: number } | null {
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

export function canMove(spec: Board2048, tiles: Tile[]): boolean {
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => slide(spec, tiles, d) !== null)
}
