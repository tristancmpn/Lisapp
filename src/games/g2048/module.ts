import type { GameModule } from '../index'
import { G2048Game } from './G2048Game'
import { levelSpec } from './logic'

export const g2048Module: GameModule = {
  Component: G2048Game,
  xp: (level) => {
    const s = levelSpec(level)
    return level <= 7 ? 10 + level * 6 : 40 + s.rocks.length * 5
  },
  subtitle: (level) => {
    const s = levelSpec(level)
    return s.rocks.length ? `${s.size} × ${s.size} · ${s.rocks.length} rocher${s.rocks.length > 1 ? 's' : ''}` : `${s.size} × ${s.size}`
  },
  section: (level) => {
    if (level === 1) return 'Paliers classiques'
    if (level === 8) return 'Avec rochers'
    return null
  },
}
