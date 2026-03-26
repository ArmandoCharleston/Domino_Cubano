type ChainItem = { tile: { left: number; right: number } }

/** Retorna si la ficha es un doble (mismo número en ambas mitades). */
export function isDominoDouble(tile: { left: number; right: number }) {
  return tile.left === tile.right
}

export type BoardTileLayout = {
  /** px desde la izquierda del contenedor (centro de la ficha) */
  x: number
  /** px desde arriba (centro de la ficha) */
  y: number
  /** grados: alineación con el recorrido de la serpiente; el doble suma +90 en el componente */
  flowAngleDeg: number
  isDouble: boolean
}

/**
 * Coloca la cadena en una serpiente dentro del rectángulo [0,w]×[0,h].
 * Las celdas avanzan en filas alternas (↔) como en la imagen de referencia.
 */
export function computeSnakeLayout(
  chain: ChainItem[],
  containerW: number,
  containerH: number,
  tileLongPx: number,
  tileShortPx: number,
  gapPx: number
): BoardTileLayout[] {
  if (chain.length === 0) return []

  const pad = 8
  const innerW = Math.max(80, containerW - pad * 2)

  // Celda cuadrada conservadora para que quepan rotaciones (doble ~ intercambia ejes)
  const cell = Math.max(tileLongPx, tileShortPx) + gapPx
  const maxCols = Math.max(1, Math.floor(innerW / cell))
  const n = chain.length
  const rows = Math.max(1, Math.ceil(n / maxCols))

  const layouts: BoardTileLayout[] = []

  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / maxCols)
    const colInRow = i % maxCols
    const colsThisRow =
      row === rows - 1 ? n - row * maxCols || maxCols : maxCols
    const col = row % 2 === 0 ? colInRow : colsThisRow - 1 - colInRow

    const left = pad + col * cell + cell / 2
    const top = pad + row * cell + cell / 2

    // Dirección de salida hacia la siguiente ficha (recorrido de la serpiente)
    let flowAngleDeg = 0
    if (i < n - 1) {
      const nextRow = Math.floor((i + 1) / maxCols)
      const nextColInRow = (i + 1) % maxCols
      const nextCols =
        nextRow === rows - 1 ? n - nextRow * maxCols || maxCols : maxCols
      const nextCol =
        nextRow % 2 === 0 ? nextColInRow : nextCols - 1 - nextColInRow

      const nx = pad + nextCol * cell + cell / 2
      const ny = pad + nextRow * cell + cell / 2
      const dx = nx - left
      const dy = ny - top
      flowAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
    } else if (i > 0) {
      const prevRow = Math.floor((i - 1) / maxCols)
      const prevColInRow = (i - 1) % maxCols
      const prevCols =
        prevRow === rows - 1 ? n - prevRow * maxCols || maxCols : maxCols
      const prevCol =
        prevRow % 2 === 0 ? prevColInRow : prevCols - 1 - prevColInRow
      const px = pad + prevCol * cell + cell / 2
      const py = pad + prevRow * cell + cell / 2
      const dx = left - px
      const dy = top - py
      flowAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
    }

    const isDouble = isDominoDouble(chain[i].tile)
    layouts.push({ x: left, y: top, flowAngleDeg, isDouble })
  }

  // Centrar el bloque en el contenedor
  if (layouts.length > 0) {
    const lastRow = Math.floor((n - 1) / maxCols)
    const colsLast = n - lastRow * maxCols || maxCols
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / maxCols)
      const colInRow = i % maxCols
      const colsThisRow = row === rows - 1 ? colsLast : maxCols
      const col = row % 2 === 0 ? colInRow : colsThisRow - 1 - colInRow
      const lx = pad + col * cell
      const ty = pad + row * cell
      minX = Math.min(minX, lx)
      maxX = Math.max(maxX, lx + cell)
      minY = Math.min(minY, ty)
      maxY = Math.max(maxY, ty + cell)
    }
    const bw = maxX - minX
    const bh = maxY - minY
    const ox = (containerW - bw) / 2 - minX
    const oy = (containerH - bh) / 2 - minY
    for (const L of layouts) {
      L.x += ox
      L.y += oy
    }
  }

  return layouts
}
