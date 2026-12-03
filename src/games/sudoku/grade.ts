/**
 * Human-style sudoku solver, used to rate grids the way puzzle books do: by the hardest
 * technique a player needs, always using the easiest one that works.
 *
 *  1 hidden single         5 naked / hidden triple
 *  2 naked single          6 X-Wing, XY-Wing
 *  3 pointing / claiming   7 Swordfish, XYZ-Wing, naked / hidden quad
 *  4 naked / hidden pair
 *
 * Every technique is sound, so a grid this solver finishes has exactly one solution.
 */

const ROW = (i: number) => Math.floor(i / 9)
const COL = (i: number) => i % 9
const BOX = (i: number) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3)

const ROWS = Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c))
const COLS = Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c))
const BOXES = Array.from({ length: 9 }, (_, b) =>
  Array.from({ length: 9 }, (_, k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)),
)
const UNITS = [...ROWS, ...COLS, ...BOXES]

const SEES = new Uint8Array(81 * 81)
const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = []
  for (let j = 0; j < 81; j++)
    if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) {
      out.push(j)
      SEES[i * 81 + j] = 1
    }
  return out
})

const POP = new Uint8Array(1024)
for (let m = 1; m < 1024; m++) POP[m] = POP[m >> 1] + (m & 1)
const ALL = 0b1111111110

function combos(n: number, k: number): number[][] {
  const out: number[][] = []
  const cur: number[] = []
  const rec = (start: number) => {
    if (cur.length === k) return void out.push(cur.slice())
    for (let x = start; x < n; x++) {
      cur.push(x)
      rec(x + 1)
      cur.pop()
    }
  }
  rec(0)
  return out
}
const COMBOS: Record<string, number[][]> = {}
const combosOf = (n: number, k: number) => (COMBOS[`${n},${k}`] ??= combos(n, k))

class Board {
  g: Uint8Array
  cand = new Uint16Array(81)
  constructor(givens: Uint8Array) {
    this.g = givens.slice()
    for (let i = 0; i < 81; i++) {
      if (this.g[i]) continue
      let used = 0
      for (const p of PEERS[i]) used |= 1 << this.g[p]
      this.cand[i] = ALL & ~used
    }
  }
  place(i: number, d: number) {
    this.g[i] = d
    this.cand[i] = 0
    const bit = ~(1 << d)
    for (const p of PEERS[i]) this.cand[p] &= bit
  }
  /** Removes `mask` from cell i; returns true if something changed. */
  strip(i: number, mask: number) {
    if (this.cand[i] & mask) {
      this.cand[i] &= ~mask
      return true
    }
    return false
  }
}

function hiddenSingle(b: Board) {
  for (const unit of UNITS)
    for (let d = 1; d <= 9; d++) {
      let spot = -1
      let n = 0
      for (const i of unit)
        if (b.cand[i] & (1 << d)) {
          spot = i
          if (++n > 1) break
        }
      if (n === 1) {
        b.place(spot, d)
        return true
      }
    }
  return false
}

function nakedSingle(b: Board) {
  for (let i = 0; i < 81; i++)
    if (!b.g[i] && POP[b.cand[i]] === 1) {
      b.place(i, 31 - Math.clz32(b.cand[i]))
      return true
    }
  return false
}

/** Pointing (a box's candidates on one line) and claiming (a line's candidates in one box). */
function lockedCandidates(b: Board) {
  let changed = false
  for (let d = 1; d <= 9; d++) {
    const bit = 1 << d
    for (let x = 0; x < 9; x++) {
      const inBox = BOXES[x].filter((i) => b.cand[i] & bit)
      if (inBox.length > 1) {
        const r = ROW(inBox[0])
        const c = COL(inBox[0])
        if (inBox.every((i) => ROW(i) === r)) for (const i of ROWS[r]) if (BOX(i) !== x) changed = b.strip(i, bit) || changed
        if (inBox.every((i) => COL(i) === c)) for (const i of COLS[c]) if (BOX(i) !== x) changed = b.strip(i, bit) || changed
      }
      for (const line of [ROWS[x], COLS[x]]) {
        const cells = line.filter((i) => b.cand[i] & bit)
        if (cells.length > 1) {
          const box = BOX(cells[0])
          if (cells.every((i) => BOX(i) === box)) for (const i of BOXES[box]) if (!line.includes(i)) changed = b.strip(i, bit) || changed
        }
      }
      if (changed) return true
    }
  }
  return false
}

