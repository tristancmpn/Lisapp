import { useSyncExternalStore } from 'react'
import type { GameId, GameMeta } from '../games/registry'

/**
 * Everything Lisa's progress depends on, saved on the phone (localStorage).
 * Kept plain and versioned so we can add accounts / friends later without losing data.
 */
export interface GameProgress {
  /** Highest unlocked level (levels are played in order). */
  unlocked: number
  /** Best time per finished level, in ms. */
  best: Record<number, number>
  /** An unfinished game, to resume where she left off. */
  saved?: { level: number; data: unknown; elapsed: number }
}

export interface SaveData {
  v: 1
  xp: number
  games: Partial<Record<GameId, GameProgress>>
  lastGame?: GameId
}

const KEY = 'lisapp:save'
const empty = (): SaveData => ({ v: 1, xp: 0, games: {} })

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw) as SaveData
    if (parsed && parsed.v === 1) return parsed
  } catch {
    /* corrupted or unavailable storage: start fresh */
  }
  return empty()
}

let state: SaveData = load()
const listeners = new Set<() => void>()

function commit(next: SaveData) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep playing in memory */
  }
  listeners.forEach((l) => l())
}

export function useSave(): SaveData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export function getSave(): SaveData {
  return state
}

export function progressOf(save: SaveData, game: GameId): GameProgress {
  return save.games[game] ?? { unlocked: 1, best: {} }
}

function updateGame(game: GameId, fn: (p: GameProgress) => GameProgress, extra?: Partial<SaveData>) {
  const current = progressOf(state, game)
  commit({ ...state, ...extra, games: { ...state.games, [game]: fn(current) } })
}

/** Records a win. Returns the XP earned. */
export function recordWin(game: GameId, level: number, timeMs: number, xp: number) {
  updateGame(
    game,
    (p) => {
      const prev = p.best[level]
      return {
        ...p,
        unlocked: Math.max(p.unlocked, level + 1),
        best: { ...p.best, [level]: prev === undefined ? timeMs : Math.min(prev, timeMs) },
        saved: p.saved?.level === level ? undefined : p.saved,
      }
    },
    { xp: state.xp + xp, lastGame: game },
  )
}

export function saveInProgress(game: GameId, level: number, data: unknown, elapsed: number) {
  updateGame(game, (p) => ({ ...p, saved: { level, data, elapsed } }), { lastGame: game })
}

export function clearInProgress(game: GameId) {
  updateGame(game, (p) => ({ ...p, saved: undefined }))
}

/** Backup: lets Lisa copy her progress out and back in (iOS can wipe site data). */
export function exportSave(): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))))
}

export function importSave(code: string): boolean {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim())))) as SaveData
    if (parsed?.v !== 1 || typeof parsed.xp !== 'number') return false
    commit(parsed)
    return true
  } catch {
    return false
  }
}

/** Whether a level counts as finished (open games track wins; linear games track the frontier). */
export function isDone(p: GameProgress, meta: GameMeta, level: number): boolean {
  return meta.allOpen ? p.best[level] !== undefined : level < p.unlocked
}

/** The level to offer next: the saved one, else the first one not finished yet. */
export function currentLevel(p: GameProgress, meta: GameMeta): number {
  if (p.saved) return p.saved.level
  if (!meta.allOpen) return p.unlocked
  const max = meta.maxLevel ?? Infinity
  for (let l = 1; l <= max; l++) if (p.best[l] === undefined) return l
  return 1
}

export function doneCount(p: GameProgress, meta: GameMeta): number {
  return meta.allOpen ? Object.keys(p.best).length : p.unlocked - 1
}
