export type GameId = 'nonogram' | 'nonohard' | 'sudoku' | 'sort' | 'queens' | 'mines' | 'g2048'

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
}

export const GAMES: GameMeta[] = [
  { id: 'nonogram', name: 'Nonogramme', color: '#8E44AD', tint: '#F3E8F8', unit: 'Niveau', available: true },
  { id: 'nonohard', name: 'Nonogramme difficile', color: '#5B2C83', tint: '#ECE3F3', unit: 'Défi', available: true, maxLevel: 20, allOpen: true },
  { id: 'sudoku', name: 'Sudoku', color: '#3B6FE0', tint: '#E4ECFD', unit: 'Niveau', available: true },
  { id: 'sort', name: 'Tri de couleurs', color: '#0E9AA7', tint: '#DDF4F5', unit: 'Niveau', available: true },
  { id: 'queens', name: 'Reines', color: '#E09600', tint: '#FFF3D1', unit: 'Niveau', available: true },
  { id: 'mines', name: 'Démineur', color: '#16A36B', tint: '#DDF6EC', unit: 'Niveau', available: true },
  { id: 'g2048', name: '2048', color: '#E8700F', tint: '#FFEBDA', unit: 'Palier', available: true },
]

export const gameById = (id: GameId) => GAMES.find((g) => g.id === id)!
