"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = require("jsonwebtoken");
const env_1 = require("../config/env");
const userRepository_1 = require("../repositories/userRepository");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
const users = new userRepository_1.UserRepository();
function toPublicUser(user) {
    return {
        id: user.id,
        fullName: user.fullName ?? undefined,
        username: user.username,
        email: user.email,
        avatar: user.avatar ?? undefined,
        xp: user.xp,
        level: user.level,
        createdAt: user.createdAt,
    };
}
router.post('/register', async (req, res) => {
    const { fullName, username, email, password } = req.body ?? {};
    if (!username || !email || !password) {
        return res.status(400).json({ message: 'Faltan campos requeridos' });
    }
    const existingByEmail = await users.findByEmail(email);
    if (existingByEmail) {
        return res.status(409).json({ message: 'Correo ya registrado' });
    }
    const existingByUsername = await users.findByUsername(username);
    if (existingByUsername) {
        return res.status(409).json({ message: 'Usuario ya registrado' });
    }
    const passwordHash = await bcrypt_1.default.hash(password, 12);
    const user = await users.createUser({
        fullName: fullName ?? null,
        username,
        email,
        passwordHash,
        avatar: null,
    });
    const token = (0, jsonwebtoken_1.sign)({ sub: user.id }, env_1.env.JWT_SECRET, {
        expiresIn: env_1.env.JWT_EXPIRES_IN,
    });
    return res.json({ token, user: toPublicUser(user) });
});
router.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
        return res.status(400).json({ message: 'Faltan campos requeridos' });
    }
    const user = await users.findByEmail(email);
    if (!user) {
        return res.status(401).json({ message: 'Credenciales inválidas' });
    }
    const ok = await bcrypt_1.default.compare(password, user.passwordHash);
    if (!ok) {
        return res.status(401).json({ message: 'Credenciales inválidas' });
    }
    const token = (0, jsonwebtoken_1.sign)({ sub: user.id }, env_1.env.JWT_SECRET, {
        expiresIn: env_1.env.JWT_EXPIRES_IN,
    });
    return res.json({ token, user: toPublicUser(user) });
});
router.get('/me', auth_1.requireAuth, async (req, res) => {
    const userId = req.user?.userId;
    if (!userId)
        return res.status(401).json({ message: 'Unauthorized' });
    const user = await users.findById(userId);
    if (!user)
        return res.status(404).json({ message: 'Not found' });
    return res.json({ user: toPublicUser(user) });
});
exports.default = router;
