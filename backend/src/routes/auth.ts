import type { Request, Response } from 'express'
import express from 'express'
import bcrypt from 'bcrypt'
import { sign } from 'jsonwebtoken'
import { env } from '../config/env'
import { UserRepository } from '../repositories/userRepository'
import { requireAuth } from '../middleware/auth'

const router = express.Router()
const users = new UserRepository()

function toPublicUser(user: {
  id: string
  fullName: string | null
  username: string
  email: string
  avatar: string | null
  xp: number
  level: number
  createdAt: Date
}) {
  return {
    id: user.id,
    fullName: user.fullName ?? undefined,
    username: user.username,
    email: user.email,
    avatar: user.avatar ?? undefined,
    xp: user.xp,
    level: user.level,
    createdAt: user.createdAt,
  }
}

router.post('/register', async (req: Request, res: Response) => {
  const { fullName, username, email, password } = req.body ?? {}

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Faltan campos requeridos' })
  }

  const existingByEmail = await users.findByEmail(email)
  if (existingByEmail) {
    return res.status(409).json({ message: 'Correo ya registrado' })
  }

  const existingByUsername = await users.findByUsername(username)
  if (existingByUsername) {
    return res.status(409).json({ message: 'Usuario ya registrado' })
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await users.createUser({
    fullName: fullName ?? null,
    username,
    email,
    passwordHash,
    avatar: null,
  })

  const token = sign({ sub: user.id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  })

  return res.json({ token, user: toPublicUser(user) })
})

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {}

  if (!email || !password) {
    return res.status(400).json({ message: 'Faltan campos requeridos' })
  }

  const user = await users.findByEmail(email)
  if (!user) {
    return res.status(401).json({ message: 'Credenciales inválidas' })
  }

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    return res.status(401).json({ message: 'Credenciales inválidas' })
  }

  const token = sign({ sub: user.id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  })

  return res.json({ token, user: toPublicUser(user) })
})

router.get('/me', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user?.userId
  if (!userId) return res.status(401).json({ message: 'Unauthorized' })

  const user = await users.findById(userId)
  if (!user) return res.status(404).json({ message: 'Not found' })
  return res.json({ user: toPublicUser(user) })
})

export default router

