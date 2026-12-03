import type { GameModule } from '../index'
import type { GameProps } from '../types'
import { generateSudoku, type SudokuDifficulty } from './generator'
import { SudokuGame, type SudokuSave } from './SudokuGame'

const XP: Record<SudokuDifficulty, number> = { 1: 15, 2: 25, 3: 45, 4: 70 }

export function sudokuModule(difficulty: SudokuDifficulty): GameModule {
  const Component = (props: GameProps<SudokuSave>) => <SudokuGame {...props} difficulty={difficulty} />
  return {
    Component,
    xp: () => XP[difficulty],
    subtitle: (level) => `${generateSudoku(difficulty, level).givens.filter((v) => v).length} indices`,
    section: () => null,
  }
}
