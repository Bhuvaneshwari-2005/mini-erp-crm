"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.authenticate = void 0;
const auth_1 = require("../utils/auth");
const authenticate = (req, res, next) => {
    let tokenStr = "";
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        tokenStr = authHeader.replace("Bearer ", "");
    }
    else if (req.query.token && typeof req.query.token === "string") {
        tokenStr = req.query.token;
    }
    if (!tokenStr) {
        return res.status(401).json({ message: "Missing or invalid authorization token" });
    }
    try {
        req.user = (0, auth_1.verifyToken)(tokenStr);
        next();
    }
    catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};
exports.authenticate = authenticate;
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Authentication required" });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Forbidden: You do not have permission to access this resource as '${req.user.role}'`,
                requiredRoles: allowedRoles,
                userRole: req.user.role,
            });
        }
        next();
    };
};
exports.authorize = authorize;
