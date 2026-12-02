import type { GameModule } from '../index'
import { generateNonogram, nonogramXp, sizeForLevel } from './generator'
import { NonogramGame } from './NonogramGame'

export const nonogramModule: GameModule = {
  Component: NonogramGame,
  xp: nonogramXp,
  subtitle: (level) => {
    const n = generateNonogram(level).size
    return `${n} × ${n}`
  },
  section: (level) => {
    const { size, indexInBucket } = sizeForLevel(level)
    return indexInBucket === 0 ? `${size} × ${size}` : null
  },
}
