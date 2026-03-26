"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const node_crypto_1 = require("node:crypto");
const engine_1 = require("../gameEngine/engine");
const router = express_1.default.Router();
const sessions = new Map();
const sessionVsAi = new Map();
const playerIdsByCount = {
    2: ['local', 'rival'],
    3: ['local', 'rival1', 'rival2'],
    4: ['local', 'rival1', 'rival2', 'rival3'],
};
function aiPlayerIdForSession(count) {
    return count === 2 ? 'rival' : 'rival1';
}
router.post('/start', (req, res) => {
    const payload = req.body;
    if (!payload)
        return res.status(400).json({ message: 'Invalid payload' });
    const { playerCount, dominoType, winCondition, pointsToWin, vsAi } = payload;
    const ids = playerIdsByCount[playerCount];
    if (!ids)
        return res.status(400).json({ message: 'Unsupported playerCount' });
    const state = (0, engine_1.startRound)({
        playerIds: ids,
        dominoType,
        winCondition,
        pointsToWin,
    });
    const gameId = (0, node_crypto_1.randomUUID)();
    sessions.set(gameId, state);
    sessionVsAi.set(gameId, Boolean(vsAi));
    const turnPlayerId = (0, engine_1.getCurrentTurnPlayerId)(state);
    return res.json({
        gameId,
        vsAi: Boolean(vsAi),
        aiPlayerId: vsAi ? aiPlayerIdForSession(playerCount) : undefined,
        state,
        turnPlayerId,
        legalMoves: (0, engine_1.getLegalMoves)(state, turnPlayerId),
        events: [],
    });
});
router.post('/move', (req, res) => {
    const { gameId, playerId, move } = req.body;
    const state = sessions.get(gameId);
    if (!state)
        return res.status(404).json({ message: 'Game not found' });
    const result = (0, engine_1.applyMove)(state, { playerId, move });
    sessions.set(gameId, result.state);
    const turnPlayerId = (0, engine_1.getCurrentTurnPlayerId)(result.state);
    return res.json({
        resultKind: result.kind,
        winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
        scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
        state: result.state,
        turnPlayerId,
        legalMoves: (0, engine_1.getLegalMoves)(result.state, turnPlayerId ?? ''),
        events: result.events ?? [],
    });
});
router.post('/pass', (req, res) => {
    const { gameId, playerId } = req.body;
    const state = sessions.get(gameId);
    if (!state)
        return res.status(404).json({ message: 'Game not found' });
    const result = (0, engine_1.passTurn)(state, playerId);
    sessions.set(gameId, result.state);
    const turnPlayerId = (0, engine_1.getCurrentTurnPlayerId)(result.state);
    return res.json({
        resultKind: result.kind,
        winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
        scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
        state: result.state,
        turnPlayerId,
        legalMoves: (0, engine_1.getLegalMoves)(result.state, turnPlayerId ?? ''),
        events: result.events ?? [],
    });
});
/** Un turno de la IA: juega una ficha o pasa. */
router.post('/ai-step', (req, res) => {
    const { gameId, aiPlayerId } = req.body;
    const state = sessions.get(gameId);
    if (!state)
        return res.status(404).json({ message: 'Game not found' });
    const vsAi = sessionVsAi.get(gameId);
    if (!vsAi)
        return res.status(400).json({ message: 'This session is not vs AI' });
    const pid = aiPlayerId ?? 'rival';
    const current = (0, engine_1.getCurrentTurnPlayerId)(state);
    if (state.status !== 'ACTIVE' || current !== pid) {
        return res.json({
            skipped: true,
            state,
            turnPlayerId: current,
            legalMoves: (0, engine_1.getLegalMoves)(state, current ?? ''),
            events: [],
        });
    }
    const move = (0, engine_1.pickAiMove)(state, pid);
    if (move) {
        const result = (0, engine_1.applyMove)(state, { playerId: pid, move });
        sessions.set(gameId, result.state);
        const turnPlayerId = (0, engine_1.getCurrentTurnPlayerId)(result.state);
        return res.json({
            skipped: false,
            resultKind: result.kind,
            winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
            scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
            state: result.state,
            turnPlayerId,
            legalMoves: (0, engine_1.getLegalMoves)(result.state, turnPlayerId ?? ''),
            events: result.events ?? [],
        });
    }
    const result = (0, engine_1.passTurn)(state, pid);
    sessions.set(gameId, result.state);
    const turnPlayerId = (0, engine_1.getCurrentTurnPlayerId)(result.state);
    return res.json({
        skipped: false,
        resultKind: result.kind,
        winnerId: result.kind === 'FINISHED' ? result.winnerId : undefined,
        scoreDelta: result.kind === 'FINISHED' ? result.scoreDelta : undefined,
        state: result.state,
        turnPlayerId,
        legalMoves: (0, engine_1.getLegalMoves)(result.state, turnPlayerId ?? ''),
        events: result.events ?? [],
    });
});
exports.default = router;
