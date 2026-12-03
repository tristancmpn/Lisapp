import type { GameModule } from '../index'
import { G2048Game } from './G2048Game'

/** 2048 is one endless game: XP comes from milestones reached during play, not from levels. */
export const g2048Module: GameModule = {
  Component: G2048Game,
  xp: () => 0,
  subtitle: () => '',
  section: () => null,
}
