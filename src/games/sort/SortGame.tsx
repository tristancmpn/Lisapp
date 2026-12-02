import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, Undo } from '../../components/Icons'
import type { GameProps } from '../types'
import { CAPACITY, canPour, generateSort, isSolved, isTubeDone, pour, SORT_COLORS, type Tubes } from './logic'
import './sort.css'

export interface SortSave {
  tubes: number[][]
}

const Restart = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
)

function Tube({ units, selected, done, onClick, index }: { units: number[]; selected: boolean; done: boolean; onClick: () => void; index: number }) {
  const controls = useAnimationControls()
  useEffect(() => {
    controls.start({ y: selected ? -22 : 0, transition: { type: 'spring', stiffness: 600, damping: 30 } })
  }, [selected, controls])

  return (
    <motion.button
      className={`sort-tube${done && units.length ? ' is-done' : ''}`}
      animate={controls}
      onClick={onClick}
      aria-label={`Tube ${index + 1}${units.length ? '' : ', vide'}`}
      data-tube={index}
    >
      <span className="sort-glass">
        {units.map((c, k) => (
          <motion.span
            key={`${k}-${c}`}
            layout
            className="sort-unit"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.18 }}
            style={{ background: SORT_COLORS[c], bottom: `${(k / CAPACITY) * 100}%` }}
          />
        ))}
      </span>
      <AnimatePresence>
        {done && units.length > 0 && (
          <motion.span className="sort-check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
            <Check size={12} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function SortGame({ level, initial, paused, onChange, onWin }: GameProps<SortSave>) {
  const start = useMemo(() => generateSort(level), [level])
  const [tubes, setTubes] = useState<Tubes>(() => (initial?.tubes?.length === start.length ? initial.tubes : start))
  const [history, setHistory] = useState<Tubes[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const won = useMemo(() => isSolved(tubes), [tubes])

  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 700)
    return () => clearTimeout(t)
  }, [won])

  const tap = (i: number) => {
    if (won || paused) return
    if (selected === null) {
      if (tubes[i].length && !isTubeDone(tubes[i])) setSelected(i)
      return
    }
    if (selected === i) return setSelected(null)
    if (canPour(tubes, selected, i)) {
      const next = pour(tubes, selected, i).tubes
      setHistory((h) => [...h.slice(-199), tubes])
      setTubes(next)
      onChange({ tubes: next })
      setSelected(null)
    } else if (tubes[i].length && !isTubeDone(tubes[i])) setSelected(i)
    else setSelected(null)
  }

  const undo = () => {
    if (!history.length || won) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setTubes(prev)
    onChange({ tubes: prev })
    setSelected(null)
  }

  const restart = () => {
    if (won) return
    setHistory((h) => [...h, tubes])
    setTubes(start)
    onChange({ tubes: start })
    setSelected(null)
  }

  // Two balanced rows when there are many tubes.
  const perRow = tubes.length > 7 ? Math.ceil(tubes.length / 2) : tubes.length
  const rows: number[][] = []
  for (let i = 0; i < tubes.length; i += perRow) rows.push(Array.from({ length: Math.min(perRow, tubes.length - i) }, (_, k) => i + k))

  return (
    <>
      <div className="sort-wrap" style={{ filter: paused ? 'blur(10px)' : undefined }}>
        {rows.map((row, r) => (
          <div key={r} className="sort-row">
            {row.map((i) => (
              <Tube key={i} index={i} units={tubes[i]} selected={selected === i} done={isTubeDone(tubes[i])} onClick={() => tap(i)} />
            ))}
          </div>
        ))}
      </div>
      <div className="toolbar" style={{ justifyContent: 'center', gap: 40 }}>
        <button className="tool" onClick={undo} disabled={!history.length || won}>
          <Undo />
          Annuler
        </button>
        <button className="tool" onClick={restart} disabled={won}>
          <Restart />
          Recommencer
        </button>
      </div>
    </>
  )
}
