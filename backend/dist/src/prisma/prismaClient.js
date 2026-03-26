"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("../../generated/prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const env_1 = require("../config/env");
// Prisma 7's "datasource url in schema" is deprecated. When DB is reachable,
// you should pass the proper adapter here (e.g. PrismaPg) for runtime DB access.
exports.prisma = new client_1.PrismaClient({
    adapter: new adapter_pg_1.PrismaPg({ connectionString: env_1.env.DATABASE_URL }),
});
