/** Helper for games whose difficulty goes up in tiers ("Facile" from level 1, "Moyen" from 11…). */
export interface Tier<T> {
  from: number
  name: string
  params: T
}

export function tierFor<T>(tiers: Tier<T>[], level: number): Tier<T> {
  let t = tiers[0]
  for (const x of tiers) if (level >= x.from) t = x
  return t
}

export function tierSection<T>(tiers: Tier<T>[], level: number): string | null {
  return tiers.find((t) => t.from === level)?.name ?? null
}
