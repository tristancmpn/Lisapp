import type { GameModule } from '../index'
import { colorsForLevel } from './logic'
import { SortGame } from './SortGame'

export const sortModule: GameModule = {
  Component: SortGame,
  quickRestart: true,
  xp: (level) => 8 + colorsForLevel(level) * 2,
  subtitle: (level) => `${colorsForLevel(level)} couleurs`,
  section: (level) => {
    const k = colorsForLevel(level)
    return level === 1 || colorsForLevel(level - 1) !== k ? `${k} couleurs` : null
  },
}
