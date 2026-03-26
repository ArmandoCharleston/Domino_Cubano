"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCapicuaPlacement = isCapicuaPlacement;
exports.getLegalMoves = getLegalMoves;
exports.startRound = startRound;
exports.passTurn = passTurn;
exports.applyMove = applyMove;
exports.pickAiMove = pickAiMove;
exports.getCurrentTurnPlayerId = getCurrentTurnPlayerId;
const deck_1 = require("./deck");
function pipsSum(tile) {
    return (tile.left + tile.right);
}
function cloneBoard(board) {
    return {
        leftEnd: board.leftEnd,
        rightEnd: board.rightEnd,
        chain: board.chain.map((p) => ({ ...p })),
    };
}
function computeLegalMovesForHand(params) {
    const { hand, leftEnd, rightEnd } = params;
    if (leftEnd === undefined || rightEnd === undefined) {
        return hand.map((tile) => ({
            tileId: tile.id,
            side: 'RIGHT',
            orientation: 'normal',
        }));
    }
    const moves = [];
    for (const tile of hand) {
        if (tile.right === leftEnd) {
            moves.push({ tileId: tile.id, side: 'LEFT', orientation: 'normal' });
        }
        if (tile.left === leftEnd) {
            moves.push({ tileId: tile.id, side: 'LEFT', orientation: 'flipped' });
        }
        if (tile.left === rightEnd) {
            moves.push({ tileId: tile.id, side: 'RIGHT', orientation: 'normal' });
        }
        if (tile.right === rightEnd) {
            moves.push({ tileId: tile.id, side: 'RIGHT', orientation: 'flipped' });
        }
    }
    const uniq = new Map();
    for (const m of moves) {
        uniq.set(`${m.tileId}:${m.side}:${m.orientation}`, m);
    }
    return [...uniq.values()];
}
/** Capicúa: la misma ficha puede colocarse por el extremo izquierdo o derecho. */
function isCapicuaPlacement(legalForTile) {
    const hasLeft = legalForTile.some((m) => m.side === 'LEFT');
    const hasRight = legalForTile.some((m) => m.side === 'RIGHT');
    return hasLeft && hasRight;
}
function getLegalMoves(state, playerId) {
    const player = state.players.find((p) => p.id === playerId);
    if (!player)
        return [];
    return computeLegalMovesForHand({
        hand: player.hand,
        leftEnd: state.board.leftEnd,
        rightEnd: state.board.rightEnd,
    });
}
function startRound(params) {
    const { playerIds, dominoType, winCondition, pointsToWin } = params;
    const { hands, monte } = (0, deck_1.deal)(dominoType, playerIds.length, playerIds);
    const players = playerIds.map((id) => ({
        id,
        hand: hands[id],
        score: 0,
    }));
    const isDouble = (t) => t.left === t.right;
    const chooseStartingTile = (hand) => {
        const doubles = hand.filter(isDouble);
        if (doubles.length > 0) {
            return doubles.reduce((acc, cur) => (cur.left > acc.left ? cur : acc));
        }
        return hand.reduce((acc, cur) => (pipsSum(cur) > pipsSum(acc) ? cur : acc));
    };
    let startingIndex = 0;
    for (let i = 0; i < players.length; i++) {
        const hand = players[i].hand;
        const tile = chooseStartingTile(hand);
        if (i === 0) {
            startingIndex = 0;
        }
        else {
            const currentBest = chooseStartingTile(players[startingIndex].hand);
            const currentIsDouble = isDouble(currentBest);
            const candidateIsDouble = isDouble(tile);
            const better = candidateIsDouble && (!currentIsDouble || tile.left > currentBest.left)
                ? true
                : !candidateIsDouble && !currentIsDouble && pipsSum(tile) > pipsSum(currentBest);
            if (better)
                startingIndex = i;
        }
    }
    const startingPlayer = players[startingIndex];
    const startingTile = chooseStartingTile(startingPlayer.hand);
    startingPlayer.hand = startingPlayer.hand.filter((t) => t.id !== startingTile.id);
    const board = {
        leftEnd: startingTile.left,
        rightEnd: startingTile.right,
        chain: [
            {
                tile: startingTile,
                orientation: 'normal',
                placedAt: Date.now(),
            },
        ],
    };
    return {
        status: 'ACTIVE',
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
    };
}
function scoreHandSum(hand) {
    return hand.reduce((sum, t) => sum + pipsSum(t), 0);
}
function advanceTurn(state) {
    const nextIndex = (state.turnIndex + 1) % state.players.length;
    return { ...state, turnIndex: nextIndex };
}
function finishTranque(state) {
    const handSums = state.players.map((p) => ({
        id: p.id,
        sum: scoreHandSum(p.hand),
    }));
    const minSum = Math.min(...handSums.map((h) => h.sum));
    const winners = handSums.filter((h) => h.sum === minSum);
    const winnerId = winners[0]?.id ?? state.players[0].id;
    const scoreDelta = {};
    for (const p of state.players)
        scoreDelta[p.id] = 0;
    const losersPoints = state.players
        .filter((p) => p.id !== winnerId)
        .reduce((sum, p) => sum + scoreHandSum(p.hand), 0);
    scoreDelta[winnerId] = losersPoints;
    const nextState = {
        ...state,
        status: 'FINISHED',
        finishedByBlock: true,
        consecutivePasses: 0,
        players: state.players.map((p) => ({
            ...p,
            score: p.score + (scoreDelta[p.id] ?? 0),
        })),
    };
    const events = [{ type: 'BLOCKED_TRANQUE', winnerId }];
    return { kind: 'FINISHED', winnerId, scoreDelta, state: nextState, events };
}
function passTurn(state, playerId) {
    if (state.status !== 'ACTIVE') {
        return { kind: 'CONTINUE', state };
    }
    const currentPlayerId = state.players[state.turnIndex]?.id;
    if (playerId !== currentPlayerId) {
        return { kind: 'CONTINUE', state };
    }
    const legal = getLegalMoves(state, playerId);
    if (legal.length > 0) {
        return { kind: 'CONTINUE', state };
    }
    const passEvent = { type: 'PASS', playerId };
    const nextPasses = state.consecutivePasses + 1;
    let advanced = {
        ...state,
        consecutivePasses: nextPasses,
    };
    advanced = advanceTurn(advanced);
    if (nextPasses >= state.players.length) {
        return finishTranque({ ...advanced, consecutivePasses: 0 });
    }
    return {
        kind: 'CONTINUE',
        state: advanced,
        events: [passEvent],
    };
}
function applyMove(state, params) {
    if (state.status !== 'ACTIVE') {
        return { kind: 'CONTINUE', state };
    }
    const currentPlayerId = state.players[state.turnIndex]?.id;
    if (params.playerId !== currentPlayerId) {
        return { kind: 'CONTINUE', state };
    }
    const playerIndex = state.players.findIndex((p) => p.id === params.playerId);
    if (playerIndex < 0) {
        return { kind: 'CONTINUE', state };
    }
    const legalMoves = getLegalMoves(state, params.playerId);
    const isLegal = legalMoves.some((m) => m.tileId === params.move.tileId &&
        m.side === params.move.side &&
        m.orientation === params.move.orientation);
    if (!isLegal) {
        return { kind: 'CONTINUE', state };
    }
    const legalForSameTile = legalMoves.filter((m) => m.tileId === params.move.tileId);
    const moveIsCapicua = isCapicuaPlacement(legalForSameTile);
    const tile = state.players[playerIndex].hand.find((t) => t.id === params.move.tileId);
    if (!tile)
        return { kind: 'CONTINUE', state };
    const nextState = {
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
    };
    nextState.players[playerIndex].hand = nextState.players[playerIndex].hand.filter((t) => t.id !== params.move.tileId);
    const board = nextState.board;
    const side = params.move.side;
    const orientation = params.move.orientation;
    if (board.leftEnd === undefined || board.rightEnd === undefined || board.chain.length === 0) {
        board.leftEnd = orientation === 'normal' ? tile.left : tile.right;
        board.rightEnd = orientation === 'normal' ? tile.right : tile.left;
        board.chain.push({
            tile,
            orientation,
            placedAt: Date.now(),
        });
    }
    else if (side === 'LEFT') {
        if (orientation === 'normal') {
            board.leftEnd = tile.left;
        }
        else {
            board.leftEnd = tile.right;
        }
        board.chain.unshift({
            tile,
            orientation,
            placedAt: Date.now(),
        });
    }
    else {
        if (orientation === 'normal') {
            board.rightEnd = tile.right;
        }
        else {
            board.rightEnd = tile.left;
        }
        board.chain.push({
            tile,
            orientation,
            placedAt: Date.now(),
        });
    }
    if (nextState.players[playerIndex].hand.length === 0) {
        const winnerId = nextState.players[playerIndex].id;
        const scoreDelta = {};
        const basePoints = nextState.players
            .filter((p) => p.id !== winnerId)
            .reduce((sum, p) => sum + scoreHandSum(p.hand), 0);
        const multiplier = moveIsCapicua ? 2 : 1;
        scoreDelta[winnerId] = basePoints * multiplier;
        for (const p of nextState.players) {
            if (p.id !== winnerId)
                scoreDelta[p.id] = 0;
        }
        const finished = {
            ...nextState,
            status: 'FINISHED',
            players: nextState.players.map((p) => ({
                ...p,
                score: p.score + (scoreDelta[p.id] ?? 0),
            })),
        };
        /** Capicúa: solo cuando se gana la ronda con la última ficha (encaje en ambos extremos). */
        const events = moveIsCapicua
            ? [{ type: 'CAPICUA', playerId: params.playerId, tileId: tile.id }]
            : [];
        return { kind: 'FINISHED', winnerId, scoreDelta, state: finished, events };
    }
    let advanced = advanceTurn(nextState);
    if (advanced.winCondition === 'POINTS') {
        const reached = advanced.players.find((p) => p.score >= advanced.pointsToWin);
        if (reached) {
            advanced = { ...advanced, status: 'FINISHED' };
            return {
                kind: 'FINISHED',
                winnerId: reached.id,
                scoreDelta: {},
                state: advanced,
                events: [],
            };
        }
    }
    return {
        kind: 'CONTINUE',
        state: advanced,
        events: [],
    };
}
/** IA simple: primera jugada legal; si no hay, pasar (el caller debe llamar passTurn). */
function pickAiMove(state, aiPlayerId) {
    const moves = getLegalMoves(state, aiPlayerId);
    if (moves.length === 0)
        return null;
    return moves[0];
}
function getCurrentTurnPlayerId(state) {
    return state.players[state.turnIndex]?.id;
}
