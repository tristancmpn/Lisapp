import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { progressOf, raiseStat, useSave } from '../../lib/store'
import type { GameProps } from '../types'
import { canMove, CLASSIC, FIRST_MILESTONE, initialTiles, reserveIds, slide, spawn, type Dir, type Tile } from './logic'
import './g2048.css'

export interface G2048Save {
  tiles: Tile[]
  /** Random seed of this game (which tiles appear where). */
  seed: number
  spawns: number
  score: number
  /** Highest milestone celebrated in this game. */
  top: number
}

interface State extends G2048Save {
  over: boolean
}

/** Our own warm palette: peach → orange → gold → purple. */
const TILE_STYLE: Record<number, { bg: string; fg: string }> = {
  2: { bg: '#FFF4E8', fg: '#7A4B2A' },
  4: { bg: '#FFE6CC', fg: '#7A4B2A' },
  8: { bg: '#FFC48A', fg: '#ffffff' },
  16: { bg: '#FFA45C', fg: '#ffffff' },
  32: { bg: '#FF8247', fg: '#ffffff' },
  64: { bg: '#F45D36', fg: '#ffffff' },
  128: { bg: '#F7CB4D', fg: '#ffffff' },
  256: { bg: '#F3BB2E', fg: '#ffffff' },
  512: { bg: '#EAA914', fg: '#ffffff' },
  1024: { bg: '#C77DDB', fg: '#ffffff' },
  2048: { bg: '#8E44AD', fg: '#ffffff' },
}
const styleFor = (v: number) => TILE_STYLE[v] ?? { bg: '#3E2352', fg: '#ffffff' }

const Rock = () => (
  <svg viewBox="0 0 24 24" width="60%" height="60%" aria-hidden="true">
    <path d="M4 17l3-8 4-3 5 1 4 6-2 5H6z" fill="#8A93AD" />
    <path d="M7 9l4 3 5-5M11 12l-2 6" stroke="#6B7390" strokeWidth="1.2" fill="none" />
  </svg>
)

const milestoneXp = (m: number) => 10 + 6 * (Math.log2(m) - 6)

export function G2048Game({ initial, paused, onChange, color, restart, reward }: GameProps<G2048Save>) {
  const spec = CLASSIC
  const n = spec.size
  const [state, setState] = useState<State>(() => {
    if (initial?.tiles && initial.seed !== undefined) {
      reserveIds(initial.tiles)
      return { ...initial, over: !canMove(spec, initial.tiles) }
    }
    const seed = Math.floor(Math.random() * 2 ** 31)
    return { tiles: initialTiles(spec, seed), seed, spawns: 2, score: 0, top: 0, over: false }
  })
  const stats = progressOf(useSave(), 'g2048').stats ?? {}
  // Record at the start of this game, to say "new record" at the end.
  const [recordBefore] = useState(() => stats.bestScore ?? 0)
  const bestScore = Math.max(stats.bestScore ?? 0, state.score)
  const biggest = state.tiles.reduce((m, t) => Math.max(m, t.v), 0)
  const nextMilestone = Math.max(FIRST_MILESTONE, state.top * 2)

  const move = (dir: Dir) => {
    if (paused || state.over) return
    const res = slide(spec, state.tiles, dir)
    if (!res) return
    const added = spawn(spec, res.tiles, state.seed, state.spawns)
    const tiles = added ? [...res.tiles, added] : res.tiles
    const big = tiles.reduce((m, t) => Math.max(m, t.v), 0)
    let top = state.top
    const everBefore = stats.bestTile ?? 0
    while (big >= Math.max(FIRST_MILESTONE, top * 2)) {
      top = Math.max(FIRST_MILESTONE, top * 2)
      const full = milestoneXp(top)
      // Full XP the first time she ever gets there, a little after that.
      reward?.(top > everBefore ? full : Math.ceil(full / 4), `Palier ${top} atteint !`)
    }
    const next: State = { tiles, seed: state.seed, spawns: state.spawns + 1, score: state.score + res.gained, top, over: !canMove(spec, tiles) }
    setState(next)
    onChange({ tiles: next.tiles, seed: next.seed, spawns: next.spawns, score: next.score, top: next.top })
    raiseStat('g2048', 'bestScore', next.score)
    raiseStat('g2048', 'bestTile', big)
  }

  // Keyboard arrows (computer).
  const moveRef = useRef(move)
  useLayoutEffect(() => {
    moveRef.current = move
  })
  useEffect(() => {
    const keys: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
    const onKey = (e: KeyboardEvent) => {
      if (keys[e.key]) {
        e.preventDefault()
        moveRef.current(keys[e.key])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Swipes.
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
  }

  // Board geometry in % so it scales with the screen.
  const gap = n === 4 ? 3 : 2.6
  const cell = (100 - gap * (n + 1)) / n
  const pos = (k: number) => `${gap + k * (cell + gap)}%`
  const fontFor = (v: number) => {
    const digits = String(v).length
    const base = n === 4 ? 9.5 : 7.6
    return `calc(min(100vw, 420px) * ${(base - Math.max(0, digits - 2) * 1.4) / 100})`
  }

  return (
    <>
      <div className="g2-wrap">
        <div className="g2-head">
          <div className="g2-goal">
            <span>Prochain palier</span>
            <strong style={{ background: styleFor(nextMilestone).bg, color: styleFor(nextMilestone).fg }}>{nextMilestone}</strong>
          </div>
          <div className="g2-scores">
            <div className="g2-score">
              <span>Score</span>
              <strong>{state.score}</strong>
            </div>
            <div className="g2-score">
              <span>Meilleur</span>
              <strong>{bestScore}</strong>
            </div>
          </div>
        </div>
        <div
          className="g2-board"
          style={{ filter: paused ? 'blur(10px)' : undefined }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          {Array.from({ length: n * n }, (_, i) => (
            <div
              key={`bg${i}`}
              className={`g2-slot${spec.rocks.includes(i) ? ' is-rock' : ''}`}
              style={{ left: pos(i % n), top: pos(Math.floor(i / n)), width: `${cell}%`, height: `${cell}%` }}
            >
              {spec.rocks.includes(i) && <Rock />}
            </div>
          ))}
          {state.tiles.map((t) => {
            const s = styleFor(t.v)
            return (
              <motion.div
                key={t.id}
                className="g2-tile"
                initial={t.fresh ? { scale: 0, left: pos(t.c), top: pos(t.r) } : t.merged ? { scale: 1.18, left: pos(t.c), top: pos(t.r) } : false}
                animate={{ scale: 1, left: pos(t.c), top: pos(t.r) }}
                transition={{ type: 'tween', duration: 0.11, ease: 'easeOut' }}
                style={{ width: `${cell}%`, height: `${cell}%`, background: s.bg, color: s.fg, fontSize: fontFor(t.v) }}
              >
                {t.v}
              </motion.div>
            )
          })}
        </div>
        <p className="g2-help">Fais glisser pour assembler les tuiles identiques.</p>
      </div>

      <AnimatePresence>
        {state.over && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="sheet" initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
              <h2>Plus de place !</h2>
              <p className="sub">{state.score > recordBefore ? 'Nouveau record !' : `Plus grosse tuile : ${biggest}`}</p>
              <div className="sheet__stats">
                <div className="sheet__stat">
                  <strong style={{ color }}>{state.score}</strong>
                  <span>Score</span>
                </div>
                <div className="sheet__stat">
                  <strong>{bestScore}</strong>
                  <span>Meilleur</span>
                </div>
              </div>
              <button className="primary-btn" style={{ background: color }} onClick={() => restart(true)}>
                Nouvelle partie
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
