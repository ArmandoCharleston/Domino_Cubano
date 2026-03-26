import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { Button } from '../ui/Button'
import { DominoBackSVG } from '../components/domino/DominoBackSVG'
import { DominoTileSVG } from '../components/domino/DominoTileSVG'
import { BoardChain } from '../components/domino/BoardChain'
import { useGameSounds } from '../hooks/useGameSounds'
import { TableChat } from '../components/game/TableChat'
import { usePlayerStatsStore } from '../store/playerStatsStore'
import { usePreferencesStore, getMotionDuration } from '../store/preferencesStore'

/** Fichas colocadas en la cadena del tablero (más pequeñas = más cadena visible). */
const BOARD_TILE_PX_2P = 48
const BOARD_TILE_PX_4P = 52

type DominoType = 'DOUBLE_6' | 'DOUBLE_9'
type WinCondition = 'POINTS' | 'CAPICUA' | 'TRANQUE'

type GameEvent =
  | { type: 'PASS'; playerId: string }
  | { type: 'CAPICUA'; playerId: string; tileId: string }
  | { type: 'BLOCKED_TRANQUE'; winnerId: string }

type ApiPayload = {
  state: any
  turnPlayerId: string
  legalMoves: any[]
  events?: GameEvent[]
  winnerId?: string
  resultKind?: string
  scoreDelta?: Record<string, number>
  skipped?: boolean
}

type LegalMove = {
  tileId: string
  side: 'LEFT' | 'RIGHT'
  orientation: 'normal' | 'flipped'
}

function labelForSeat(
  playerId: string,
  opts: { vsAi: boolean; aiPlayerIds: string[]; teams2v2?: boolean }
) {
  if (playerId === 'local') return 'Tú'
  if (opts.teams2v2) {
    if (playerId === 'rival1') return 'IA1'
    if (playerId === 'rival2') return 'Compañera IA'
    if (playerId === 'rival3') return 'IA2'
  }
  if (opts.vsAi && opts.aiPlayerIds.includes(playerId)) return 'IA'
  return 'Rival'
}

function pickMoveForSide(moves: LegalMove[], side: 'LEFT' | 'RIGHT') {
  return moves.find((m) => m.side === side) ?? null
}

/** Suelta sobre la mitad izquierda o derecha del tapete (sin bandas laterales). */
function BoardHalfDropZones({
  onDropTile,
  enabled,
}: {
  onDropTile: (tileId: string, side: 'LEFT' | 'RIGHT') => void
  enabled: boolean
}) {
  const [over, setOver] = useState<'LEFT' | 'RIGHT' | null>(null)
  if (!enabled) return null

  const zone = (side: 'LEFT' | 'RIGHT') => (
    <div
      key={side}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }}
      onDragEnter={() => setOver(side)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(null)
        const id = e.dataTransfer.getData('application/x-domino-tile')
        if (id) onDropTile(id, side)
      }}
      className={[
        'absolute inset-y-0 z-10 w-1/2',
        side === 'LEFT' ? 'left-0' : 'right-0',
        over === side ? 'bg-dorado/15 ring-1 ring-inset ring-dorado/35' : 'bg-transparent',
      ].join(' ')}
      aria-label={side === 'LEFT' ? 'Soltar en extremo que va' : 'Soltar en extremo que viene'}
    />
  )

  return <>{zone('LEFT')}{zone('RIGHT')}</>
}

