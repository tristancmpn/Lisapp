/**
 * Searches for very hard 15×15 nonograms and prints the best ones as JSON.
 *
 *   node scripts/find-hard-nonograms.ts <seconds> <outfile>
 *
 * Keeps only grids that: have exactly one solution, CANNOT be finished with line logic
 * alone, but CAN be finished with contradiction reasoning (no guessing).
 */
import { writeFileSync } from 'node:fs'
import { countSolutions, probeSolve } from '../src/games/nonogram/advanced.ts'
import { lineSolve, runs } from '../src/games/nonogram/solver.ts'

const N = 15
const seconds = Number(process.argv[2] ?? 120)
const out = process.argv[3] ?? 'hard-nonograms.json'

let seed = Number(process.argv[4] ?? 12345)
const rnd = () => {
  seed = (seed + 0x6d2b79f5) >>> 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function candidate(): number[] {
  const density = 0.45 + rnd() * 0.17
  const g = Array.from({ length: N * N }, () => (rnd() < density ? 1 : 0))
  // Optional light smoothing gives some shapes without making it easy.
  if (rnd() < 0.5) {
    const copy = g.slice()
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        let s = 0
        let k = 0
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr
            const cc = c + dc
            if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue
            s += copy[rr * N + cc]
            k++
          }
        if (rnd() < 0.35) g[r * N + c] = s * 2 > k ? 1 : 0
      }
  }
  return g
}

const clues = (g: number[]) => {
  const rows: number[][] = []
  const cols: number[][] = []
  for (let r = 0; r < N; r++) rows.push(runs(g.slice(r * N, r * N + N)))
  for (let c = 0; c < N; c++) cols.push(runs(Array.from({ length: N }, (_, r) => g[r * N + c])))
  return { rows, cols }
}

const found: { rows: string[]; probes: number; stuckAt: number }[] = []
const end = Date.now() + seconds * 1000
let tried = 0
let notLine = 0
while (Date.now() < end) {
  tried++
  const g = candidate()
  const { rows, cols } = clues(g)
  if (lineSolve(rows, cols)) continue // too easy: line logic is enough
  notLine++
  const p = probeSolve(rows, cols)
  if (!p.solved) continue // would need guessing
  if (countSolutions(rows, cols, 2) !== 1) continue
  found.push({ rows: Array.from({ length: N }, (_, r) => g.slice(r * N, r * N + N).map((v) => (v ? '#' : '.')).join('')), probes: p.probes, stuckAt: p.stuckAt })
}

found.sort((a, b) => b.probes - a.probes || b.stuckAt - a.stuckAt)
writeFileSync(out, JSON.stringify(found.slice(0, 60), null, 1))
console.log(`tried ${tried}, not line-solvable ${notLine}, kept ${found.length}`)
console.log('top probes:', found.slice(0, 25).map((f) => `${f.probes}/${f.stuckAt}`).join(' '))
