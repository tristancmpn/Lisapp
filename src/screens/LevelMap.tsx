import { useEffect, useRef } from 'react'
import type { Route } from '../App'
import { Back, Check, GameIcon, Lock } from '../components/Icons'
import { sizeForLevel } from '../games/nonogram/generator'
import { gameById, type GameId } from '../games/registry'
import { progressOf, useSave } from '../lib/store'

/** Optional section label above the first level of a new grid size. */
function sectionLabel(game: GameId, level: number): string | null {
  if (game !== 'nonogram') return null
  const { size, indexInBucket } = sizeForLevel(level)
  return indexInBucket === 0 ? `${size} × ${size}` : null
}

export function LevelMap({ game, go, back }: { game: GameId; go: (r: Route) => void; back: () => void }) {
  const meta = gameById(game)
  const save = useSave()
  const p = progressOf(save, game)
  // Levels are infinite: show what's done, the current one, and a peek at what's next.
  const shown = Math.max(30, Math.ceil((p.unlocked + 20) / 5) * 5)
  const currentRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' })
  }, [])

  const cells = []
  for (let level = 1; level <= shown; level++) {
    const label = sectionLabel(game, level)
    if (label)
      cells.push(
        <div key={`s${level}`} className="size-divider">
          {label}
        </div>,
      )
    const done = level < p.unlocked
    const current = level === p.unlocked
    const locked = level > p.unlocked
    cells.push(
      <button
        key={level}
        ref={current ? currentRef : undefined}
        className={`level-cell${locked ? ' level-cell--locked' : ''}${current ? ' level-cell--current' : ''}`}
        style={current ? { background: meta.color, boxShadow: `0 6px 16px ${meta.color}55` } : undefined}
        disabled={locked}
        aria-label={`${meta.unit} ${level}${done ? ', terminé' : locked ? ', verrouillé' : ''}`}
        onClick={() => go({ name: 'play', game, level })}
      >
        {locked ? <Lock /> : level}
        {done && (
          <span className="level-cell__check" style={{ color: meta.color }}>
            <Check size={12} />
          </span>
        )}
      </button>,
    )
  }

  return (
    <div className="screen">
      <div className="topbar topbar--sticky">
        <button className="icon-btn" aria-label="Retour" onClick={back}>
          <Back />
        </button>
      </div>
      <div className="levels-head">
        <span className="game-icon" style={{ background: meta.tint, color: meta.color, width: 56, height: 56 }}>
          <GameIcon id={game} />
        </span>
        <div>
          <h1>{meta.name}</h1>
          <span className="sub">
            {p.unlocked - 1} {p.unlocked - 1 > 1 ? 'niveaux terminés' : 'niveau terminé'}
          </span>
        </div>
      </div>
      <div className="levels-grid">{cells}</div>
    </div>
  )
}
