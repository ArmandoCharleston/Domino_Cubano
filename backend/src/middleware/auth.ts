import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string
      }
    }
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const token = header.slice('Bearer '.length)
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string }
    if (!payload.sub) {
      return res.status(401).json({ message: 'Unauthorized' })
    }
    req.user = { userId: payload.sub }
    return next()
  } catch {
    return res.status(401).json({ message: 'Unauthorized' })
  }
}

