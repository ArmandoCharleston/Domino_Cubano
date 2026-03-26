import type { DominoPips, DominoTile, DominoType } from './types'

export function createDeck(dominoType: DominoType): DominoTile[] {
  const max = dominoType === 'DOUBLE_6' ? 6 : 9

  const tiles: DominoTile[] = []
  for (let i = 0; i <= max; i++) {
    for (let j = i; j <= max; j++) {
      tiles.push({
        id: `t:${i}-${j}`,
        left: i as DominoPips,
        right: j as DominoPips,
      })
    }
  }
  return tiles
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function deal(
  dominoType: DominoType,
  playerCount: number,
  playerIds: string[]
): { hands: Record<string, DominoTile[]>; monte: DominoTile[] } {
  if (playerCount < 2 || playerCount > 4) {
    throw new Error('playerCount must be 2..4')
  }
  if (playerIds.length !== playerCount) {
    throw new Error('playerIds length mismatch')
  }

  const deck = shuffle(createDeck(dominoType))

  const handSize =
    playerCount === 2
      ? dominoType === 'DOUBLE_6'
        ? 7
        : 10
      : playerCount === 3
        ? 6
        : 6

  const hands: Record<string, DominoTile[]> = {}
  for (const id of playerIds) hands[id] = []

  for (let round = 0; round < handSize; round++) {
    for (let p = 0; p < playerCount; p++) {
      const id = playerIds[p]
      hands[id].push(deck.shift()!)
    }
  }

  // Regla solicitada: en doble 6 y 4 jugadores, dejar 2 fichas en el monte.
  if (dominoType === 'DOUBLE_6' && playerCount === 4) {
    const monteSize = 2
    const monte = deck.splice(0, monteSize)
    return { hands, monte }
  }

  return { hands, monte: deck }
}

