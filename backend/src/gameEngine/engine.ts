import type {
  Board,
  DominoPips,
  DominoTile,
  GameEvent,
  GameResult,
  GameState,
  GameStatus,
  GamePlayer,
  LegalMove,
  DominoType,
  MoveSide,
  PlacedTile,
  WinCondition,
} from './types'
import { deal } from './deck'

function pipsSum(tile: DominoTile) {
  return (tile.left + tile.right) as number
}

function cloneBoard(board: Board): Board {
  return {
    leftEnd: board.leftEnd,
    rightEnd: board.rightEnd,
    chain: board.chain.map((p) => ({ ...p })),
  }
}

function computeLegalMovesForHand(params: {
  hand: DominoTile[]
  leftEnd?: DominoPips
  rightEnd?: DominoPips
}): LegalMove[] {
  const { hand, leftEnd, rightEnd } = params

  if (leftEnd === undefined || rightEnd === undefined) {
    return hand.map((tile) => ({
      tileId: tile.id,
      side: 'RIGHT',
      orientation: 'normal',
    }))
  }

  const moves: LegalMove[] = []

  for (const tile of hand) {
    if (tile.right === leftEnd) {
      moves.push({ tileId: tile.id, side: 'LEFT', orientation: 'normal' })
    }
    if (tile.left === leftEnd) {
      moves.push({ tileId: tile.id, side: 'LEFT', orientation: 'flipped' })
    }
    if (tile.left === rightEnd) {
      moves.push({ tileId: tile.id, side: 'RIGHT', orientation: 'normal' })
    }
    if (tile.right === rightEnd) {
      moves.push({ tileId: tile.id, side: 'RIGHT', orientation: 'flipped' })
    }
  }

  const uniq = new Map<string, LegalMove>()
  for (const m of moves) {
    uniq.set(`${m.tileId}:${m.side}:${m.orientation}`, m)
  }
  return [...uniq.values()]
}

/** Capicúa: la misma ficha puede colocarse por el extremo izquierdo o derecho. */
export function isCapicuaPlacement(legalForTile: LegalMove[]): boolean {
  const hasLeft = legalForTile.some((m) => m.side === 'LEFT')
  const hasRight = legalForTile.some((m) => m.side === 'RIGHT')
  return hasLeft && hasRight
}

export function getLegalMoves(state: GameState, playerId: string): LegalMove[] {
  const player = state.players.find((p) => p.id === playerId)
  if (!player) return []
  return computeLegalMovesForHand({
    hand: player.hand,
    leftEnd: state.board.leftEnd,
    rightEnd: state.board.rightEnd,
  })
}

export function startRound(params: {
  playerIds: string[]
  dominoType: DominoType
  winCondition: WinCondition
  pointsToWin: number
  /** Equipos: índices 0 y 2 vs 1 y 3 (local+rival2 vs rival1+rival3). */
  teams2v2?: boolean
}): GameState {
  const { playerIds, dominoType, winCondition, pointsToWin, teams2v2 } = params

  const { hands, monte } = deal(dominoType, playerIds.length, playerIds)

  const players: GamePlayer[] = playerIds.map((id) => ({
    id,
    hand: hands[id],
    score: 0,
  }))

  const isDouble = (t: DominoTile) => t.left === t.right
  const chooseStartingTile = (hand: DominoTile[]) => {
    const doubles = hand.filter(isDouble)
    if (doubles.length > 0) {
      return doubles.reduce((acc, cur) => (cur.left > acc.left ? cur : acc))
    }
    return hand.reduce((acc, cur) => (pipsSum(cur) > pipsSum(acc) ? cur : acc))
  }

  let startingIndex = 0
  for (let i = 0; i < players.length; i++) {
    const hand = players[i].hand
    const tile = chooseStartingTile(hand)
    if (i === 0) {
      startingIndex = 0
    } else {
      const currentBest = chooseStartingTile(players[startingIndex].hand)
      const currentIsDouble = isDouble(currentBest)
      const candidateIsDouble = isDouble(tile)
      const better =
        candidateIsDouble && (!currentIsDouble || tile.left > currentBest.left)
          ? true
          : !candidateIsDouble && !currentIsDouble && pipsSum(tile) > pipsSum(currentBest)
      if (better) startingIndex = i
    }
  }

  const startingPlayer = players[startingIndex]
  const startingTile = chooseStartingTile(startingPlayer.hand)
  startingPlayer.hand = startingPlayer.hand.filter((t) => t.id !== startingTile.id)

  const board: Board = {
    leftEnd: startingTile.left as DominoPips,
    rightEnd: startingTile.right as DominoPips,
    chain: [
      {
        tile: startingTile,
        orientation: 'normal',
        placedAt: Date.now(),
      },
    ],
  }

  const t2 =
    Boolean(teams2v2) && playerIds.length === 4
      ? { teams2v2: true as const, teamScores: { a: 0, b: 0 } }
      : {}

  return {
    status: 'ACTIVE' as GameStatus,
    dominoType,
    winCondition,
    pointsToWin,
    players,
    board,
    monte,
    turnIndex: (startingIndex + 1) % players.length,
    consecutivePasses: 0,
    lastMoveWasCapicua: false,
    finishedByBlock: false,
    ...t2,
  }
}

