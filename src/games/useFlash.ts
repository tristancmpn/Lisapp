import { useEffect, useState } from 'react'

/** Cells shown in red for a few seconds after "Vérifier". */
export function useFlash(ms = 3000) {
  const [cells, setCells] = useState<Set<number>>(new Set())
  const [id, setId] = useState(0)
  useEffect(() => {
    if (!cells.size) return
    const t = setTimeout(() => setCells(new Set()), ms)
    return () => clearTimeout(t)
  }, [cells, id, ms])
  const flash = (list: number[]) => {
    setCells(new Set(list))
    setId((x) => x + 1)
  }
  return [cells, flash, id] as const
}

/** Message shown after a check, so the same words are used in every game. */
export const checkMessage = (wrong: number) =>
  wrong === 0 ? 'Aucune erreur pour l’instant' : wrong === 1 ? '1 erreur, en rouge' : `${wrong} erreurs, en rouge`
