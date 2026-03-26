import { useId } from 'react'
import {
  CUBA_FLAG_H,
  CUBA_FLAG_W,
  CubaFlagGraphic,
} from '../svg/CubaFlagGraphic'

/**
 * Logo: bandera en modo “cover” con ligero desplazamiento hacia la izquierda
 * (triángulo + estrella más visibles) y tamaño generoso.
 */
export function LogoCubano({ size = 56 }: { size?: number }) {
  const uid = useId().replace(/:/g, '')
  const gradId = `logo-cuba-blue-${uid}`
  const clipId = `logo-cuba-clip-${uid}`

  const view = 72
  const innerRx = 14

  const scale = Math.max(view / CUBA_FLAG_W, view / CUBA_FLAG_H)
  const drawnW = CUBA_FLAG_W * scale
  const drawnH = CUBA_FLAG_H * scale

  const centeredX = (view - drawnW) / 2
  const centeredY = (view - drawnH) / 2
  /** Mueve la bandera hacia la derecha para que el recorte cuadrado enseñe más asta (triángulo y estrella). */
  const hoistBias = Math.min(drawnW * 0.16, view * 0.28)
  const offX = centeredX + hoistBias
  const offY = centeredY

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${view} ${view}`}
      aria-label="Domino Cubano — bandera de Cuba"
      role="img"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#002a8f" />
          <stop offset="100%" stopColor="#001a5c" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={view} height={view} rx={innerRx} ry={innerRx} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${offX},${offY}) scale(${scale})`}>
          <CubaFlagGraphic gradId={gradId} />
        </g>
      </g>
    </svg>
  )
}
