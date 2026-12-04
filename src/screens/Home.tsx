import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import type { Route } from '../App'
import { Chart, Chevron, GameIcon, Play, Settings } from '../components/Icons'
import { findGame, fullName, GAMES, type GameMeta } from '../games/registry'
import { currentLevel, doneCount, inProgress, progressOf, useSave, type SaveData } from '../lib/store'
import { playerLevel } from '../lib/xp'

/** What a game row says under its name. */
function rowInfo(g: GameMeta, save: SaveData): string {
  const p = progressOf(save, g.id)
  if (!g.available) return 'En préparation'
  if (g.endless) return p.stats?.bestScore ? `Meilleur score : ${p.stats.bestScore}` : 'Partie libre'
  if (g.maxLevel) return `${doneCount(p, g)} / ${g.maxLevel} terminés`
  return `${g.unit} ${currentLevel(p, g)}`
}

export function Home({ go }: { go: (r: Route) => void }) {
  const save = useSave()
  const [group, setGroup] = useState<string | null>(null)
  const lvl = playerLevel(save.xp)
  const last = findGame(save.lastGame) ?? GAMES[0]
  const lastProgress = progressOf(save, last.id)
  const resumeLevel = currentLevel(lastProgress, last)
  const play = (g: GameMeta) => go({ name: 'play', game: g.id, level: currentLevel(progressOf(save, g.id), g) })

  // One row per game; the entries of a group (sudoku difficulties) share one row.
  const rows: GameMeta[][] = []
  for (const g of GAMES) {
    const prev = rows[rows.length - 1]
    if (g.group && prev?.[0].group === g.group) prev.push(g)
    else rows.push([g])
  }
  const groupEntries = GAMES.filter((g) => g.group && g.group === group)

  return (
    <div className="screen">
      <div className="topbar">
        <span className="brand">Lisapp</span>
        <div style={{ display: 'flex' }}>
          <button className="icon-btn" aria-label="Statistiques" style={{ color: 'var(--muted)' }} onClick={() => go({ name: 'stats' })}>
            <Chart />
          </button>
          <button className="icon-btn" aria-label="Réglages" style={{ color: 'var(--muted)' }} onClick={() => go({ name: 'settings' })}>
            <Settings />
          </button>
        </div>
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

      <button className="resume" onClick={() => play(last)}>
        <span className="game-icon" style={{ background: last.tint, color: last.color, width: 64, height: 64 }}>
          <GameIcon id={last.id} />
        </span>
        <span className="resume__text">
          <span className="eyebrow">{inProgress(lastProgress, resumeLevel) ? 'Reprendre' : 'Continuer'}</span>
          <strong>{fullName(last)}</strong>
          <span className="sub">{last.endless ? rowInfo(last, save) : `${last.unit} ${resumeLevel}`}</span>
        </span>
        <span className="play-btn" style={{ background: last.color }} aria-hidden="true">
          <Play />
        </span>
      </button>

      <h2 className="section-title">Jeux</h2>
      <div className="game-list">
        {rows.map((entries) => {
          const g = entries[0]
          const grouped = entries.length > 1
          const lastInGroup = grouped ? entries.find((e) => e.id === save.lastGame) : undefined
          return (
            <button key={g.id} className="game-row" disabled={!g.available} onClick={() => (grouped ? setGroup(g.group!) : play(g))}>
              <span className="game-icon" style={{ background: g.tint, color: g.color }}>
                <GameIcon id={g.id} />
              </span>
              <span className="game-row__text">
                <strong>{g.name}</strong>
                <span className="sub" style={{ fontSize: 13 }}>
                  {grouped ? (lastInGroup ? `${lastInGroup.variant} · ${rowInfo(lastInGroup, save)}` : `${entries.length} difficultés`) : rowInfo(g, save)}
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

      <AnimatePresence>
        {group && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGroup(null)}>
            <motion.div
              className="sheet sheet--list"
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2>{groupEntries[0]?.name}</h2>
              <p className="sub">Choisis la difficulté</p>
              <div className="choice-list">
                {groupEntries.map((g, k) => (
                  <button
                    key={g.id}
                    className="choice"
                    onClick={() => {
                      setGroup(null)
                      play(g)
                    }}
                  >
                    <span className="choice__dots" style={{ color: g.color }} aria-hidden="true">
                      {[0, 1, 2, 3].map((d) => (
                        <i key={d} style={{ opacity: d <= k ? 1 : 0.2 }} />
                      ))}
                    </span>
                    <span className="choice__text">
                      <strong>{g.variant}</strong>
                      <span className="sub">{rowInfo(g, save)}</span>
                    </span>
                    <span style={{ color: 'var(--faint)' }}>
                      <Chevron />
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
