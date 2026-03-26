"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const app_1 = require("./app");
const env_1 = require("./config/env");
const socket_1 = require("./socket");
async function main() {
    const app = (0, app_1.createApp)();
    const server = http_1.default.createServer(app);
    const io = new socket_io_1.Server(server, {
        cors: {
            origin: env_1.env.CORS_ORIGIN_ARR,
            credentials: true,
        },
    });
    (0, socket_1.registerSocketHandlers)(io);
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            // eslint-disable-next-line no-console
            console.error(`[server] El puerto ${env_1.env.PORT} ya está en uso. Cierra la otra terminal/Node o cambia PORT en backend/.env`);
        }
        else {
            // eslint-disable-next-line no-console
            console.error('[server]', err);
        }
        process.exit(1);
    });
    server.listen(env_1.env.PORT, () => {
        // eslint-disable-next-line no-console
        console.log(`[server] listening on :${env_1.env.PORT}`);
    });
}
main().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
});
