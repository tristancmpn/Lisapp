import { motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle, Cross, Restart, Square } from '../../components/Icons'
import { settingsOf, useSave } from '../../lib/store'
import { checkMessage, useFlash } from '../useFlash'
import { autoCross } from './autocross'
import type { GameProps } from '../types'
import { generateNonogram, type NonogramPuzzle } from './generator'
import { runs } from './solver'
import './nonogram.css'

const EMPTY = 0
const FILL = 1
const MARK = 2

export interface NonogramSave {
  cells: number[]
}

export function NonogramGame(props: GameProps<NonogramSave>) {
  const puzzle = useMemo(() => generateNonogram(props.level), [props.level])
  return <NonogramBoard {...props} puzzle={puzzle} />
}

/** The playable board, for any nonogram (generated levels or the hand-picked hard ones). */
export function NonogramBoard({ puzzle, initial, paused, onChange, onWin, color, restart, notify }: GameProps<NonogramSave> & { puzzle: NonogramPuzzle }) {
  const n = puzzle.size
  const [cells, setCells] = useState<Uint8Array>(() =>
    initial?.cells?.length === n * n ? Uint8Array.from(initial.cells) : new Uint8Array(n * n),
  )
  const autoCrossOn = settingsOf(useSave()).autoCross
  const [mode, setMode] = useState<typeof FILL | typeof MARK>(FILL)
  const [active, setActive] = useState<number | null>(null)
  const cellsRef = useRef(cells)
  useLayoutEffect(() => {
    cellsRef.current = cells
  }, [cells])

  // ---- Layout: fit the board to the screen width ----
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(360)
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const clueFont = n >= 15 ? 11 : n >= 12 ? 12 : 14
  const maxRowClues = Math.max(1, ...puzzle.rowClues.map((c) => c.length))
  const maxColClues = Math.max(1, ...puzzle.colClues.map((c) => c.length))
  const rowClueW = Math.min(120, Math.max(30, maxRowClues * (clueFont * 1.15) + 10))
  const cell = Math.max(16, Math.min(56, Math.floor((width - rowClueW - 2) / n)))
  const colClueH = Math.max(28, maxColClues * (clueFont + 3) + 8)

  // ---- Which lines already match their clue (shown greyed out) ----
  const satisfied = useMemo(() => {
    const rows = puzzle.rowClues.map((clue, r) => {
      const line = Array.from({ length: n }, (_, c) => (cells[r * n + c] === FILL ? 1 : 0))
      return runs(line).join() === clue.join()
    })
    const cols = puzzle.colClues.map((clue, c) => {
      const line = Array.from({ length: n }, (_, r) => (cells[r * n + c] === FILL ? 1 : 0))
      return runs(line).join() === clue.join()
    })
    return { rows, cols }
  }, [cells, n, puzzle])

  // ---- Win detection ----
  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  const won = useMemo(() => {
    for (let i = 0; i < n * n; i++) if ((cells[i] === FILL ? 1 : 0) !== puzzle.solution[i]) return false
    return true
  }, [cells, n, puzzle])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 1100)
    return () => clearTimeout(t)
  }, [won])

  // ---- Painting with a finger: tap, or drag along a row / column ----
  const stroke = useRef<{
    start: number
    from: number
    to: number
    axis: 'row' | 'col' | null
    before: Uint8Array
    last: number
  } | null>(null)

  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null
    const i = el?.closest<HTMLElement>('[data-i]')?.dataset.i
    return i === undefined ? null : Number(i)
  }

  const paintTo = (target: number) => {
    const s = stroke.current
    if (!s) return
    const sr = Math.floor(s.start / n)
    const sc = s.start % n
    let tr = Math.floor(target / n)
    let tc = target % n
    if (!s.axis && target !== s.start) s.axis = tr === sr ? 'row' : tc === sc ? 'col' : Math.abs(tc - sc) >= Math.abs(tr - sr) ? 'row' : 'col'
    if (s.axis === 'row') tr = sr
    if (s.axis === 'col') tc = sc
    const end = tr * n + tc
    if (end === s.last) return
    s.last = end
    const next = s.before.slice()
    const [a, b] = s.axis === 'col' ? [Math.min(sr, tr), Math.max(sr, tr)] : [Math.min(sc, tc), Math.max(sc, tc)]
    for (let k = a; k <= b; k++) {
      const i = s.axis === 'col' ? k * n + sc : sr * n + k
      if (s.before[i] === s.from) next[i] = s.to
    }
    cellsRef.current = next
    setCells(next)
    setActive(end)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (won || paused) return
    const i = cellAt(e.clientX, e.clientY)
    if (i === null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const from = cells[i]
    const to = from === mode ? EMPTY : mode
    stroke.current = { start: i, from, to, axis: null, before: cells.slice(), last: -1 }
    paintTo(i)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!stroke.current) return
    const i = cellAt(e.clientX, e.clientY)
    if (i !== null) paintTo(i)
  }

  const onPointerUp = () => {
    const s = stroke.current
    stroke.current = null
    if (!s) return
    let current = cellsRef.current
    if (current.some((v, i) => v !== s.before[i])) {
      if (autoCrossOn) {
        current = autoCross(s.before, current, puzzle.rowClues, puzzle.colClues, n)
        cellsRef.current = current
        setCells(current)
      }
      onChange({ cells: Array.from(current) })
    }
  }

  // Filled cells that should be empty, and crosses on cells that should be filled.
  const [flashed, flash, flashId] = useFlash()
  const check = () => {
    const wrong: number[] = []
    cells.forEach((v, i) => {
      if ((v === FILL && !puzzle.solution[i]) || (v === MARK && puzzle.solution[i])) wrong.push(i)
    })
    flash(wrong)
    notify?.(checkMessage(wrong.length))
  }

  const activeR = active === null || won ? -1 : Math.floor(active / n)
  const activeC = active === null || won ? -1 : active % n
  const fillColor = won ? color : '#3E2352'

  const items = []
  items.push(<div key="corner" />)
  for (let c = 0; c < n; c++) {
    const clue = puzzle.colClues[c]
    items.push(
      <div
        key={`c${c}`}
        className={`nono-clue nono-clue--col${c === activeC ? ' is-active' : ''}${satisfied.cols[c] ? ' is-done' : ''}`}
        style={{ fontSize: clueFont }}
      >
        {(clue.length ? clue : [0]).map((v, k) => (
          <span key={k}>{v}</span>
        ))}
      </div>,
    )
  }
  for (let r = 0; r < n; r++) {
    const clue = puzzle.rowClues[r]
    items.push(
      <div
        key={`r${r}`}
        className={`nono-clue nono-clue--row${r === activeR ? ' is-active' : ''}${satisfied.rows[r] ? ' is-done' : ''}`}
        style={{ fontSize: clueFont }}
      >
        {(clue.length ? clue : [0]).map((v, k) => (
          <span key={k}>{v}</span>
        ))}
      </div>,
    )
    for (let c = 0; c < n; c++) {
      const i = r * n + c
      const v = cells[i]
      const cls = ['nono-cell']
      if (c % 5 === 4 && c !== n - 1) cls.push('thick-r')
      if (r % 5 === 4 && r !== n - 1) cls.push('thick-b')
      if (c === n - 1) cls.push('last-c')
      if (r === n - 1) cls.push('last-r')
      if (r === 0) cls.push('first-r')
      if (c === 0) cls.push('first-c')
      if (!won && (r === activeR || c === activeC)) cls.push('is-hl')
      items.push(
        <div key={i} data-i={i} className={cls.join(' ')}>
          {v === FILL && (
            <motion.span
              className="nono-fill"
              style={{ background: fillColor }}
              initial={won ? false : { scale: 0.6, opacity: 0 }}
              animate={won ? { scale: [1, 1.12, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
              transition={won ? { delay: (r + c) * 0.025, duration: 0.35 } : { duration: 0.12 }}
            />
          )}
          {flashed.has(i) && <span key={`flash${flashId}`} className="flash" />}
          {v === MARK && !won && (
            <span className="nono-mark">
              <Cross size={Math.max(8, cell * 0.38)} />
            </span>
          )}
        </div>,
      )
    }
  }

  return (
    <>
      <div ref={wrapRef} className="nono-wrap">
        <div
          className="nono-board"
          style={{
            gridTemplateColumns: `${rowClueW}px repeat(${n}, ${cell}px)`,
            gridTemplateRows: `${colClueH}px repeat(${n}, ${cell}px)`,
            filter: paused ? 'blur(10px)' : undefined,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {items}
        </div>
        {won && puzzle.name && (
          <motion.p className="nono-name" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            {puzzle.name} !
          </motion.p>
        )}
      </div>

      <div className="toolbar">
        <button className="tool" onClick={() => restart()} disabled={won}>
          <Restart />
          Recommencer
        </button>
        <button className="tool" onClick={check} disabled={won}>
          <CheckCircle />
          Vérifier
        </button>
        <div className="segmented" role="group" aria-label="Outil">
          <motion.span
            className="segmented__thumb"
            animate={{ left: mode === FILL ? 4 : 'calc(50% + 2px)' }}
            transition={{ type: 'spring', stiffness: 500, damping: 38 }}
          />
          <button aria-pressed={mode === FILL} onClick={() => setMode(FILL)}>
            <Square color="#3E2352" />
            Remplir
          </button>
          <button aria-pressed={mode === MARK} onClick={() => setMode(MARK)}>
            <Cross />
            Croix
          </button>
        </div>
      </div>
    </>
  )
}
