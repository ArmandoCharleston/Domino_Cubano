/** Geometría nativa de la bandera (proporción ~2:1) para reutilizar en logo y fichas. */
export const CUBA_FLAG_W = 200
export const CUBA_FLAG_H = 110

/** Vértices del triángulo rojo (lado izquierdo): origen, inferior, punta. */
const TRI = { tipX: 95, midY: CUBA_FLAG_H / 2 }

/** Centroide del triángulo (0,0)-(0,H)-(tipX,midY): la estrella va aquí. */
const STAR_CX = (0 + 0 + TRI.tipX) / 3
const STAR_CY = (0 + CUBA_FLAG_H + TRI.midY) / 3

/** Estrella de cinco puntas centrada en (0,0). */
function StarFive({ className }: { className?: string }) {
  const R = 10
  const r = 4.2
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? R : r
    const angle = ((-90 + (i * 36)) * Math.PI) / 180
    const x = rad * Math.cos(angle)
    const y = rad * Math.sin(angle)
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
  }
  return <path className={className} fill="#ffffff" d={`${pts.join(' ')} Z`} />
}

/**
 * Franjas, triángulo y estrella en coordenadas 0…CUBA_FLAG_W × 0…CUBA_FLAG_H.
 * El gradiente usa `gradId` para evitar colisiones entre varios SVG en la página.
 */
export function CubaFlagGraphic({ gradId }: { gradId: string }) {
  const stripeH = CUBA_FLAG_H / 5

  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const y = i * stripeH
        const isBlue = i % 2 === 0
        return (
          <rect
            key={i}
            x={0}
            y={y}
            width={CUBA_FLAG_W}
            height={stripeH}
            fill={isBlue ? `url(#${gradId})` : '#ffffff'}
          />
        )
      })}
      <path
        d={`M 0 0 L 0 ${CUBA_FLAG_H} L ${TRI.tipX} ${TRI.midY} Z`}
        fill="#cf142b"
      />
      <g transform={`translate(${STAR_CX}, ${STAR_CY})`}>
        <StarFive />
      </g>
    </g>
  )
}