export function NewGame() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [gameId, setGameId] = useState<string | null>(null)
  const [state, setState] = useState<any | null>(null)
  const [turnPlayerId, setTurnPlayerId] = useState<string | null>(null)
  const [legalMoves, setLegalMoves] = useState<any[]>([])
  const [vsAi, setVsAi] = useState(true)
  const [localMode, setLocalMode] = useState<'2p' | '4p2v2'>('2p')
  const [aiPlayerIds, setAiPlayerIds] = useState<string[]>(['rival'])

  const [toasts, setToasts] = useState<{ id: string; text: string }[]>([])
  const [lastWinnerId, setLastWinnerId] = useState<string | null>(null)
  const aiBusy = useRef(false)
  const { play: playSound } = useGameSounds()
  const motionDur = getMotionDuration(usePreferencesStore((s) => s.animationSpeed))

  const teams2v2 = Boolean(state?.teams2v2)
  const isFourPlayer = (state?.players?.length ?? 0) === 4
  const boardTilePx = isFourPlayer && teams2v2 ? BOARD_TILE_PX_4P : BOARD_TILE_PX_2P
  /** Mano más compacta para ver orden y extremos sin amontonar. */
  const localHandTilePx = isFourPlayer && teams2v2 ? 48 : 84
  const localPlayer = state?.players?.find((p: any) => p.id === 'local')
  const rivalPlayer = state?.players?.find((p: any) => p.id === 'rival')
  const seat = (id: string) => state?.players?.find((p: any) => p.id === id)

  const legalMovesByTileId = useMemo(() => {
    const map = new Map<string, any[]>()
    for (const m of legalMoves) {
      const list = map.get(m.tileId) ?? []
      list.push(m)
      map.set(m.tileId, list)
    }
    return map
  }, [legalMoves])

  const pushToast = useCallback((text: string) => {
    if (!usePreferencesStore.getState().notifyGameEvents) return
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setToasts((prev) => [...prev, { id, text }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const applyEvents = useCallback(
    (events: GameEvent[] | undefined) => {
      if (!events?.length) return
      for (const e of events) {
        if (e.type === 'PASS') {
          pushToast(
            e.playerId === 'local'
              ? 'Pasaste turno'
              : `${labelForSeat(e.playerId, { vsAi, aiPlayerIds, teams2v2 })} pasó turno`
          )
        }
        if (e.type === 'CAPICUA') {
          const who =
            e.playerId === 'local'
              ? 'Has ganado la ronda'
              : `${labelForSeat(e.playerId, { vsAi, aiPlayerIds, teams2v2 })} ganó la ronda`
          pushToast(`¡Capicúa! ${who} con la última ficha — puntos x2`)
        }
        if (e.type === 'BLOCKED_TRANQUE') {
          pushToast('Tranque: nadie puede jugar. Gana quien tiene menos puntos en la mano.')
        }
      }
    },
    [aiPlayerIds, pushToast, teams2v2, vsAi]
  )

  const applyPayload = useCallback(
    (data: ApiPayload, action?: 'move' | 'pass') => {
      const snd = usePreferencesStore.getState().notifySounds
      if (data.resultKind === 'FINISHED') {
        if (snd) {
          if (data.events?.some((ev) => ev.type === 'CAPICUA')) playSound('capicua')
          else playSound('win')
        }
        if (data.winnerId) {
          setLastWinnerId(data.winnerId)
          usePlayerStatsStore.getState().recordRoundEnd(data.winnerId, {
            localId: 'local',
            vsAi,
            teams2v2: Boolean(data.state?.teams2v2),
          })
        }
      } else {
        if (snd && action === 'move') playSound('place')
        if (snd && action === 'pass') playSound('pass')
      }

      setState(data.state)
      setTurnPlayerId(data.turnPlayerId)
      setLegalMoves(data.legalMoves ?? [])
      applyEvents(data.events)
    },
    [applyEvents, playSound, vsAi]
  )

  async function startLocalGame() {
    setLoading(true)
    setError(null)
    try {
      const four = localMode === '4p2v2'
      const res = await api.post('/api/game/local/start', {
        playerCount: four ? 4 : 2,
        dominoType: 'DOUBLE_6' satisfies DominoType,
        winCondition: 'POINTS' satisfies WinCondition,
        pointsToWin: 100,
        vsAi: four ? true : vsAi,
        teams2v2: four,
      })
      setGameId(res.data.gameId)
      setAiPlayerIds(
        res.data.aiPlayerIds ?? (res.data.aiPlayerId ? [res.data.aiPlayerId] : ['rival'])
      )
      setLastWinnerId(null)
      applyPayload(res.data)
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'No se pudo iniciar')
    } finally {
      setLoading(false)
    }
  }

  async function sendMove(
    move: {
      tileId: string
      side: 'LEFT' | 'RIGHT'
      orientation: 'normal' | 'flipped'
    },
    actingPlayerId: string
  ) {
    if (!gameId) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/api/game/local/move', {
        gameId,
        playerId: actingPlayerId,
        move,
      })
      applyPayload(res.data, 'move')
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Movimiento inválido')
    } finally {
      setLoading(false)
    }
  }

  async function passTurn(actingPlayerId: string) {
    if (!gameId) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/api/game/local/pass', {
        gameId,
        playerId: actingPlayerId,
      })
      applyPayload(res.data, 'pass')
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'No se pudo pasar turno')
    } finally {
      setLoading(false)
    }
  }

  async function runAiStep() {
    if (!gameId || !vsAi || !state || state.status !== 'ACTIVE') return
    if (!turnPlayerId || !aiPlayerIds.includes(turnPlayerId)) return
    if (aiBusy.current) return
    aiBusy.current = true
    try {
      const res = await api.post('/api/game/local/ai-step', {
        gameId,
        aiPlayerId: turnPlayerId,
      })
      if (!res.data.skipped) {
        const aiAct = res.data.events?.some((ev: GameEvent) => ev.type === 'PASS')
          ? 'pass'
          : 'move'
        applyPayload(res.data, aiAct)
      }
    } catch {
      /* ignore */
    } finally {
      aiBusy.current = false
    }
  }

  useEffect(() => {
    if (!gameId || !vsAi || !state || state.status !== 'ACTIVE') return
    if (!turnPlayerId || !aiPlayerIds.includes(turnPlayerId)) return
    const t = window.setTimeout(() => {
      void runAiStep()
    }, 450)
    return () => window.clearTimeout(t)
  }, [gameId, vsAi, state, turnPlayerId, aiPlayerIds])

  /** Sin jugadas posibles: pasar automáticamente (no hace falta pulsar). */
  useEffect(() => {
    if (!gameId || !state || state.status !== 'ACTIVE' || loading) return
    if (legalMoves.length > 0) return
    if (turnPlayerId === 'local') {
      const t = window.setTimeout(() => void passTurn('local'), 400)
      return () => clearTimeout(t)
    }
    if (!vsAi && turnPlayerId === 'rival') {
      const t = window.setTimeout(() => void passTurn('rival'), 400)
      return () => clearTimeout(t)
    }
  }, [gameId, state, turnPlayerId, legalMoves.length, loading, vsAi])

  const handleBoardDrop = useCallback(
    (tileId: string, side: 'LEFT' | 'RIGHT', actorId: string) => {
      const moves = legalMovesByTileId.get(tileId) ?? []
      const move = pickMoveForSide(moves as LegalMove[], side)
      if (move) void sendMove(move, actorId)
    },
    [legalMovesByTileId]
  )

  const seatOpts = { vsAi, aiPlayerIds, teams2v2 }
  const humanBoardTurn =
    !!state &&
    state.status === 'ACTIVE' &&
    (turnPlayerId === 'local' ||
      (!vsAi && !isFourPlayer && turnPlayerId === 'rival'))

  function renderOpponentRack(playerId: string, title: string, tileSize: number) {
    const pl = seat(playerId)
    if (!pl) return null
    const showFace = !vsAi && turnPlayerId === playerId
    const compact = tileSize <= 44
    const pad = compact ? 'p-1' : 'p-1.5'
    return (
      <div className={`w-full max-w-6xl flex flex-col items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        <h3
          className={`font-semibold text-crema/90 tracking-wide uppercase ${compact ? 'text-[11px]' : 'text-sm'}`}
        >
          {title}
        </h3>
        {!vsAi && turnPlayerId === playerId ? (
          <p className="text-xs text-dorado/90">Turno de {labelForSeat(playerId, seatOpts)}</p>
        ) : null}
        <div
          className={`flex flex-wrap justify-center content-center ${compact ? 'gap-1 min-h-0' : 'gap-1.5 md:gap-2 min-h-[3.5rem]'}`}
        >
          {pl.hand?.map((tile: any) => {
            const moves = (legalMovesByTileId.get(tile.id) ?? []) as LegalMove[]
            const canPlay = showFace && moves.length > 0
            const canLeft = canPlay && moves.some((m) => m.side === 'LEFT')
            const canRight = canPlay && moves.some((m) => m.side === 'RIGHT')
            return (
              <div
                key={tile.id}
                className={
                  showFace
                    ? `rounded-xl border ${pad} ${canPlay ? 'border-dorado/40 bg-dorado/10' : 'border-crema/10 bg-black/10'} ${canPlay && moves.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`
                    : 'opacity-90'
                }
                draggable={Boolean(canPlay && moves.length > 1)}
                onDragStart={(e) => {
                  if (!canPlay || moves.length <= 1) return
                  e.dataTransfer.setData('application/x-domino-tile', tile.id)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDoubleClick={(e) => {
                  e.preventDefault()
                  if (!canPlay || moves.length !== 1) return
                  void sendMove(moves[0], playerId)
                }}
              >
                {showFace ? (
                  <>
                    <div className="relative inline-block">
                      <DominoTileSVG left={tile.left} right={tile.right} size={tileSize} />
                      {canPlay && canLeft ? (
                        <div
                          className="absolute inset-y-0 left-0 w-1/2 rounded-l-[10px] bg-amber-400/30 animate-pulse pointer-events-none"
                          aria-hidden
                        />
                      ) : null}
                      {canPlay && canRight ? (
                        <div
                          className="absolute inset-y-0 right-0 w-1/2 rounded-r-[10px] bg-emerald-400/30 animate-pulse pointer-events-none"
                          aria-hidden
                        />
                      ) : null}
                    </div>
                    {canPlay ? (
                      <div className="mt-0.5 text-[9px] text-crema/60 text-center">
                        {moves.length === 1 ? 'Doble clic' : 'Arrastra al tapete'}
                      </div>
                    ) : (
                      <div className="mt-0.5 text-[9px] text-crema/60 text-center">
                        Sin jugada — pasará automático
                      </div>
                    )}
                  </>
                ) : (
                  <DominoBackSVG size={tileSize} />
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionDur }}
      className="tapete-bg relative"
    >
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              className="pointer-events-auto rounded-2xl border border-dorado/40 bg-black/80 text-crema text-sm px-4 py-3 shadow-domino backdrop-blur-md"
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Partida Nueva</h1>
          <p className="text-crema/70 mt-1">
            Modo local: capicúa (misma ficha en ambos extremos) dobla puntos al vaciar. Tranque cuando todos pasan sin jugar.
          </p>
        </div>
      </div>

      {!state ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-crema/10 bg-black/20 p-4">
            <h2 className="text-lg font-semibold">Partida local</h2>
            <p className="text-crema/70 text-sm mt-1">
              Doble 6, partido a 100 puntos. Sin robar del monte: solo pasar.
            </p>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-crema/80 uppercase tracking-wide">Modo</p>
              <label className="flex items-center gap-2 text-sm text-crema/90 cursor-pointer">
                <input
                  type="radio"
                  name="localMode"
                  checked={localMode === '2p'}
                  onChange={() => setLocalMode('2p')}
                  className="rounded border-crema/30"
                />
                1 vs 1 (2 jugadores)
              </label>
              <label className="flex items-center gap-2 text-sm text-crema/90 cursor-pointer">
                <input
                  type="radio"
                  name="localMode"
                  checked={localMode === '4p2v2'}
                  onChange={() => setLocalMode('4p2v2')}
                  className="rounded border-crema/30"
                />
                2 vs 2 (4 jugadores: tú + compañera IA vs IA1 e IA2)
              </label>
            </div>
            {localMode === '2p' ? (
              <label className="mt-4 flex items-center gap-2 text-sm text-crema/90 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vsAi}
                  onChange={(e) => setVsAi(e.target.checked)}
                  className="rounded border-crema/30"
                />
                Jugar contra la IA
              </label>
            ) : (
              <p className="mt-4 text-xs text-crema/60">
                En 2vs2 todos los rivales son IA; tu compañera de equipo es la posición rival2 (frente a IA1).
              </p>
            )}
            <div className="mt-4">
              <Button variant="gold" disabled={loading} onClick={startLocalGame}>
                {loading
                  ? 'Cargando...'
                  : localMode === '4p2v2'
                    ? 'Empezar 2vs2 vs IA'
                    : vsAi
                      ? 'Empezar vs IA'
                      : 'Empezar (2 humanos)'}
              </Button>
            </div>
            {error ? (
              <div className="mt-4 text-sm text-red-500 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-xl">
                {error}
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl border border-crema/10 bg-black/20 p-4">
            <h2 className="text-lg font-semibold">Online</h2>
            <p className="text-crema/70 text-sm mt-1">Lobby y salas en una siguiente iteración.</p>
            <div className="mt-4">
              <Button variant="outline" disabled>
                Próximamente
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <div className="rounded-3xl border border-crema/10 bg-black/20 overflow-hidden flex flex-col">
            <div className="p-4 md:p-5 flex items-center justify-between gap-3 flex-wrap border-b border-crema/10">
              <div>
                <h2 className="text-lg font-semibold">
                  Mesa — turno:{' '}
                  <span className="text-dorado">
                    {turnPlayerId ? labelForSeat(turnPlayerId, seatOpts) : '—'}
                  </span>
                </h2>
                <p className="text-crema/70 text-sm mt-1">
                  Monte: {state.monte?.length ?? 0} · Estado: {state.status}
                  {state.finishedByBlock ? ' · Fin por tranque' : ''}
                </p>
              </div>
              <div className="flex gap-2 items-center min-h-[2.25rem]">
                {state.status === 'ACTIVE' &&
                turnPlayerId === 'local' &&
                legalMoves.length === 0 &&
                loading ? (
                  <span className="text-xs text-crema/60">Pasando turno…</span>
                ) : null}
                {!vsAi &&
                state.status === 'ACTIVE' &&
                turnPlayerId === 'rival' &&
                legalMoves.length === 0 &&
                loading ? (
                  <span className="text-xs text-crema/60">Rival pasa…</span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10 px-4 py-3 border-b border-crema/10 bg-black/25">
              {teams2v2 && state.teamScores ? (
                <>
                  <div className="flex items-baseline gap-2">
                    <span className="text-crema/80 text-sm">Equipo A (tú + compañera)</span>
                    <span className="text-2xl font-semibold text-dorado tabular-nums">
                      {state.teamScores.a}
                    </span>
                    <span className="text-crema/50 text-xs">/ {state.pointsToWin ?? 100}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-crema/80 text-sm">Equipo B (IA1 + IA2)</span>
                    <span className="text-2xl font-semibold text-dorado tabular-nums">
                      {state.teamScores.b}
                    </span>
                    <span className="text-crema/50 text-xs">/ {state.pointsToWin ?? 100}</span>
                  </div>
                </>
              ) : (
                state.players?.map((p: any) => (
                  <div key={p.id} className="flex items-baseline gap-2">
                    <span className="text-crema/80 text-sm">
                      {p.id === 'local' ? 'Tú' : labelForSeat(p.id, seatOpts)}
                    </span>
                    <span className="text-2xl font-semibold text-dorado tabular-nums">{p.score ?? 0}</span>
                    <span className="text-crema/50 text-xs">/ {state.pointsToWin ?? 100}</span>
                  </div>
                ))
              )}
            </div>

            <div
              className={
                isFourPlayer && teams2v2
                  ? 'flex flex-col min-h-[min(90vh,1000px)]'
                  : 'flex flex-col min-h-[min(82vh,920px)]'
              }
            >
              {isFourPlayer && teams2v2 ? (
                <>
                  <section className="flex flex-col items-center px-2 md:px-4 py-1.5 border-b border-crema/10 bg-black/15">
                    {renderOpponentRack('rival1', 'IA1 — frente a ti', 42)}
                  </section>
                  <section className="flex flex-col md:flex-row flex-1 min-h-[min(68vh,920px)] border-y border-crema/5">
                    <div className="w-full md:w-[min(150px,18vw)] md:min-h-0 border-b md:border-b-0 md:border-r border-crema/10 bg-black/15 py-2 px-1 flex flex-col items-center justify-center">
                      {renderOpponentRack('rival2', 'Compañera IA', 34)}
                    </div>
                    <div className="relative flex-1 flex flex-col min-h-[min(68vh,920px)] min-w-0">
                      <div className="flex-1 w-full border-y border-crema/5 bg-[#0d3d2a]/55 py-1.5 px-1 md:px-2">
                        <p className="text-[10px] md:text-[11px] text-crema/45 text-center mb-1 px-2">
                          Doble clic o arrastra al tapete: suelta en la mitad izquierda o derecha de la mesa.
                        </p>
                        <div className="relative mx-auto w-full max-w-[min(100%,2200px)] min-h-[min(66vh,900px)]">
                          <BoardHalfDropZones
                            enabled={humanBoardTurn && !loading}
                            onDropTile={(id, s) =>
                              handleBoardDrop(id, s, turnPlayerId ?? 'local')
                            }
                          />
                          <div className="relative z-0 min-h-[min(66vh,900px)] h-full w-full">
                            <BoardChain
                              chain={state.board.chain}
                              tileSizePx={boardTilePx}
                              minHeightClassName="min-h-[min(66vh,900px)]"
                            />
                          </div>
                        </div>
                      </div>
                      <TableChat gameId={gameId} vsAi={vsAi} />
                    </div>
                    <div className="w-full md:w-[min(150px,18vw)] md:min-h-0 border-t md:border-t-0 md:border-l border-crema/10 bg-black/15 py-2 px-1 flex flex-col items-center justify-center">
                      {renderOpponentRack('rival3', 'IA2', 34)}
                    </div>
                  </section>
                </>
              ) : (
                <>
                  <section className="flex flex-col items-center px-3 md:px-6 py-4 border-b border-crema/10 bg-black/15">
                    <div className="w-full max-w-6xl flex flex-col items-center gap-2">
                      <h3 className="text-sm font-semibold text-crema/90 tracking-wide uppercase">
                        {vsAi ? 'Rival (IA)' : 'Rival'} — frente a ti
                      </h3>
                      {!vsAi && turnPlayerId === 'rival' ? (
                        <p className="text-xs text-dorado/90">Turno del rival</p>
                      ) : null}
                      <div className="flex flex-wrap justify-center gap-2 md:gap-3 content-center min-h-[5.5rem]">
                        {rivalPlayer?.hand?.map((tile: any) => {
                          const showFace = !vsAi && turnPlayerId === 'rival'
                          const moves = (legalMovesByTileId.get(tile.id) ?? []) as LegalMove[]
                          const canPlay = showFace && moves.length > 0
                          const canLeft = canPlay && moves.some((m) => m.side === 'LEFT')
                          const canRight = canPlay && moves.some((m) => m.side === 'RIGHT')
                          return (
                            <div
                              key={tile.id}
                              className={
                                showFace
                                  ? `rounded-2xl border p-2 ${canPlay ? 'border-dorado/40 bg-dorado/10' : 'border-crema/10 bg-black/10'} ${canPlay && moves.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`
                                  : 'opacity-90'
                              }
                              draggable={Boolean(canPlay && moves.length > 1)}
                              onDragStart={(e) => {
                                if (!canPlay || moves.length <= 1) return
                                e.dataTransfer.setData('application/x-domino-tile', tile.id)
                                e.dataTransfer.effectAllowed = 'move'
                              }}
                              onDoubleClick={(e) => {
                                e.preventDefault()
                                if (!canPlay || moves.length !== 1) return
                                void sendMove(moves[0], 'rival')
                              }}
                            >
                              {showFace ? (
                                <>
                                  <div className="relative inline-block">
                                    <DominoTileSVG left={tile.left} right={tile.right} size={84} />
                                    {canPlay && canLeft ? (
                                      <div
                                        className="absolute inset-y-0 left-0 w-1/2 rounded-l-[10px] bg-amber-400/30 animate-pulse pointer-events-none"
                                        aria-hidden
                                      />
                                    ) : null}
                                    {canPlay && canRight ? (
                                      <div
                                        className="absolute inset-y-0 right-0 w-1/2 rounded-r-[10px] bg-emerald-400/30 animate-pulse pointer-events-none"
                                        aria-hidden
                                      />
                                    ) : null}
                                  </div>
                                  {canPlay ? (
                                    <div className="mt-2 text-[11px] text-crema/60 text-center">
                                      {moves.length === 1 ? 'Doble clic' : 'Arrastra al extremo'}
                                    </div>
                                  ) : (
                                    <div className="mt-2 text-[11px] text-crema/60 text-center">
                                      Sin jugada — pasará automático
                                    </div>
                                  )}
                                </>
                              ) : (
                                <DominoBackSVG size={84} />
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </section>

                  <section className="relative flex-1 flex flex-col min-h-[min(58vh,760px)]">
                    <div className="flex-1 w-full border-y border-crema/5 bg-[#0d3d2a]/55 py-4 md:py-8 px-2 md:px-4 lg:px-8">
                      <p className="text-[10px] md:text-[11px] text-crema/45 text-center mb-3 px-2">
                        Una jugada: doble clic. Varias: arrastra al tapete — mitad izquierda o derecha de la mesa.
                      </p>
                      <div className="relative mx-auto w-full max-w-[min(100%,1800px)] min-h-[min(44vh,520px)]">
                        <BoardHalfDropZones
                          enabled={humanBoardTurn && !loading}
                          onDropTile={(id, s) =>
                            handleBoardDrop(id, s, turnPlayerId === 'local' ? 'local' : 'rival')
                          }
                        />
                        <div className="relative z-0 min-h-[min(44vh,520px)] h-full w-full py-2">
                          <BoardChain chain={state.board.chain} tileSizePx={boardTilePx} />
                        </div>
                      </div>
                    </div>
                    <TableChat gameId={gameId} vsAi={vsAi} />
                  </section>
                </>
              )}

              {/* Tus fichas (tu lado de la mesa) */}
              <section
                className={`flex flex-col items-center border-t border-crema/10 bg-black/20 ${isFourPlayer && teams2v2 ? 'px-2 md:px-4 py-3' : 'px-3 md:px-6 py-5'}`}
              >
                <div className="w-full max-w-6xl flex flex-col items-center gap-2">
                  <h3 className="text-sm font-semibold text-crema tracking-wide uppercase">Tu lado</h3>
                  <div
                    className={`flex flex-wrap justify-center content-center ${isFourPlayer && teams2v2 ? 'gap-2 min-h-[3.5rem]' : 'gap-2 md:gap-3 min-h-[5.5rem]'}`}
                  >
                    {localPlayer?.hand?.map((tile: any) => {
                      const moves = (legalMovesByTileId.get(tile.id) ?? []) as LegalMove[]
                      const isSelectable = moves.length > 0 && turnPlayerId === 'local'
                      const canLeft = isSelectable && moves.some((m) => m.side === 'LEFT')
                      const canRight = isSelectable && moves.some((m) => m.side === 'RIGHT')
                      return (
                        <div
                          key={tile.id}
                          className={[
                            'rounded-2xl border',
                            isFourPlayer && teams2v2 ? 'p-1.5' : 'p-2',
                            isSelectable
                              ? 'border-dorado/40 bg-dorado/10'
                              : 'border-crema/10 bg-black/10',
                            isSelectable && moves.length > 1 ? 'cursor-grab active:cursor-grabbing' : '',
                          ].join(' ')}
                          draggable={Boolean(isSelectable && moves.length > 1)}
                          onDragStart={(e) => {
                            if (!isSelectable || moves.length <= 1) return
                            e.dataTransfer.setData('application/x-domino-tile', tile.id)
                            e.dataTransfer.effectAllowed = 'move'
                          }}
                          onDoubleClick={(e) => {
                            e.preventDefault()
                            if (!isSelectable || moves.length !== 1) return
                            void sendMove(moves[0], 'local')
                          }}
                        >
                          <div className="relative inline-block">
                            <DominoTileSVG left={tile.left} right={tile.right} size={localHandTilePx} />
                            {isSelectable && canLeft ? (
                              <div
                                className="absolute inset-y-0 left-0 w-1/2 rounded-l-[10px] bg-amber-400/30 animate-pulse pointer-events-none"
                                aria-hidden
                              />
                            ) : null}
                            {isSelectable && canRight ? (
                              <div
                                className="absolute inset-y-0 right-0 w-1/2 rounded-r-[10px] bg-emerald-400/30 animate-pulse pointer-events-none"
                                aria-hidden
                              />
                            ) : null}
                          </div>
                          {turnPlayerId === 'local' && moves.length > 0 ? (
                            <div
                              className={`text-crema/60 text-center ${isFourPlayer && teams2v2 ? 'mt-1 text-[10px]' : 'mt-2 text-[11px]'}`}
                            >
                              {moves.length === 1
                                ? 'Doble clic para colocar'
                                : 'Arrastra al tapete (izq. / der.)'}
                            </div>
                          ) : (
                            <div
                              className={`text-crema/60 text-center ${isFourPlayer && teams2v2 ? 'mt-1 text-[10px]' : 'mt-2 text-[11px]'}`}
                            >
                              {turnPlayerId !== 'local'
                                ? 'Esperando…'
                                : 'Sin jugada — pasará automático'}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </section>
            </div>
          </div>

          {state.status === 'FINISHED' ? (
            <div className="rounded-3xl border border-dorado/30 bg-black/30 p-5 text-crema/90">
              <p className="font-semibold text-crema text-lg">Ronda terminada</p>
              {lastWinnerId ? (
                <p className="text-sm mt-2 text-dorado/95 font-medium">
                  {lastWinnerId === 'local'
                    ? '¡Tú te la llevaste! Mano firme y tumba limpia.'
                    : teams2v2 && lastWinnerId === 'rival2'
                      ? '¡Tu equipo se la llevó! (compañera IA).'
                      : vsAi && aiPlayerIds.includes(lastWinnerId)
                        ? 'La IA se quedó con la ronda — na’ má, pa’ la próxima.'
                        : 'El rival amarró la ronda. ¡A rehacer la estrategia, asere!'}
                </p>
              ) : null}
              <p className="text-sm mt-2 text-crema/80">
                {teams2v2 && state.teamScores ? (
                  <>
                    Marcador por equipos: A {state.teamScores.a} — B {state.teamScores.b} (objetivo{' '}
                    {state.pointsToWin ?? 100} pts)
                  </>
                ) : (
                  <>
                    Marcador: tú {localPlayer?.score ?? 0} — {vsAi ? 'IA' : 'rival'}{' '}
                    {rivalPlayer?.score ?? 0} (objetivo {state.pointsToWin ?? 100} pts)
                  </>
                )}
              </p>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h4 className="text-xs uppercase tracking-wide text-crema/55 mb-2">Tus fichas restantes</h4>
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    {localPlayer?.hand?.length ? (
                      localPlayer.hand.map((t: any) => (
                        <DominoTileSVG key={t.id} left={t.left} right={t.right} size={64} />
                      ))
                    ) : (
                      <span className="text-sm text-crema/55">Ninguna — vaciaste o tumbaste limpio.</span>
                    )}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs uppercase tracking-wide text-crema/55 mb-2">
                    {teams2v2 ? 'IA1 — fichas restantes' : vsAi ? 'IA' : 'Rival'} — fichas restantes
                  </h4>
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    {(() => {
                      const opp = teams2v2 ? seat('rival1') : rivalPlayer
                      return opp?.hand?.length ? (
                        opp.hand.map((t: any) => (
                          <DominoTileSVG key={t.id} left={t.left} right={t.right} size={64} />
                        ))
                      ) : (
                        <span className="text-sm text-crema/55">Sin fichas en mano.</span>
                      )
                    })()}
                  </div>
                </div>
              </div>

              <Button
                variant="outline"
                className="mt-6"
                type="button"
                onClick={() => {
                  setGameId(null)
                  setState(null)
                  setTurnPlayerId(null)
                  setLegalMoves([])
                  setLastWinnerId(null)
                  setError(null)
                }}
              >
                Volver a empezar
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </motion.div>
  )
}
