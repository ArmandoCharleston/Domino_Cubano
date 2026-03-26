import type { Server, Socket } from 'socket.io'

type LobbyJoinPayload = {
  roomCode: string
  username?: string
}

export function registerSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    // Fase 1: handshake básico
    socket.emit('server:hello', { ok: true })

    socket.on('lobby:join', (payload: LobbyJoinPayload) => {
      if (!payload?.roomCode) return
      socket.join(payload.roomCode)
      socket.to(payload.roomCode).emit('lobby:user-joined', {
        socketId: socket.id,
      })
    })

    socket.on('lobby:chat', (payload: { roomCode: string; message: string }) => {
      if (!payload?.roomCode || !payload?.message) return
      io.to(payload.roomCode).emit('lobby:chat', {
        socketId: socket.id,
        message: payload.message,
        ts: Date.now(),
      })
    })
  })
}