function scoreHandSum(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + pipsSum(t), 0)
}

function advanceTurn(state: GameState): GameState {
  const nextIndex = (state.turnIndex + 1) % state.players.length
  return { ...state, turnIndex: nextIndex }
}

function finishTranque(state: GameState): GameResult {
  /** 2vs2: gana el equipo con menos puntos en mano (suma de ambas manos); puntos = suma mano rival. */
  if (state.teams2v2 && state.teamScores && state.players.length === 4) {
    const sums = state.players.map((p, idx) => ({
      id: p.id,
      idx,
      sum: scoreHandSum(p.hand),
    }))
    const teamSum = (indices: readonly [number, number]) =>
      indices[0] !== undefined && indices[1] !== undefined
        ? sums[indices[0]].sum + sums[indices[1]].sum
        : 0
    const sumA = teamSum([0, 2])
    const sumB = teamSum([1, 3])
    let winTeam: 'A' | 'B'
    if (sumA < sumB) winTeam = 'A'
    else if (sumB < sumA) winTeam = 'B'
    else {
      const minSum = Math.min(...sums.map((s) => s.sum))
      const minIdx = sums.find((s) => s.sum === minSum)?.idx ?? 0
      winTeam = minIdx === 0 || minIdx === 2 ? 'A' : 'B'
    }
    const oppIndices: readonly [number, number] = winTeam === 'A' ? [1, 3] : [0, 2]
    const basePoints = oppIndices.reduce((sum, idx) => sum + scoreHandSum(state.players[idx].hand), 0)
    const winnerId = winTeam === 'A' ? state.players[0].id : state.players[1].id

    const teamScores = {
      a: state.teamScores.a + (winTeam === 'A' ? basePoints : 0),
      b: state.teamScores.b + (winTeam === 'B' ? basePoints : 0),
    }
    const scoreDelta: Record<string, number> = {}
    for (const p of state.players) scoreDelta[p.id] = 0
    scoreDelta[winnerId] = basePoints

    let resultWinnerId = winnerId
    if (state.winCondition === 'POINTS') {
      const g = state.pointsToWin
      if (teamScores.a >= g || teamScores.b >= g) {
        resultWinnerId =
          teamScores.a > teamScores.b
            ? state.players[0].id
            : teamScores.b > teamScores.a
              ? state.players[1].id
              : winnerId
      }
    }

    const nextState: GameState = {
      ...state,
      status: 'FINISHED',
      finishedByBlock: true,
      consecutivePasses: 0,
      teamScores,
      players: state.players.map((p) => ({ ...p, score: p.score })),
    }

    const events: GameEvent[] = [{ type: 'BLOCKED_TRANQUE', winnerId: resultWinnerId }]
    return { kind: 'FINISHED', winnerId: resultWinnerId, scoreDelta, state: nextState, events }
  }

  const handSums = state.players.map((p) => ({
    id: p.id,
    sum: scoreHandSum(p.hand),
  }))
  const minSum = Math.min(...handSums.map((h) => h.sum))
  const winners = handSums.filter((h) => h.sum === minSum)
  const winnerId = winners[0]?.id ?? state.players[0].id

  const scoreDelta: Record<string, number> = {}
  for (const p of state.players) scoreDelta[p.id] = 0
  const losersPoints = state.players
    .filter((p) => p.id !== winnerId)
    .reduce((sum, p) => sum + scoreHandSum(p.hand), 0)
  scoreDelta[winnerId] = losersPoints

  const nextState: GameState = {
    ...state,
    status: 'FINISHED',
    finishedByBlock: true,
    consecutivePasses: 0,
    players: state.players.map((p) => ({
      ...p,
      score: p.score + (scoreDelta[p.id] ?? 0),
    })),
  }

  const events: GameEvent[] = [{ type: 'BLOCKED_TRANQUE', winnerId }]
  return { kind: 'FINISHED', winnerId, scoreDelta, state: nextState, events }
}

