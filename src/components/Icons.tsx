import type { GameId } from '../games/registry'

type P = { size?: number }

export const Back = ({ size = 24 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

export const Chevron = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
)

export const Play = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.1v13.8a1 1 0 0 0 1.5.9l11-6.9a1 1 0 0 0 0-1.8l-11-6.9A1 1 0 0 0 8 5.1z" />
  </svg>
)

export const Pause = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1.5" />
    <rect x="14" y="5" width="4" height="14" rx="1.5" />
  </svg>
)

export const Levels = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </svg>
)

export const Clock = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9 2h6" />
  </svg>
)

export const Restart = ({ size = 26 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
)

export const CheckCircle = ({ size = 26 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l2.7 2.7L16 9.8" />
  </svg>
)

export const Bulb = ({ size = 26 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
  </svg>
)

export const Cross = ({ size = 16, width = 3 }: P & { width?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const Square = ({ size = 16, color = 'currentColor' }: P & { color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3" fill={color} />
  </svg>
)

export const Check = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

export const Lock = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

export const Chart = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 20v-6M12 20V5M18 20v-9" />
  </svg>
)

export const Settings = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
)

/** A small square pixel picture, like a tiny solved nonogram. */
function Pixels({ rows, fill }: { rows: string[]; fill: string }) {
  const n = rows.length
  const step = 36.8 / n
  const size = step * 0.84
  return (
    <>
      {rows.flatMap((row, r) =>
        row.split('').map((ch, c) => (
          <rect key={`${r}-${c}`} x={1.6 + c * step} y={1.6 + r * step} width={size} height={size} rx={size * 0.22} fill={ch === '#' ? fill : '#ffffff'} />
        )),
      )}
    </>
  )
}

/** Same picture as the app icon (Tristan's request). */
const FINGER = ['...##....', '...##....', '...##....', '.#.##.##.', '.#######.', '.#######.', '########.', '.#######.', '..#####..']

const digit = { fontFamily: 'var(--font)', fontWeight: 800, textAnchor: 'middle', dominantBaseline: 'central' } as const

/** Game icons: each one is a tiny board of the game itself, in its own colours. */
export function GameIcon({ id }: { id: GameId | 'sudoku' }) {
  const common = { width: '78%', height: '78%', viewBox: '0 0 40 40', 'aria-hidden': true } as const
  switch (id) {
    case 'sudoku1':
    case 'sudoku2':
    case 'sudoku3':
    case 'sudoku4':
    case 'sudoku':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="36" height="36" rx="6" fill="#ffffff" stroke="#3B6FE0" strokeWidth="1.8" />
          <path d="M14 3v34M26 3v34M3 14h34M3 26h34" stroke="#3B6FE0" strokeOpacity="0.35" strokeWidth="1.2" />
          <text x="8" y="8.5" fontSize="10" fill="#1E2235" {...digit}>5</text>
          <text x="32" y="8.5" fontSize="10" fill="#1E2235" {...digit}>1</text>
          <text x="20" y="20.5" fontSize="10" fill="#3B6FE0" {...digit}>3</text>
          <text x="8" y="32.5" fontSize="10" fill="#3B6FE0" {...digit}>7</text>
          <text x="32" y="32.5" fontSize="10" fill="#1E2235" {...digit}>9</text>
        </svg>
      )
    case 'nonogram':
      return (
        <svg {...common}>
          <Pixels rows={FINGER} fill="#8E44AD" />
        </svg>
      )
    case 'nonohard':
      return (
        <svg {...common}>
          <Pixels rows={['.###.', '#####', '#.#.#', '#####', '.#.#.']} fill="#5B2C83" />
        </svg>
      )
    case 'sort': {
      const tube = (x: number) => `M${x} 5V31a4 4 0 0 0 8 0V5`
      const tubes: [number, string[]][] = [
        [5, ['#E5484D', '#3B6FE0', '#F5C518']],
        [16, ['#3B6FE0', '#3B6FE0']],
        [27, ['#F5C518', '#E5484D', '#E5484D']],
      ]
      return (
        <svg {...common}>
          <defs>
            {tubes.map(([x]) => (
              <clipPath key={x} id={`icon-tube-${x}`}>
                <path d={`${tube(x)}z`} />
              </clipPath>
            ))}
          </defs>
          {tubes.map(([x, layers]) => (
            <g key={x}>
              <path d={`${tube(x)}z`} fill="#ffffff" />
              <g clipPath={`url(#icon-tube-${x})`}>
                {layers.map((c, k) => (
                  <rect key={k} x={x} y={35 - 7.5 * (k + 1)} width="8" height="7.5" fill={c} />
                ))}
              </g>
              <path d={tube(x)} fill="none" stroke="#0E9AA7" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      )
    }
    case 'queens': {
      const regions = ['AABB', 'ACCB', 'DCCB', 'DDDB']
      const colors: Record<string, string> = { A: '#B9A3E3', B: '#96BEFF', C: '#FFC992', D: '#B3DFA0' }
      return (
        <svg {...common}>
          <rect x="2" y="2" width="36" height="36" rx="5" fill="#ffffff" />
          {regions.flatMap((row, r) =>
            row.split('').map((ch, c) => <rect key={`${r}-${c}`} x={2.5 + c * 8.75} y={2.5 + r * 8.75} width="8.25" height="8.25" rx="1" fill={colors[ch]} />),
          )}
          <path d="M13 26l-1.2-10 4.4 3.6L20 13l3.8 6.6 4.4-3.6L27 26z" fill="#1E2235" stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      )
    }
    case 'mines': {
      // closed / open cells of a 3×3 corner of a board
      const cells: [string, string?][] = [['c'], ['c'], ['f'], ['o', '1'], ['o', '2'], ['c'], ['o'], ['o', '1'], ['c']]
      const numberColor: Record<string, string> = { '1': '#1976D2', '2': '#388E3C' }
      return (
        <svg {...common}>
          {cells.map(([kind, n], i) => {
            const r = Math.floor(i / 3)
            const c = i % 3
            const x = 2 + c * 12.2
            const y = 2 + r * 12.2
            const alt = (r + c) % 2 === 1
            return (
              <g key={i}>
                <rect x={x} y={y} width="11.4" height="11.4" rx="2" fill={kind === 'o' ? (alt ? '#f3f5f9' : '#ffffff') : alt ? '#a9d8b3' : '#b7e0bf'} />
                {n && (
                  <text x={x + 5.7} y={y + 6.2} fontSize="9" fill={numberColor[n]} {...digit}>
                    {n}
                  </text>
                )}
                {kind === 'f' && (
                  <>
                    <path d={`M${x + 4} ${y + 2.4}V${y + 9.4}`} stroke="#1E2235" strokeWidth="1.3" strokeLinecap="round" />
                    <path d={`M${x + 4} ${y + 2.4}h5.2l-1.5 2.1 1.5 2.1H${x + 4}z`} fill="#E5484D" />
                  </>
                )}
              </g>
            )
          })}
        </svg>
      )
    }
    case 'g2048': {
      const tiles: [string, string, string][] = [
        ['2', '#FFF4E8', '#7A4B2A'],
        ['4', '#FFE6CC', '#7A4B2A'],
        ['8', '#FFC48A', '#ffffff'],
        ['16', '#FFA45C', '#ffffff'],
      ]
      return (
        <svg {...common}>
          {tiles.map(([v, bg, fg], k) => {
            const x = 2 + (k % 2) * 18.5
            const y = 2 + Math.floor(k / 2) * 18.5
            return (
              <g key={v}>
                <rect x={x} y={y} width="17.5" height="17.5" rx="3.5" fill={bg} />
                <text x={x + 8.75} y={y + 9.2} fontSize={v.length > 1 ? 9 : 10.5} fill={fg} {...digit}>
                  {v}
                </text>
              </g>
            )
          })}
        </svg>
      )
    }
  }
}
