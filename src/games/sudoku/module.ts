import type { GameModule } from '../index'
import { tierFor, tierSection } from '../tiers'
import { SUDOKU_TIERS } from './generator'
import { SudokuGame } from './SudokuGame'

const XP: Record<string, number> = { Facile: 15, Moyen: 25, Difficile: 40, Expert: 60 }

export const sudokuModule: GameModule = {
  Component: SudokuGame,
  xp: (level) => XP[tierFor(SUDOKU_TIERS, level).name],
  subtitle: (level) => tierFor(SUDOKU_TIERS, level).name,
  section: (level) => tierSection(SUDOKU_TIERS, level),
}
