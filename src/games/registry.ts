export type GameId = 'nonogram' | 'nonohard' | 'sudoku1' | 'sudoku2' | 'sudoku3' | 'sudoku4' | 'sort' | 'queens' | 'mines' | 'g2048'

export interface GameMeta {
  id: GameId
  name: string
  color: string
  tint: string
  /** Label of a level ("Niveau" or "Palier" for 2048). */
  unit: string
  available: boolean
  /** A fixed set of levels (no infinite generation). */
  maxLevel?: number
  /** All levels playable from the start, in any order. */
  allOpen?: boolean
  /** Several entries of one game shown as a single row on the home screen (sudoku difficulties). */
  group?: string
  /** Name of this entry inside its group ("Facile"…). */
  variant?: string
  /** One endless game instead of levels (2048). */
  endless?: boolean
}

export const GAMES: GameMeta[] = [
  { id: 'nonogram', name: 'Nonogramme', color: '#8E44AD', tint: '#F3E8F8', unit: 'Niveau', available: true },
  { id: 'nonohard', name: 'Nonogramme difficile', color: '#5B2C83', tint: '#ECE3F3', unit: 'Défi', available: true, maxLevel: 20, allOpen: true },
  ...(['Facile', 'Moyen', 'Difficile', 'Expert'] as const).map(
    (variant, k): GameMeta => ({
      id: `sudoku${k + 1}` as GameId,
      name: 'Sudoku',
      variant,
      group: 'sudoku',
      color: '#3B6FE0',
      tint: '#E4ECFD',
      unit: 'Niveau',
      available: true,
    }),
  ),
  { id: 'sort', name: 'Tri de couleurs', color: '#0E9AA7', tint: '#DDF4F5', unit: 'Niveau', available: true },
  { id: 'queens', name: 'Reines', color: '#E09600', tint: '#FFF3D1', unit: 'Niveau', available: true },
  { id: 'mines', name: 'Démineur', color: '#16A36B', tint: '#DDF6EC', unit: 'Niveau', available: true },
  { id: 'g2048', name: '2048', color: '#E8700F', tint: '#FFEBDA', unit: 'Partie', available: true, endless: true },
]

export const gameById = (id: GameId) => GAMES.find((g) => g.id === id)!
/** Same, for ids read from an old save that may no longer exist. */
export const findGame = (id: string | undefined) => GAMES.find((g) => g.id === id)
export const fullName = (g: GameMeta) => (g.variant ? `${g.name} · ${g.variant}` : g.name)
