import type { GameModule } from '../index'
import { tierFor, tierSection } from '../tiers'
import { QUEENS_TIERS } from './logic'
import { QueensGame } from './QueensGame'

export const queensModule: GameModule = {
  Component: QueensGame,
  xp: (level) => 4 + tierFor(QUEENS_TIERS, level).params.n * 3,
  subtitle: (level) => tierFor(QUEENS_TIERS, level).name,
  section: (level) => tierSection(QUEENS_TIERS, level),
}
