import { describe, expect, it } from 'vitest'
import { autoCross } from './autocross'

describe('croix automatiques', () => {
  // 3×3, row clues [2], [], [1]; col clues [1], [1], [1]
  const rows = [[2], [], [1]]
  const cols = [[1], [1], [1]]

  it('crosses the rest of a line the move just completed', () => {
    const before = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0, 0])
    const after = new Uint8Array([1, 1, 0, 0, 0, 0, 0, 0, 0])
    const out = autoCross(before, after, rows, cols, 3)
    expect(out[2]).toBe(2) // rest of row 0
    expect(out[3]).toBe(0) // col 0 was already complete before this move
    expect(out[4]).toBe(2) // col 1 just completed
    expect(out[8]).toBe(0) // col 2 not done
  })

  it('leaves lines that were already complete alone', () => {
    const before = new Uint8Array([1, 1, 0, 0, 0, 0, 0, 0, 0])
    const after = new Uint8Array([1, 1, 0, 0, 0, 0, 0, 0, 1])
    const out = autoCross(before, after, rows, cols, 3)
    expect(out[3]).toBe(0) // row 1 and col 0: nothing new
    expect(out[6]).toBe(2) // row 2 just completed
    expect(out[5]).toBe(2) // col 2 just completed
  })
})
