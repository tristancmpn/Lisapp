import { motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle, Restart } from '../../components/Icons'
import { checkMessage, useFlash } from '../useFlash'
import { settingsOf, useSave } from '../../lib/store'
import type { GameProps } from '../types'
import { generateSudoku, PEERS, type SudokuDifficulty } from './generator'
import './sudoku.css'

export interface SudokuSave {
  values: number[]
  notes: number[]
}

interface Snapshot {
  values: Uint8Array
  notes: Uint16Array
}

const Eraser = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 20H9L4 15a2 2 0 0 1 0-2.8L13.2 3a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L11 19" />
    <path d="M8 10l6 6" />
  </svg>
)

const Pencil = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
)

export function SudokuGame({
  difficulty,
  level,
  initial,
  paused,
  onChange,
  onWin,
  color,
  restart,
  notify,
}: GameProps<SudokuSave> & { difficulty: SudokuDifficulty }) {
  const puzzle = useMemo(() => generateSudoku(difficulty, level), [difficulty, level])
  const showErrors = settingsOf(useSave()).sudokuErrors
  const [state, setState] = useState<Snapshot>(() => ({
    values: initial?.values?.length === 81 ? Uint8Array.from(initial.values) : puzzle.givens.slice(),
    notes: initial?.notes?.length === 81 ? Uint16Array.from(initial.notes) : new Uint16Array(81),
  }))
  const [selected, setSelected] = useState<number>(() => puzzle.givens.findIndex((v) => v === 0))
  const [notesMode, setNotesMode] = useState(false)
  const { values, notes } = state

  const won = useMemo(() => values.every((v, i) => v === puzzle.solution[i]), [values, puzzle])
  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 900)
    return () => clearTimeout(t)
  }, [won])

  const commit = (next: Snapshot) => {
    setState(next)
    onChange({ values: Array.from(next.values), notes: Array.from(next.notes) })
  }

  const isGiven = (i: number) => puzzle.givens[i] !== 0
  const canEdit = selected >= 0 && !isGiven(selected) && !won && !paused

  const press = (d: number) => {
    if (!canEdit) return
    const v = values.slice()
    const n = notes.slice()
    if (notesMode) {
      if (v[selected]) return
      n[selected] ^= 1 << d
    } else {
      v[selected] = v[selected] === d ? 0 : d
      n[selected] = 0
      // A digit clears itself from the notes around it (only when right, if errors are shown).
      if (v[selected] && (!showErrors || v[selected] === puzzle.solution[selected])) for (const p of PEERS[selected]) n[p] &= ~(1 << d)
    }
    commit({ values: v, notes: n })
  }

  const erase = () => {
    if (!canEdit || (!values[selected] && !notes[selected])) return
    const v = values.slice()
    const n = notes.slice()
    v[selected] = 0
    n[selected] = 0
    commit({ values: v, notes: n })
  }

  // "Vérifier": only useful when mistakes aren't already shown in red.
  const [flashed, flash, flashId] = useFlash()
  const check = () => {
    const wrong: number[] = []
    values.forEach((v, i) => {
      if (v && v !== puzzle.solution[i]) wrong.push(i)
    })
    flash(wrong)
    notify?.(checkMessage(wrong.length))
  }

  // Physical keyboard (handy on a computer).
  const pressRef = useRef(press)
  const eraseRef = useRef(erase)
  useLayoutEffect(() => {
    pressRef.current = press
    eraseRef.current = erase
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[1-9]$/.test(e.key)) pressRef.current(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete') eraseRef.current()
      else if (e.key.startsWith('Arrow'))
        setSelected((s) => {
          const r = Math.floor(s / 9)
          const c = s % 9
          if (e.key === 'ArrowUp') return Math.max(0, r - 1) * 9 + c
          if (e.key === 'ArrowDown') return Math.min(8, r + 1) * 9 + c
          if (e.key === 'ArrowLeft') return r * 9 + Math.max(0, c - 1)
          return r * 9 + Math.min(8, c + 1)
        })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // How many of each digit are placed (a digit disappears from the pad at 9). Without error
  // display, every digit counts, so the pad doesn't give away mistakes.
  const placed = useMemo(() => {
    const count = new Array(10).fill(0)
    values.forEach((v, i) => {
      if (v && (!showErrors || v === puzzle.solution[i])) count[v]++
    })
    return count
  }, [values, puzzle, showErrors])

  const selValue = selected >= 0 ? values[selected] : 0
  const sr = Math.floor(selected / 9)
  const sc = selected % 9
  const sb = Math.floor(sr / 3) * 3 + Math.floor(sc / 3)

  const cells = []
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9)
    const c = i % 9
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3)
    const v = values[i]
    const wrong = showErrors && v !== 0 && v !== puzzle.solution[i]
    const cls = ['sdk-cell']
    if (c % 3 === 2 && c !== 8) cls.push('thick-r')
    if (r % 3 === 2 && r !== 8) cls.push('thick-b')
    if (!won) {
      if (i === selected) cls.push('is-selected')
      else if (v && v === selValue) cls.push('is-same')
      else if (r === sr || c === sc || b === sb) cls.push('is-peer')
    }
    if (isGiven(i)) cls.push('is-given')
    else if (wrong) cls.push('is-wrong')
    else if (v) cls.push('is-user')
    cells.push(
      <button
        key={i}
        className={cls.join(' ')}
        onClick={() => setSelected(i)}
        aria-label={`Ligne ${r + 1}, colonne ${c + 1}${v ? `, ${v}` : ', vide'}`}
        style={won ? { transitionDelay: `${(r + c) * 25}ms` } : undefined}
      >
        {flashed.has(i) && <span key={`flash${flashId}`} className="flash" />}
        {v ? (
          <span>{v}</span>
        ) : notes[i] ? (
          <span className="sdk-notes">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <span key={d} className={selValue === d && notes[i] & (1 << d) ? 'is-match' : undefined}>
                {notes[i] & (1 << d) ? d : ''}
              </span>
            ))}
          </span>
        ) : null}
      </button>,
    )
  }

  return (
    <>
      <div className="sdk-wrap">
        <div className={`sdk-grid${won ? ' is-won' : ''}`} style={{ filter: paused ? 'blur(10px)' : undefined, ['--win' as string]: color }}>
          {cells}
        </div>
        {!won && values.every((v) => v !== 0) && <p className="sdk-full">La grille est pleine mais il y a une erreur quelque part.</p>}
      </div>

      <div className="sdk-tools">
        <button className="tool" onClick={() => restart()} disabled={won}>
          <Restart />
          Recommencer
        </button>
        {!showErrors && (
          <button className="tool" onClick={check} disabled={won}>
            <CheckCircle />
            Vérifier
          </button>
        )}
        <button className="tool" onClick={erase} disabled={!canEdit}>
          <Eraser />
          Effacer
        </button>
        <button className="tool sdk-notes-btn" onClick={() => setNotesMode((m) => !m)} aria-pressed={notesMode}>
          <Pencil />
          Notes
          <span className="sdk-badge" style={notesMode ? { background: color } : undefined}>
            {notesMode ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      <div className="sdk-pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <motion.button
            key={d}
            whileTap={{ scale: 0.85 }}
            className="sdk-key"
            style={{ color, visibility: placed[d] >= 9 ? 'hidden' : 'visible' }}
            onClick={() => press(d)}
            aria-label={`Chiffre ${d}`}
          >
            {d}
          </motion.button>
        ))}
      </div>
    </>
  )
}
