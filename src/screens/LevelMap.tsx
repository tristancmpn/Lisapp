import { useEffect, useRef } from 'react'
import type { Route } from '../App'
import { Back, Check, GameIcon, Lock } from '../components/Icons'
import { MODULES } from '../games'
import { fullName, gameById, type GameId } from '../games/registry'
import { currentLevel, doneCount, isDone, progressOf, useSave } from '../lib/store'

export function LevelMap({ game, go, back }: { game: GameId; go: (r: Route) => void; back: () => void }) {
  const meta = gameById(game)
  const save = useSave()
  const p = progressOf(save, game)
  // Levels are infinite: show what's done, the current one, and a peek at what's next.
  const shown = meta.maxLevel ?? Math.max(30, Math.ceil((p.unlocked + 20) / 5) * 5)
  const cur = currentLevel(p, meta)
  const currentRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' })
  }, [])

  const cells = []
  for (let level = 1; level <= shown; level++) {
    const label = MODULES[game].section(level)
    if (label)
      cells.push(
        <div key={`s${level}`} className="size-divider">
          {label}
        </div>,
      )
    const done = isDone(p, meta, level)
    const current = level === cur
    const locked = !meta.allOpen && level > p.unlocked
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
          <h1>{fullName(meta)}</h1>
          <span className="sub">
            {doneCount(p, meta)}
            {meta.maxLevel ? ` / ${meta.maxLevel}` : ''} {doneCount(p, meta) > 1 ? 'terminés' : 'terminé'}
          </span>
        </div>
      </div>
      <div className="levels-grid">{cells}</div>
    </div>
  )
}