/** Naked subset: k cells of a unit sharing only k digits. Hidden: k digits confined to k cells. */
function subsets(b: Board, k: number) {
  for (const unit of UNITS) {
    const open = unit.filter((i) => !b.g[i])
    if (open.length <= k) continue
    const small = open.filter((i) => POP[b.cand[i]] <= k)
    for (const pick of combosOf(small.length, k)) {
      let union = 0
      for (const p of pick) union |= b.cand[small[p]]
      if (POP[union] !== k) continue
      const chosen = new Set(pick.map((p) => small[p]))
      let changed = false
      for (const i of open) if (!chosen.has(i)) changed = b.strip(i, union) || changed
      if (changed) return true
    }
    const digits: number[] = []
    const where: number[] = []
    for (let d = 1; d <= 9; d++) {
      let pos = 0
      open.forEach((i, idx) => {
        if (b.cand[i] & (1 << d)) pos |= 1 << idx
      })
      if (pos && POP[pos & 1023] + POP[pos >> 10] <= k) {
        digits.push(d)
        where.push(pos)
      }
    }
    for (const pick of combosOf(digits.length, k)) {
      let cells = 0
      let mask = 0
      for (const p of pick) {
        cells |= where[p]
        mask |= 1 << digits[p]
      }
      if (POP[cells & 1023] + POP[cells >> 10] !== k) continue
      let changed = false
      open.forEach((i, idx) => {
        if (cells & (1 << idx)) changed = b.strip(i, ALL & ~mask) || changed
      })
      if (changed) return true
    }
  }
  return false
}

/** X-Wing (k = 2) and Swordfish (k = 3), on rows and on columns. */
function fish(b: Board, k: number) {
  for (let d = 1; d <= 9; d++) {
    const bit = 1 << d
    for (const [base, cover] of [
      [ROWS, COLS],
      [COLS, ROWS],
    ]) {
      const lines: { x: number; pos: number }[] = []
      for (let x = 0; x < 9; x++) {
        let pos = 0
        base[x].forEach((i, idx) => {
          if (b.cand[i] & bit) pos |= 1 << idx
        })
        if (POP[pos] >= 2 && POP[pos] <= k) lines.push({ x, pos })
      }
      for (const pick of combosOf(lines.length, k)) {
        let union = 0
        for (const p of pick) union |= lines[p].pos
        if (POP[union] !== k) continue
        const used = new Set(pick.map((p) => lines[p].x))
        let changed = false
        for (let y = 0; y < 9; y++) if (union & (1 << y)) for (const i of cover[y]) if (!used.has(base === ROWS ? ROW(i) : COL(i))) changed = b.strip(i, bit) || changed
        if (changed) return true
      }
    }
  }
  return false
}

/** XY-Wing: pivot {a,b}, pincers {a,c} and {b,c}: c leaves every cell seeing both pincers. */
function xyWing(b: Board, withPivot: boolean) {
  for (let p = 0; p < 81; p++) {
    const pm = b.cand[p]
    if (POP[pm] !== (withPivot ? 3 : 2)) continue
    const wings = PEERS[p].filter((i) => POP[b.cand[i]] === 2 && POP[b.cand[i] & pm] === (withPivot ? 2 : 1))
    for (let x = 0; x < wings.length; x++)
      for (let y = x + 1; y < wings.length; y++) {
        const A = b.cand[wings[x]]
        const B = b.cand[wings[y]]
        if (A === B) continue
        const c = A & B
        if (POP[c] !== 1) continue
        if (withPivot ? (A | B) !== pm : (c & pm) !== 0 || ((A | B) & ~c) !== pm) continue
        let changed = false
        for (let i = 0; i < 81; i++) {
          if (i === p || i === wings[x] || i === wings[y]) continue
          if (SEES[i * 81 + wings[x]] && SEES[i * 81 + wings[y]] && (!withPivot || SEES[i * 81 + p])) changed = b.strip(i, c) || changed
        }
        if (changed) return true
      }
  }
  return false
}

const STEPS: [number, (b: Board) => boolean][] = [
  [1, hiddenSingle],
  [2, nakedSingle],
  [3, lockedCandidates],
  [4, (b) => subsets(b, 2)],
  [5, (b) => subsets(b, 3)],
  [6, (b) => fish(b, 2)],
  [6, (b) => xyWing(b, false)],
  [7, (b) => fish(b, 3)],
  [7, (b) => xyWing(b, true)],
  [7, (b) => subsets(b, 4)],
]

/**
 * The hardest technique needed (1–7), or Infinity if these techniques are not enough.
 * Stops early once a step above `cap` would be needed.
 */
export function gradeSudoku(givens: Uint8Array, cap = 7): number {
  return solveLogically(givens, cap).grade
}

/** The grid as the human-style solver leaves it (complete when grade is finite), plus its grade. */
export function solveLogically(givens: Uint8Array, cap = 7): { grade: number; grid: Uint8Array } {
  const b = new Board(givens)
  let grade = 0
  for (;;) {
    if (b.g.every((v) => v !== 0)) return { grade, grid: b.g }
    let moved = false
    for (const [rank, step] of STEPS) {
      if (rank > cap) break
      if (step(b)) {
        grade = Math.max(grade, rank)
        moved = true
        break
      }
    }
    if (!moved) return { grade: Infinity, grid: b.g }
  }
}
