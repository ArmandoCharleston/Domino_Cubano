import http from 'http'
import { Server } from 'socket.io'
import { createApp } from './app'
import { env } from './config/env'
import { registerSocketHandlers } from './socket'

async function main() {
  const app = createApp()

  const server = http.createServer(app)
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN_ARR,
      credentials: true,
    },
  })

  registerSocketHandlers(io)

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      // eslint-disable-next-line no-console
      console.error(
        `[server] El puerto ${env.PORT} ya está en uso. Cierra la otra terminal/Node o cambia PORT en backend/.env`
      )
    } else {
      // eslint-disable-next-line no-console
      console.error('[server]', err)
    }
    process.exit(1)
  })

  server.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] listening on :${env.PORT}`)
  })
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e)
  process.exit(1)
})

