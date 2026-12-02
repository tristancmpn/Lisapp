import type { ComponentType } from 'react'
import { g2048Module } from './g2048/module'
import { minesModule } from './mines/module'
import { nonogramModule } from './nonogram/module'
import { nonohardModule } from './nonohard/module'
import { queensModule } from './queens/module'
import type { GameId } from './registry'
import { sortModule } from './sort/module'
import { sudokuModule } from './sudoku/module'
import type { GameProps } from './types'

export interface GameModule {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Component: ComponentType<GameProps<any>>
  /** XP earned the first time a level is finished. */
  xp: (level: number) => number
  /** Short info shown under the timer (grid size, difficulty…). */
  subtitle: (level: number) => string
  /** Label shown in the level list above the first level of a new tier. */
  section: (level: number) => string | null
}

export const MODULES: Record<GameId, GameModule> = {
  nonogram: nonogramModule,
  nonohard: nonohardModule,
  sudoku: sudokuModule,
  sort: sortModule,
  queens: queensModule,
  mines: minesModule,
  g2048: g2048Module,
}
