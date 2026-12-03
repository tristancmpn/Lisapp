/** Contract between the shared game screen (top bar, timer, pause, win) and each game. */
export interface GameProps<Saved = unknown> {
  level: number
  /** Progress to restore, if Lisa left this level unfinished. */
  initial?: Saved
  paused: boolean
  /** Called on every move, so the game can be resumed later. */
  onChange: (saved: Saved) => void
  /** Called once when the level is solved. */
  onWin: () => void
  color: string
  /** Asks to start the level over (the screen confirms first when it's worth it). */
  restart: (force?: boolean) => void
  /** XP earned mid-game (2048 milestones), shown as a small toast. */
  reward?: (xp: number, text: string) => void
  /** Short message as a toast ("Aucune erreur"…). */
  notify?: (text: string) => void
}
