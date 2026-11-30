export type GameId = 'nonogram' | 'sudoku' | 'sort' | 'queens' | 'mines' | 'g2048'

export interface GameMeta {
  id: GameId
  name: string
  color: string
  tint: string
  /** Label of a level ("Niveau" or "Palier" for 2048). */
  unit: string
  available: boolean
}

export const GAMES: GameMeta[] = [
  { id: 'nonogram', name: 'Nonogramme', color: '#FF5C93', tint: '#FFE6EF', unit: 'Niveau', available: true },
  { id: 'sudoku', name: 'Sudoku', color: '#3B6FE0', tint: '#E4ECFD', unit: 'Niveau', available: false },
  { id: 'sort', name: 'Tri de couleurs', color: '#8B5CF6', tint: '#EFE8FE', unit: 'Niveau', available: false },
  { id: 'queens', name: 'Reines', color: '#E09600', tint: '#FFF3D1', unit: 'Niveau', available: false },
  { id: 'mines', name: 'Démineur', color: '#16A36B', tint: '#DDF6EC', unit: 'Niveau', available: false },
  { id: 'g2048', name: '2048', color: '#E8700F', tint: '#FFEBDA', unit: 'Palier', available: false },
]

export const gameById = (id: GameId) => GAMES.find((g) => g.id === id)!
