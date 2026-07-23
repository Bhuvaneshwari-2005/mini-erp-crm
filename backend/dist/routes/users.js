"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const database_1 = require("../db/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const createUserSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    username: zod_1.z.string().min(3),
    password: zod_1.z.string().min(6),
    role: zod_1.z.enum(["Admin", "Sales", "Warehouse", "Accounts"]),
});
const updateRoleSchema = zod_1.z.object({
    role: zod_1.z.enum(["Admin", "Sales", "Warehouse", "Accounts"]),
});
// GET /users - List all users (Admin only)
router.get("/", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const users = database_1.db.getUsers();
    return res.json({ data: users });
});
// POST /users - Create new user with role assignment (Admin only)
router.post("/", auth_1.authenticate, (0, auth_1.authorize)("Admin"), async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const { name, username, password, role } = parsed.data;
    const existing = database_1.db.findUserByUsername(username);
    if (existing) {
        return res.status(400).json({ message: `Username '${username}' is already taken` });
    }
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    const newUser = {
        id: `user-${Date.now()}`,
        name,
        username,
        passwordHash,
        role: role,
    };
    const created = database_1.db.addUser(newUser);
    database_1.db.addAuditLog({
        action: "USER_CREATED",
        performedBy: req.user?.username || "admin",
        userRole: req.user?.role || "Admin",
        details: `Created new user '${username}' with role '${role}'`,
    });
    return res.status(201).json({ message: "User created successfully", data: created });
});
// PUT /users/:id/role - Update user role (Admin only)
router.put("/:id/role", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const id = req.params.id;
    const parsed = updateRoleSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const user = database_1.db.findUserById(id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    const updated = database_1.db.updateUserRole(id, parsed.data.role);
    database_1.db.addAuditLog({
        action: "USER_ROLE_UPDATED",
        performedBy: req.user?.username || "admin",
        userRole: req.user?.role || "Admin",
        details: `Updated role for user '${user.username}' to '${parsed.data.role}'`,
    });
    return res.json({ message: "User role updated successfully", data: updated });
});
// DELETE /users/:id - Delete user (Admin only)
router.delete("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const id = req.params.id;
    const user = database_1.db.findUserById(id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    if (user.username === "admin") {
        return res.status(400).json({ message: "Cannot delete master admin user account" });
    }
    const deleted = database_1.db.deleteUser(id);
    database_1.db.addAuditLog({
        action: "USER_DELETED",
        performedBy: req.user?.username || "admin",
        userRole: req.user?.role || "Admin",
        details: `Deleted user account '${user.username}'`,
    });
    return res.json({ message: "User deleted successfully", data: deleted });
});
exports.default = router;
