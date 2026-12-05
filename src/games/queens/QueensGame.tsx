import { motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle, Cross, Restart } from '../../components/Icons'
import { checkMessage, useFlash } from '../useFlash'
import type { GameProps } from '../types'
import { generateQueens, REGION_COLORS } from './logic'
import './queens.css'

const EMPTY = 0
const MARK = 1
const QUEEN = 2

export interface QueensSave {
  cells: number[]
}

const Crown = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 8.5l4.5 3.8L12 5l4.5 7.3L21 8.5l-1.8 10.2H4.8z" fill="currentColor" />
    <rect x="4.8" y="19.6" width="14.4" height="2" rx="1" fill="currentColor" />
  </svg>
)

export function QueensGame({ level, initial, paused, onChange, onWin, color, restart, notify }: GameProps<QueensSave>) {
  const puzzle = useMemo(() => generateQueens(level), [level])
  const { n, regions } = puzzle
  const [cells, setCells] = useState<number[]>(() => (initial?.cells?.length === n * n ? initial.cells : new Array(n * n).fill(EMPTY)))
  const cellsRef = useRef(cells)
  useLayoutEffect(() => {
    cellsRef.current = cells
  }, [cells])

  // Conflicts: two queens on the same row, column, region, or touching.
  const conflicts = useMemo(() => {
    const bad = new Set<number>()
    const queens = cells.flatMap((v, i) => (v === QUEEN ? [i] : []))
    for (let a = 0; a < queens.length; a++)
      for (let b = a + 1; b < queens.length; b++) {
        const i = queens[a]
        const j = queens[b]
        const ri = Math.floor(i / n)
        const ci = i % n
        const rj = Math.floor(j / n)
        const cj = j % n
        if (ri === rj || ci === cj || regions[i] === regions[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) {
          bad.add(i)
          bad.add(j)
        }
      }
    return bad
  }, [cells, n, regions])

  const won = useMemo(() => cells.filter((v) => v === QUEEN).length === n && conflicts.size === 0, [cells, n, conflicts])
  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 900)
    return () => clearTimeout(t)
  }, [won])

  // Tap: empty → ✕ → queen → empty. Dragging from an empty cell paints ✕ marks.
  const stroke = useRef<{ before: number[]; start: number; dragging: boolean } | null>(null)
  const cellAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-i]')
    return el ? Number(el.dataset.i) : null
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (won || paused) return
    const i = cellAt(e.clientX, e.clientY)
    if (i === null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    stroke.current = { before: cells, start: i, dragging: false }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const s = stroke.current
    if (!s) return
    const i = cellAt(e.clientX, e.clientY)
    if (i === null || (i === s.start && !s.dragging)) return
    if (!s.dragging) {
      if (s.before[s.start] !== EMPTY) return
      s.dragging = true
    }
    const next = cellsRef.current.slice()
    for (const k of [s.start, i]) if (next[k] === EMPTY) next[k] = MARK
    cellsRef.current = next
    setCells(next)
  }

  const onPointerUp = () => {
    const s = stroke.current
    stroke.current = null
    if (!s) return
    let next = cellsRef.current
    if (!s.dragging) {
      next = s.before.slice()
      next[s.start] = (next[s.start] + 1) % 3
      setCells(next)
    }
    onChange({ cells: next })
  }

  // Queens where the solution has none, and crosses where a queen belongs.
  const [flashed, flash, flashId] = useFlash()
  const check = () => {
    const wrong: number[] = []
    cells.forEach((v, i) => {
      const queenHere = puzzle.solution[Math.floor(i / n)] === i % n
      if ((v === QUEEN && !queenHere) || (v === MARK && queenHere)) wrong.push(i)
    })
    flash(wrong)
    notify?.(checkMessage(wrong.length))
  }

  const border = (i: number, j: number | null) => (j === null || regions[i] !== regions[j] ? '2px solid #1E2235' : '1px solid rgba(30,34,53,0.18)')

  const items = []
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n)
    const c = i % n
    const v = cells[i]
    items.push(
      <div
        key={i}
        data-i={i}
        className={`qn-cell${conflicts.has(i) ? ' is-bad' : ''}`}
        style={{
          background: REGION_COLORS[regions[i]],
          borderTop: r === 0 ? border(i, null) : undefined,
          borderLeft: c === 0 ? border(i, null) : undefined,
          borderRight: border(i, c < n - 1 ? i + 1 : null),
          borderBottom: border(i, r < n - 1 ? i + n : null),
        }}
      >
        {flashed.has(i) && <span key={`flash${flashId}`} className="flash" />}
        {v === MARK && (
          <span className="qn-mark">
            <Cross size={14} width={2.6} />
          </span>
        )}
        {v === QUEEN && (
          <motion.span
            className="qn-queen"
            initial={{ scale: 0.4 }}
            animate={won ? { scale: [1, 1.25, 1], color } : { scale: 1 }}
            transition={won ? { delay: r * 0.06, duration: 0.35 } : { type: 'spring', stiffness: 600, damping: 22 }}
          >
            <Crown size={26} />
          </motion.span>
        )}
      </div>,
    )
  }

  return (
    <>
      <div className="qn-wrap">
        <div
          className="qn-board"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${n}, minmax(0, 1fr))`, filter: paused ? 'blur(10px)' : undefined }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {items}
        </div>
        <p className="qn-help">Une reine par ligne, par colonne et par couleur. Elles ne doivent jamais se toucher.</p>
      </div>
      <div className="toolbar" style={{ justifyContent: 'center' }}>
        <button className="tool" onClick={() => restart()} disabled={won}>
          <Restart />
          Recommencer
        </button>
        <button className="tool" onClick={check} disabled={won}>
          <CheckCircle />
          Vérifier
        </button>
      </div>
    </>
  )
}
