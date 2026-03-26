import { PrismaClient } from '../../generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../config/env'

// Prisma 7's "datasource url in schema" is deprecated. When DB is reachable,
// you should pass the proper adapter here (e.g. PrismaPg) for runtime DB access.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
} as any)

