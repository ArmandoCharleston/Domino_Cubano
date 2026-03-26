import type { Request, Response } from 'express'
import express from 'express'
import { randomUUID } from 'node:crypto'
import {
  applyMove,
  passTurn,
  getCurrentTurnPlayerId,
  getLegalMoves,
  startRound,
  pickAiMove,
} from '../gameEngine/engine'
import type { DominoType, GameState, LegalMove, WinCondition } from '../gameEngine/types'

const router = express.Router()

const sessions = new Map<string, GameState>()
const sessionVsAi = new Map<string, boolean>()
/** En vs IA, ids que la IA controla (2p: rival; 4p 2v2: rival1, rival2, rival3). */
const sessionAiPlayerIds = new Map<string, string[]>()

type StartPayload = {
  playerCount: 2 | 3 | 4
  dominoType: DominoType
  winCondition: WinCondition
  pointsToWin: number
  /** Si true, el jugador `rival` (2p) o el primero no-local es IA. */
  vsAi?: boolean
  /** Partida 4 jugadores en equipos 2vs2 (índices 0+2 vs 1+3). */
  teams2v2?: boolean
}

const playerIdsByCount: Record<number, string[]> = {
  2: ['local', 'rival'],
  3: ['local', 'rival1', 'rival2'],
  4: ['local', 'rival1', 'rival2', 'rival3'],
}

function aiPlayerIdForSession(count: number): string {
  return count === 2 ? 'rival' : 'rival1'
}

function aiPlayerIdsForSession(count: number, vsAi: boolean): string[] {
  if (!vsAi) return []
  if (count === 2) return ['rival']
  if (count === 4) return ['rival1', 'rival2', 'rival3']
  return ['rival1', 'rival2']
}

router.post('/start', (req: Request, res: Response) => {
  const payload = req.body as StartPayload
  if (!payload) return res.status(400).json({ message: 'Invalid payload' })

  const { playerCount, dominoType, winCondition, pointsToWin, vsAi, teams2v2: teams2v2Raw } =
    payload
  const ids = playerIdsByCount[playerCount]
  if (!ids) return res.status(400).json({ message: 'Unsupported playerCount' })

  const teams2v2 = Boolean(teams2v2Raw) && playerCount === 4

  const state = startRound({
    playerIds: ids,
    dominoType,
    winCondition,
    pointsToWin,
    teams2v2,
  })

  const gameId = randomUUID()
  sessions.set(gameId, state)
  const vs = Boolean(vsAi)
  sessionVsAi.set(gameId, vs)
  const aiIds = aiPlayerIdsForSession(playerCount, vs)
  sessionAiPlayerIds.set(gameId, aiIds)

  const turnPlayerId = getCurrentTurnPlayerId(state)
  return res.json({
    gameId,
    vsAi: vs,
    teams2v2,
    aiPlayerId: vs ? aiPlayerIdForSession(playerCount) : undefined,
    aiPlayerIds: vs ? aiIds : undefined,
    state,
    turnPlayerId,
    legalMoves: getLegalMoves(state, turnPlayerId),
    events: [] as const,
  })
})

router.post('/move', (req: Request, res: Response) => {
  const { gameId, playerId, move } = req.body as {
    gameId: string
    playerId: string
    move: LegalMove
  }

  const state = sessions.get(gameId)
  if (!state) return res.status(404).json({ message: 'Game not found' })

  const result = applyMove(state, { playerId, move })
  sessions.set(gameId, result.state)

  const turnPlayerId = getCurrentTurnPlayerId(result.state)
  return res.json({
    resultKind: result.kind,
    winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
    scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
    state: result.state,
    turnPlayerId,
    legalMoves: getLegalMoves(result.state, turnPlayerId ?? ''),
    events: result.events ?? [],
  })
})

router.post('/pass', (req: Request, res: Response) => {
  const { gameId, playerId } = req.body as { gameId: string; playerId: string }

  const state = sessions.get(gameId)
  if (!state) return res.status(404).json({ message: 'Game not found' })

  const result = passTurn(state, playerId)
  sessions.set(gameId, result.state)

  const turnPlayerId = getCurrentTurnPlayerId(result.state)
  return res.json({
    resultKind: result.kind,
    winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
    scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
    state: result.state,
    turnPlayerId,
    legalMoves: getLegalMoves(result.state, turnPlayerId ?? ''),
    events: result.events ?? [],
  })
})

/** Un turno de la IA: juega una ficha o pasa. */
router.post('/ai-step', (req: Request, res: Response) => {
  const { gameId, aiPlayerId } = req.body as { gameId: string; aiPlayerId?: string }

  const state = sessions.get(gameId)
  if (!state) return res.status(404).json({ message: 'Game not found' })

  const vsAi = sessionVsAi.get(gameId)
  if (!vsAi) return res.status(400).json({ message: 'This session is not vs AI' })

  const aiIds = sessionAiPlayerIds.get(gameId) ?? ['rival']
  const current = getCurrentTurnPlayerId(state)
  const pid =
    current && aiIds.includes(current)
      ? current
      : aiPlayerId && aiIds.includes(aiPlayerId)
        ? aiPlayerId
        : aiIds[0] ?? 'rival'

  if (state.status !== 'ACTIVE' || !current || current !== pid || !aiIds.includes(current)) {
    return res.json({
      skipped: true,
      state,
      turnPlayerId: current,
      legalMoves: getLegalMoves(state, current ?? ''),
      events: [],
    })
  }

  const move = pickAiMove(state, pid)
  if (move) {
    const result = applyMove(state, { playerId: pid, move })
    sessions.set(gameId, result.state)
    const turnPlayerId = getCurrentTurnPlayerId(result.state)
    return res.json({
      skipped: false,
      resultKind: result.kind,
      winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
      scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
      state: result.state,
      turnPlayerId,
      legalMoves: getLegalMoves(result.state, turnPlayerId ?? ''),
      events: result.events ?? [],
    })
  }

  const result = passTurn(state, pid)
  sessions.set(gameId, result.state)
  const turnPlayerId = getCurrentTurnPlayerId(result.state)
  return res.json({
    skipped: false,
    resultKind: result.kind,
    winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
    scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
    state: result.state,
    turnPlayerId,
    legalMoves: getLegalMoves(result.state, turnPlayerId ?? ''),
    events: result.events ?? [],
  })
})

export default router
