import { Back, GameIcon } from '../components/Icons'
import { fullName, GAMES, type GameMeta } from '../games/registry'
import { doneCount, progressOf, streak, useSave, type SaveData } from '../lib/store'
import { playerLevel } from '../lib/xp'

const duration = (ms: number) => {
  const min = Math.floor(ms / 60000)
  if (min < 1) return '0 min'
  const h = Math.floor(min / 60)
  return h ? `${h} h ${String(min % 60).padStart(2, '0')}` : `${min} min`
}

function gameLine(g: GameMeta, save: SaveData): string {
  const p = progressOf(save, g.id)
  if (g.endless) return p.stats?.bestScore ? `Record ${p.stats.bestScore} · tuile ${p.stats.bestTile ?? 0}` : 'Pas encore joué'
  const n = doneCount(p, g)
  return `${n}${g.maxLevel ? ` / ${g.maxLevel}` : ''} ${n > 1 ? 'terminés' : 'terminé'}`
}

export function StatsScreen({ back }: { back: () => void }) {
  const save = useSave()
  const lvl = playerLevel(save.xp)
  const finished = GAMES.reduce((sum, g) => sum + (g.endless ? 0 : doneCount(progressOf(save, g.id), g)), 0)
  const played = GAMES.reduce((sum, g) => sum + (progressOf(save, g.id).playedMs ?? 0), 0)
  const days = save.days?.length ?? 0
  const series = streak(save)

  const cards = [
    { value: lvl.level, label: 'Niveau', sub: `${save.xp} XP en tout` },
    { value: finished, label: finished > 1 ? 'Niveaux finis' : 'Niveau fini', sub: 'tous jeux confondus' },
    { value: duration(played), label: 'Temps de jeu', sub: `${days} jour${days > 1 ? 's' : ''} de jeu` },
    { value: series, label: series > 1 ? 'Jours d’affilée' : 'Jour d’affilée', sub: series ? 'continue demain !' : 'joue aujourd’hui' },
  ]

  return (
    <div className="screen">
      <div className="topbar">
        <button className="icon-btn" aria-label="Retour" onClick={back}>
          <Back />
        </button>
        <div className="topbar__title">
          <strong>Statistiques</strong>
        </div>
        <span style={{ width: 44 }} />
      </div>

      <div className="stat-cards">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <strong>{c.value}</strong>
            <span className="stat-card__label">{c.label}</span>
            <span className="sub">{c.sub}</span>
          </div>
        ))}
      </div>

      <h2 className="section-title">Par jeu</h2>
      <div className="stat-list">
        {GAMES.map((g) => {
          const p = progressOf(save, g.id)
          return (
            <div key={g.id} className="stat-row">
              <span className="game-icon game-icon--sm" style={{ background: g.tint, color: g.color }}>
                <GameIcon id={g.id} />
              </span>
              <span className="stat-row__text">
                <strong>{fullName(g)}</strong>
                <span className="sub">{gameLine(g, save)}</span>
              </span>
              <span className="stat-row__time">{duration(p.playedMs ?? 0)}</span>
            </div>
          )
        })}
      </div>
      <p className="stats-note">Le temps de jeu est compté depuis le 5 décembre 2026.</p>
    </div>
  )
}
