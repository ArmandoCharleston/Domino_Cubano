import { useId } from 'react'

/** Índices 3×3: 0 1 2 / 3 4 5 / 6 7 8 — posiciones estilo mesa clásica. */
function pipIndexToFraction(i: number) {
  const c = i % 3
  const r = Math.floor(i / 3)
  const xs = [0.22, 0.5, 0.78]
  const ys = [0.18, 0.5, 0.82]
  return { x: xs[c], y: ys[r] }
}

/**
 * Patrones 3×3. El 6: dos filas de 3 puntos a lo largo de la mitad (eje largo de la ficha).
 * 7–9: doble-9.
 */
const PIP_INDICES: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 1, 2, 6, 7, 8],
  7: [0, 1, 2, 6, 7, 8, 4],
  8: [0, 1, 2, 3, 5, 6, 7, 8],
  9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
}

function pipIndices(n: number): number[] {
  return PIP_INDICES[n] ?? PIP_INDICES[9]
}

function Pip({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0a0a0a" />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={r * 0.22} fill="#ffffff" opacity={0.28} />
    </g>
  )
}

/** Cara de ficha: blanco satinado, puntos negros con brillo, línea divisoria fina. */
export function DominoTileSVG({
  left,
  right,
  size = 96,
  orientation = 'normal',
}: {
  left: number
  right: number
  size?: number
  orientation?: 'normal' | 'flipped'
}) {
  const uid = useId().replace(/:/g, '')
  const faceGrad = `face-grad-${uid}`

  const viewW = 200
  const viewH = 110

  const leftVal = orientation === 'normal' ? left : right
  const rightVal = orientation === 'normal' ? right : left

  const leftDots = pipIndices(leftVal)
  const rightDots = pipIndices(rightVal)

  const dotR = 5.2

  const renderHalf = (indices: number[], offsetX: number) => (
    <>
      {indices.map((idx) => {
        const { x, y } = pipIndexToFraction(idx)
        const cx = offsetX + x * (viewW / 2)
        const cy = y * viewH
        return <Pip key={idx} cx={cx} cy={cy} r={dotR} />
      })}
    </>
  )

  return (
    <svg
      width={size}
      height={(size * viewH) / viewW}
      viewBox={`0 0 ${viewW} ${viewH}`}
      role="img"
      aria-label={`Domino ${leftVal}-${rightVal}`}
    >
      <defs>
        <linearGradient id={faceGrad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f3f6fa" />
          <stop offset="100%" stopColor="#e4eaf2" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width={viewW} height={viewH} rx="24" fill="rgba(0,0,0,0.22)" />
      <rect
        x="3"
        y="3"
        width={viewW - 6}
        height={viewH - 6}
        rx="22"
        fill="#f0f2f5"
        stroke="#c4a020"
        strokeWidth="2.2"
      />

      <rect
        x="6"
        y="6"
        width={viewW - 12}
        height={viewH - 12}
        rx="19"
        fill={`url(#${faceGrad})`}
        stroke="#d8dee8"
        strokeWidth="0.8"
      />

      <line
        x1={viewW / 2}
        y1={12}
        x2={viewW / 2}
        y2={viewH - 12}
        stroke="#4b5563"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      <g>{renderHalf(leftDots, 0)}</g>
      <g>{renderHalf(rightDots, viewW / 2)}</g>
    </svg>
  )
}
