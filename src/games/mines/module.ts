import type { GameModule } from '../index'
import { tierFor, tierSection } from '../tiers'
import { MINES_TIERS } from './logic'
import { MinesGame } from './MinesGame'

const XP: Record<string, number> = { Facile: 15, Moyen: 22, Difficile: 32, Expert: 42, Maître: 55 }

export const minesModule: GameModule = {
  Component: MinesGame,
  xp: (level) => XP[tierFor(MINES_TIERS, level).name],
  subtitle: (level) => {
    const t = tierFor(MINES_TIERS, level)
    return `${t.name} · ${t.params.mines} mines`
  },
  section: (level) => tierSection(MINES_TIERS, level),
}
