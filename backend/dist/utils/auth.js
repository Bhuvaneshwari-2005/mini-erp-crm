"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.createToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const secret = process.env.JWT_SECRET || "mini-erp-dev-secret";
const createToken = (user) => jsonwebtoken_1.default.sign({
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
}, secret, {
    expiresIn: "8h",
});
exports.createToken = createToken;
const verifyToken = (token) => jsonwebtoken_1.default.verify(token, secret);
exports.verifyToken = verifyToken;
