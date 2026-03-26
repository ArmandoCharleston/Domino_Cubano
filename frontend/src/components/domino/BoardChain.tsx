import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DominoTileSVG } from './DominoTileSVG'
import { computeSnakeLayout } from './boardLayout'

type Placed = {
  tile: { id: string; left: number; right: number }
  orientation: 'normal' | 'flipped'
}

export function BoardChain({
  chain,
  tileSizePx,
  minHeightClassName = 'min-h-[min(44vh,520px)]',
}: {
  chain: Placed[]
  tileSizePx: number
  /** Altura mínima del área de layout (p. ej. mesa más grande en 4 jugadores). */
  minHeightClassName?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ w: 640, h: 480 })

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setDims({ w: Math.max(120, r.width), h: Math.max(120, r.height) })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const long = tileSizePx
  const short = (tileSizePx * 110) / 200
  const outer = Math.max(long, short) * 1.05

  const layouts = useMemo(
    () => computeSnakeLayout(chain, dims.w, dims.h, long, short, 4),
    [chain, dims.w, dims.h, long, short]
  )

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full ${minHeightClassName} overflow-visible`}
    >
      {chain.map((p, i) => {
        const L = layouts[i]
        if (!L) return null
        const rot = L.flowAngleDeg + (L.isDouble ? 90 : 0)
        return (
          <div
            key={`${p.tile.id}:${i}`}
            className="absolute pointer-events-none"
            style={{
              left: L.x,
              top: L.y,
              width: outer,
              height: outer,
              marginLeft: -outer / 2,
              marginTop: -outer / 2,
            }}
          >
            <div
              className="absolute left-1/2 top-1/2"
              style={{
                width: long,
                height: short,
                marginLeft: -long / 2,
                marginTop: -short / 2,
                transform: `rotate(${rot}deg)`,
                transformOrigin: 'center center',
              }}
            >
              <DominoTileSVG
                left={p.tile.left}
                right={p.tile.right}
                orientation={p.orientation}
                size={long}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
