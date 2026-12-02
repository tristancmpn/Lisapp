import type { Route } from '../App'
import { Chevron, GameIcon, Play, Settings } from '../components/Icons'
import { GAMES, gameById } from '../games/registry'
import { currentLevel, doneCount, inProgress, progressOf, useSave } from '../lib/store'
import { playerLevel } from '../lib/xp'

export function Home({ go }: { go: (r: Route) => void }) {
  const save = useSave()
  const lvl = playerLevel(save.xp)
  const last = save.lastGame ? gameById(save.lastGame) : GAMES[0]
  const lastProgress = progressOf(save, last.id)
  const resumeLevel = currentLevel(lastProgress, last)

  return (
    <div className="screen">
      <div className="topbar">
        <span className="brand">Lisapp</span>
        <button className="icon-btn" aria-label="Réglages" style={{ color: 'var(--muted)' }}>
          <Settings />
        </button>
      </div>

      <div className="hello">
        <h1>Bonjour Lisa</h1>
        <div className="xp">
          <span className="xp__level">Niv. {lvl.level}</span>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={lvl.need} aria-valuenow={lvl.into}>
            <div style={{ width: `${(lvl.into / lvl.need) * 100}%` }} />
          </div>
          <span className="xp__value">
            {lvl.into} / {lvl.need} XP
          </span>
        </div>
      </div>

      <button className="resume" onClick={() => go({ name: 'play', game: last.id, level: resumeLevel })}>
        <span className="game-icon" style={{ background: last.tint, color: last.color, width: 64, height: 64 }}>
          <GameIcon id={last.id} />
        </span>
        <span className="resume__text">
          <span className="eyebrow">{inProgress(lastProgress, resumeLevel) ? 'Reprendre' : 'Continuer'}</span>
          <strong>{last.name}</strong>
          <span className="sub">
            {last.unit} {resumeLevel}
          </span>
        </span>
        <span className="play-btn" style={{ background: last.color }} aria-hidden="true">
          <Play />
        </span>
      </button>

      <h2 className="section-title">Jeux</h2>
      <div className="game-list">
        {GAMES.map((g) => {
          const p = progressOf(save, g.id)
          return (
            <button key={g.id} className="game-row" disabled={!g.available} onClick={() => go({ name: 'play', game: g.id, level: currentLevel(p, g) })}>
              <span className="game-icon" style={{ background: g.tint, color: g.color }}>
                <GameIcon id={g.id} />
              </span>
              <span className="game-row__text">
                <strong>{g.name}</strong>
                <span className="sub" style={{ fontSize: 13 }}>
                  {!g.available ? 'En préparation' : g.maxLevel ? `${doneCount(p, g)} / ${g.maxLevel} terminés` : `${g.unit} ${currentLevel(p, g)}`}
                </span>
              </span>
              {g.available ? (
                <span style={{ color: 'var(--faint)' }}>
                  <Chevron />
                </span>
              ) : (
                <span className="soon">Bientôt</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
