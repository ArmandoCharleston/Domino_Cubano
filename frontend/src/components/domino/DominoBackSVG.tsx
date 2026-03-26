import { useId } from 'react'
import {
  CUBA_FLAG_H,
  CUBA_FLAG_W,
  CubaFlagGraphic,
} from '../svg/CubaFlagGraphic'

/** Reverso: bandera cubriendo el interior de la ficha (cover + clip redondeado). */
export function DominoBackSVG({ size = 96 }: { size?: number }) {
  const uid = useId().replace(/:/g, '')
  const gradId = `cuba-blue-${uid}`
  const clipId = `cuba-clip-${uid}`

  const viewW = 200
  const viewH = 110

  const inset = 6
  const innerX = inset
  const innerY = inset
  const innerW = viewW - inset * 2
  const innerH = viewH - inset * 2
  const innerRx = 15

  const scale = Math.max(innerW / CUBA_FLAG_W, innerH / CUBA_FLAG_H)
  const drawnW = CUBA_FLAG_W * scale
  const drawnH = CUBA_FLAG_H * scale
  const offX = innerX + (innerW - drawnW) / 2
  const offY = innerY + (innerH - drawnH) / 2

  return (
    <svg
      width={size}
      height={(size * viewH) / viewW}
      viewBox={`0 0 ${viewW} ${viewH}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#002a8f" />
          <stop offset="100%" stopColor="#001a5c" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect
            x={innerX}
            y={innerY}
            width={innerW}
            height={innerH}
            rx={innerRx}
            ry={innerRx}
          />
        </clipPath>
      </defs>

      <rect x="0" y="0" width={viewW} height={viewH} rx="24" fill="rgba(0,0,0,0.2)" />
      <rect
        x="3"
        y="3"
        width={viewW - 6}
        height={viewH - 6}
        rx="22"
        fill="#001a5c"
        stroke="#d4af37"
        strokeWidth="2.5"
      />

      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${offX},${offY}) scale(${scale})`}>
          <CubaFlagGraphic gradId={gradId} />
        </g>
      </g>
    </svg>
  )
}
