"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const auth_1 = __importDefault(require("./routes/auth"));
const gameLocal_1 = __importDefault(require("./routes/gameLocal"));
const env_1 = require("./config/env");
function createApp() {
    const app = (0, express_1.default)();
    app.use((0, helmet_1.default)());
    app.use(express_1.default.json({ limit: '1mb' }));
    app.use((0, cors_1.default)({
        origin: env_1.env.CORS_ORIGIN_ARR,
        credentials: true,
    }));
    app.get('/api/health', (_req, res) => {
        return res.json({ ok: true });
    });
    app.use('/api/auth', auth_1.default);
    app.use('/api/game/local', gameLocal_1.default);
    return app;
}
