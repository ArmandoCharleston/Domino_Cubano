"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const prismaClient_1 = require("../prisma/prismaClient");
class UserRepository {
    async findById(id) {
        return prismaClient_1.prisma.user.findUnique({ where: { id } });
    }
    async findByEmail(email) {
        return prismaClient_1.prisma.user.findUnique({ where: { email } });
    }
    async findByUsername(username) {
        return prismaClient_1.prisma.user.findUnique({ where: { username } });
    }
    async createUser(input) {
        return prismaClient_1.prisma.user.create({
            data: {
                fullName: input.fullName ?? undefined,
                username: input.username,
                email: input.email,
                passwordHash: input.passwordHash,
                avatar: input.avatar ?? undefined,
            },
        });
    }
}
exports.UserRepository = UserRepository;
