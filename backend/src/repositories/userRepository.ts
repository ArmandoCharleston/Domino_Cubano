import { prisma } from '../prisma/prismaClient'
import type { UserModel } from '../../generated/prisma/models'

export class UserRepository {
  async findById(id: string) {
    return prisma.user.findUnique({ where: { id } })
  }

  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } })
  }

  async findByUsername(username: string) {
    return prisma.user.findUnique({ where: { username } })
  }

  async createUser(input: {
    fullName?: string | null
    username: string
    email: string
    passwordHash: string
    avatar?: string | null
  }): Promise<UserModel> {
    return prisma.user.create({
      data: {
        fullName: input.fullName ?? undefined,
        username: input.username,
        email: input.email,
        passwordHash: input.passwordHash,
        avatar: input.avatar ?? undefined,
      },
    })
  }
}

