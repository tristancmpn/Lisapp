/** XP needed to go from `level` to `level + 1`. Grows gently so levels keep coming. */
export function xpForNext(level: number): number {
  return 80 + 40 * level
}

export interface PlayerLevel {
  level: number
  into: number
  need: number
}

export function playerLevel(totalXp: number): PlayerLevel {
  let level = 1
  let rest = totalXp
  while (rest >= xpForNext(level)) {
    rest -= xpForNext(level)
    level++
  }
  return { level, into: rest, need: xpForNext(level) }
}
