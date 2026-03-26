export type DominoPips = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type DominoTile = {
  id: string
  left: DominoPips
  right: DominoPips
}

export type PlacedTile = {
  tile: DominoTile
  // Orientación relativa al tablero
  // - "normal": tile.left queda hacia la izquierda del tablero
  // - "flipped": tile.right queda hacia la izquierda del tablero
  orientation: 'normal' | 'flipped'
  placedAt: number
}

export type Board = {
  leftEnd?: DominoPips
  rightEnd?: DominoPips
  chain: PlacedTile[]
}

export type GamePlayer = {
  id: string
  hand: DominoTile[]
  score: number
}

export type WinCondition = 'POINTS' | 'CAPICUA' | 'TRANQUE'
export type DominoType = 'DOUBLE_6' | 'DOUBLE_9'

export type GameStatus = 'ACTIVE' | 'FINISHED'

export type GameState = {
  status: GameStatus
  dominoType: DominoType
  winCondition: WinCondition
  pointsToWin: number

  players: GamePlayer[]
  board: Board
  monte: DominoTile[]
  turnIndex: number
  /** Pases seguidos sin colocar ficha; al llegar a players.length → tranque (bloqueo). */
  consecutivePasses: number
  /** La última jugada fue capicúa: la ficha podía colocarse por izquierda o derecha (puntos x2 al contar la ronda). */
  lastMoveWasCapicua: boolean
  /** Fin de ronda por tranque (nadie puede jugar). */
  finishedByBlock: boolean
  /** Partida 4 jugadores en equipos (0+2 vs 1+3): local+rival2 vs rival1+rival3 */
  teams2v2?: boolean
  /** Marcador por equipos (solo si teams2v2). */
  teamScores?: { a: number; b: number }
}

export type MoveSide = 'LEFT' | 'RIGHT'

export type LegalMove = {
  tileId: string
  side: MoveSide
  // orientation result
  orientation: 'normal' | 'flipped'
}

export type GameEvent =
  | { type: 'PASS'; playerId: string }
  | { type: 'CAPICUA'; playerId: string; tileId: string }
  | { type: 'BLOCKED_TRANQUE'; winnerId: string }

export type GameResult =
  | { kind: 'CONTINUE'; state: GameState; events?: GameEvent[] }
  | {
      kind: 'FINISHED'
      winnerId: string
      scoreDelta: Record<string, number>
      state: GameState
      events?: GameEvent[]
    }