export function passTurn(state: GameState, playerId: string): GameResult {
  if (state.status !== 'ACTIVE') {
    return { kind: 'CONTINUE', state }
  }

  const currentPlayerId = state.players[state.turnIndex]?.id
  if (playerId !== currentPlayerId) {
    return { kind: 'CONTINUE', state }
  }

  const legal = getLegalMoves(state, playerId)
  if (legal.length > 0) {
    return { kind: 'CONTINUE', state }
  }

  const passEvent: GameEvent = { type: 'PASS', playerId }
  const nextPasses = state.consecutivePasses + 1
  let advanced: GameState = {
    ...state,
    consecutivePasses: nextPasses,
  }
  advanced = advanceTurn(advanced)

  if (nextPasses >= state.players.length) {
    return finishTranque({ ...advanced, consecutivePasses: 0 })
  }

  return {
    kind: 'CONTINUE',
    state: advanced,
    events: [passEvent],
  }
}

export function applyMove(state: GameState, params: { playerId: string; move: LegalMove }): GameResult {
  if (state.status !== 'ACTIVE') {
    return { kind: 'CONTINUE', state }
  }

  const currentPlayerId = state.players[state.turnIndex]?.id
  if (params.playerId !== currentPlayerId) {
    return { kind: 'CONTINUE', state }
  }

  const playerIndex = state.players.findIndex((p) => p.id === params.playerId)
  if (playerIndex < 0) {
    return { kind: 'CONTINUE', state }
  }

  const legalMoves = getLegalMoves(state, params.playerId)
  const isLegal = legalMoves.some(
    (m) =>
      m.tileId === params.move.tileId &&
      m.side === params.move.side &&
      m.orientation === params.move.orientation
  )
  if (!isLegal) {
    return { kind: 'CONTINUE', state }
  }

  const legalForSameTile = legalMoves.filter((m) => m.tileId === params.move.tileId)
  const moveIsCapicua = isCapicuaPlacement(legalForSameTile)

  const tile = state.players[playerIndex].hand.find((t) => t.id === params.move.tileId)
  if (!tile) return { kind: 'CONTINUE', state }

  const nextState: GameState = {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      hand: p.hand.map((t) => t),
    })),
    board: cloneBoard(state.board),
    monte: [...state.monte],
    consecutivePasses: 0,
    lastMoveWasCapicua: moveIsCapicua,
    finishedByBlock: false,
  }

  nextState.players[playerIndex].hand = nextState.players[playerIndex].hand.filter(
    (t) => t.id !== params.move.tileId
  )

  const board = nextState.board
  const side = params.move.side
  const orientation = params.move.orientation

  if (board.leftEnd === undefined || board.rightEnd === undefined || board.chain.length === 0) {
    board.leftEnd = orientation === 'normal' ? (tile.left as DominoPips) : (tile.right as DominoPips)
    board.rightEnd = orientation === 'normal' ? (tile.right as DominoPips) : (tile.left as DominoPips)
    board.chain.push({
      tile,
      orientation,
      placedAt: Date.now(),
    })
  } else if (side === 'LEFT') {
    if (orientation === 'normal') {
      board.leftEnd = tile.left as DominoPips
    } else {
      board.leftEnd = tile.right as DominoPips
    }
    board.chain.unshift({
      tile,
      orientation,
      placedAt: Date.now(),
    })
  } else {
    if (orientation === 'normal') {
      board.rightEnd = tile.right as DominoPips
    } else {
      board.rightEnd = tile.left as DominoPips
    }
    board.chain.push({
      tile,
      orientation,
      placedAt: Date.now(),
    })
  }

  if (nextState.players[playerIndex].hand.length === 0) {
    const winnerId = nextState.players[playerIndex].id
    const multiplier = moveIsCapicua ? 2 : 1

    /** 2vs2: puntos = suma de la mano del equipo contrario solamente. */
    if (nextState.teams2v2 && nextState.teamScores) {
      const wt = playerIndex === 0 || playerIndex === 2 ? 'A' : 'B'
      const oppIndices = wt === 'A' ? [1, 3] : [0, 2]
      const basePoints = oppIndices.reduce(
        (sum, idx) => sum + scoreHandSum(nextState.players[idx].hand),
        0
      )
      const R = basePoints * multiplier
      const teamScores = {
        a: nextState.teamScores.a + (wt === 'A' ? R : 0),
        b: nextState.teamScores.b + (wt === 'B' ? R : 0),
      }
      const scoreDelta: Record<string, number> = {}
      for (const p of nextState.players) scoreDelta[p.id] = 0
      scoreDelta[winnerId] = R

      let resultWinnerId = winnerId
      if (nextState.winCondition === 'POINTS') {
        const g = nextState.pointsToWin
        if (teamScores.a >= g || teamScores.b >= g) {
          resultWinnerId =
            teamScores.a > teamScores.b
              ? nextState.players[0].id
              : teamScores.b > teamScores.a
                ? nextState.players[1].id
                : winnerId
        }
      }

      const finished: GameState = {
        ...nextState,
        status: 'FINISHED',
        teamScores,
        players: nextState.players.map((p) => ({ ...p, score: p.score })),
      }

      const events: GameEvent[] =
        moveIsCapicua
          ? [{ type: 'CAPICUA', playerId: params.playerId, tileId: tile.id }]
          : []

      return { kind: 'FINISHED', winnerId: resultWinnerId, scoreDelta, state: finished, events }
    }

    const scoreDelta: Record<string, number> = {}
    const basePoints = nextState.players
      .filter((p) => p.id !== winnerId)
      .reduce((sum, p) => sum + scoreHandSum(p.hand), 0)
    scoreDelta[winnerId] = basePoints * multiplier
    for (const p of nextState.players) {
      if (p.id !== winnerId) scoreDelta[p.id] = 0
    }

    const finished: GameState = {
      ...nextState,
      status: 'FINISHED',
      players: nextState.players.map((p) => ({
        ...p,
        score: p.score + (scoreDelta[p.id] ?? 0),
      })),
    }

    /** Capicúa: solo cuando se gana la ronda con la última ficha (encaje en ambos extremos). */
    const events: GameEvent[] =
      moveIsCapicua
        ? [{ type: 'CAPICUA', playerId: params.playerId, tileId: tile.id }]
        : []

    return { kind: 'FINISHED', winnerId, scoreDelta, state: finished, events }
  }

  let advanced = advanceTurn(nextState)

  if (advanced.winCondition === 'POINTS') {
    const reached = advanced.players.find((p) => p.score >= advanced.pointsToWin)
    if (reached) {
      advanced = { ...advanced, status: 'FINISHED' }
      return {
        kind: 'FINISHED',
        winnerId: reached.id,
        scoreDelta: {},
        state: advanced,
        events: [],
      }
    }
  }

  return {
    kind: 'CONTINUE',
    state: advanced,
    events: [],
  }
}

/** IA simple: primera jugada legal; si no hay, pasar (el caller debe llamar passTurn). */
export function pickAiMove(state: GameState, aiPlayerId: string): LegalMove | null {
  const moves = getLegalMoves(state, aiPlayerId)
  if (moves.length === 0) return null
  return moves[0]
}

export function getCurrentTurnPlayerId(state: GameState) {
  return state.players[state.turnIndex]?.id
}
