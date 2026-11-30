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
}
