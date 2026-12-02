import { useMemo } from 'react'
import type { GameModule } from '../index'
import { cluesOf, type NonogramPuzzle } from '../nonogram/generator'
import { NonogramBoard, type NonogramSave } from '../nonogram/NonogramGame'
import type { GameProps } from '../types'
import { HARD_NONOGRAMS } from './puzzles'

function puzzleFor(level: number): NonogramPuzzle {
  const { rows } = HARD_NONOGRAMS[level - 1]
  const size = rows.length
  const solution = new Uint8Array(rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0)))
  return { level, size, solution, ...cluesOf(solution, size) }
}

function NonoHardGame(props: GameProps<NonogramSave>) {
  const puzzle = useMemo(() => puzzleFor(props.level), [props.level])
  return <NonogramBoard {...props} puzzle={puzzle} />
}

/** 1 to 5 skulls… well, stars: based on how many contradiction steps the grid needs. */
const stars = (level: number) => Math.min(5, 1 + Math.floor(((level - 1) / HARD_NONOGRAMS.length) * 5))

export const nonohardModule: GameModule = {
  Component: NonoHardGame,
  xp: (level) => 100 + stars(level) * 30,
  subtitle: (level) => `15 × 15 · ${'★'.repeat(stars(level))}${'☆'.repeat(5 - stars(level))}`,
  section: () => null,
}
