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
  /** Unfinished levels, to resume where she left off (the few most recent ones). */
  saves?: Record<number, InProgress>
  /** Total time spent playing this game, in ms (counted since December 2026). */
  playedMs?: number
  /** Game-specific records (2048: best score, best tile). */
  stats?: Record<string, number>
  /** @deprecated single slot from the first version, still read for old saves. */
  saved?: { level: number; data: unknown; elapsed: number }
}

export interface InProgress {
  data: unknown
  elapsed: number
  at: number
}

const MAX_SAVES = 5

export interface Settings {
  /** Show wrong sudoku digits in red. */
  sudokuErrors: boolean
  /** Show the timer while playing. */
  showTimer: boolean
  /** Nonogram: cross the rest of a line once it matches its clue. */
  autoCross: boolean
}

export const DEFAULT_SETTINGS: Settings = { sudokuErrors: true, showTimer: true, autoCross: true }

export interface SaveData {
  v: 1
  xp: number
  games: Partial<Record<GameId, GameProgress>>
  lastGame?: GameId
  settings?: Partial<Settings>
  /** Days she played (local YYYY-MM-DD), for the stats. */
  days?: string[]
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

export function settingsOf(save: SaveData): Settings {
  return { ...DEFAULT_SETTINGS, ...save.settings }
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  commit({ ...state, settings: { ...state.settings, [key]: value } })
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Adds time spent in a game (called when leaving its screen) and marks today as played. */
export function addPlayTime(game: GameId, ms: number) {
  if (ms < 1000) return
  const day = today()
  const days = state.days?.includes(day) ? state.days : [...(state.days ?? []), day]
  updateGame(game, (p) => ({ ...p, playedMs: (p.playedMs ?? 0) + ms }), { days })
}

/** Consecutive days played up to today (or yesterday, if she hasn't played yet today). */
export function streak(save: SaveData): number {
  const set = new Set(save.days ?? [])
  const d = new Date()
  const key = () => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (!set.has(key())) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(key())) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

/** XP earned outside a level win (2048 milestones). */
export function addXp(game: GameId, xp: number) {
  commit({ ...state, xp: state.xp + xp, lastGame: game })
}

/** Keeps the highest value seen for a game record. */
export function raiseStat(game: GameId, key: string, value: number) {
  const p = progressOf(state, game)
  if ((p.stats?.[key] ?? 0) >= value) return
  updateGame(game, (q) => ({ ...q, stats: { ...q.stats, [key]: value } }))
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
        saves: without(p.saves, level),
        saved: p.saved?.level === level ? undefined : p.saved,
      }
    },
    { xp: state.xp + xp, lastGame: game },
  )
}

function without(saves: Record<number, InProgress> | undefined, level: number) {
  if (!saves || !(level in saves)) return saves
  const next = { ...saves }
  delete next[level]
  return next
}

export function saveInProgress(game: GameId, level: number, data: unknown, elapsed: number) {
  updateGame(
    game,
    (p) => {
      const saves = { ...p.saves, [level]: { data, elapsed, at: Date.now() } }
      // Keep only the most recent few.
      const keys = Object.keys(saves).map(Number)
      if (keys.length > MAX_SAVES) {
        keys.sort((a, b) => saves[a].at - saves[b].at)
        for (const k of keys.slice(0, keys.length - MAX_SAVES)) delete saves[k]
      }
      return { ...p, saves, saved: p.saved?.level === level ? undefined : p.saved }
    },
    { lastGame: game },
  )
}

export function clearInProgress(game: GameId, level: number) {
  updateGame(game, (p) => ({ ...p, saves: without(p.saves, level), saved: p.saved?.level === level ? undefined : p.saved }))
}

/** The unfinished state of a level, if any. */
export function inProgress(p: GameProgress, level: number): InProgress | undefined {
  if (p.saves?.[level]) return p.saves[level]
  if (p.saved?.level === level) return { data: p.saved.data, elapsed: p.saved.elapsed, at: 0 }
  return undefined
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

/** Lisa's current level: the furthest one in linear games, the first unfinished one otherwise. */
export function currentLevel(p: GameProgress, meta: GameMeta): number {
  if (!meta.allOpen) return p.unlocked
  const max = meta.maxLevel ?? Infinity
  for (let l = 1; l <= max; l++) if (p.best[l] === undefined) return l
  return 1
}

export function doneCount(p: GameProgress, meta: GameMeta): number {
  return meta.allOpen ? Object.keys(p.best).length : p.unlocked - 1
}
