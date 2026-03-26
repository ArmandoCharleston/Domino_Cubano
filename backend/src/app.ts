import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import authRoutes from './routes/auth'
import gameLocalRoutes from './routes/gameLocal'
import { env } from './config/env'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(express.json({ limit: '1mb' }))

  app.use(
    cors({
      origin: env.CORS_ORIGIN_ARR,
      credentials: true,
    })
  )

  app.get('/api/health', (_req, res) => {
    return res.json({ ok: true })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/game/local', gameLocalRoutes)

  return app
}

