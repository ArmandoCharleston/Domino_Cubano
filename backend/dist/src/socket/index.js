"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSocketHandlers = registerSocketHandlers;
function registerSocketHandlers(io) {
    io.on('connection', (socket) => {
        // Fase 1: handshake básico
        socket.emit('server:hello', { ok: true });
        socket.on('lobby:join', (payload) => {
            if (!payload?.roomCode)
                return;
            socket.join(payload.roomCode);
            socket.to(payload.roomCode).emit('lobby:user-joined', {
                socketId: socket.id,
            });
        });
        socket.on('lobby:chat', (payload) => {
            if (!payload?.roomCode || !payload?.message)
                return;
            io.to(payload.roomCode).emit('lobby:chat', {
                socketId: socket.id,
                message: payload.message,
                ts: Date.now(),
            });
        });
    });
}
