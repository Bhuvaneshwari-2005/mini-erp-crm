import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db/database";
import { authenticate, authorize, AuthenticatedRequest } from "../middleware/auth";
import { Role } from "../types";

const router = Router();

const createUserSchema = z.object({
  name: z.string().min(2),
  username: z.string().min(3),
  password: z.string().min(6),
  role: z.enum(["Admin", "Sales", "Warehouse", "Accounts"]),
});

const updateRoleSchema = z.object({
  role: z.enum(["Admin", "Sales", "Warehouse", "Accounts"]),
});

// GET /users - List all users (Admin only)
router.get("/", authenticate, authorize("Admin"), (req: AuthenticatedRequest, res) => {
  const users = db.getUsers();
  return res.json({ data: users });
});

// POST /users - Create new user with role assignment (Admin only)
router.post("/", authenticate, authorize("Admin"), async (req: AuthenticatedRequest, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const { name, username, password, role } = parsed.data;

  const existing = db.findUserByUsername(username);
  if (existing) {
    return res.status(400).json({ message: `Username '${username}' is already taken` });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: `user-${Date.now()}`,
    name,
    username,
    passwordHash,
    role: role as Role,
  };

  const created = db.addUser(newUser);

  db.addAuditLog({
    action: "USER_CREATED",
    performedBy: req.user?.username || "admin",
    userRole: req.user?.role || "Admin",
    details: `Created new user '${username}' with role '${role}'`,
  });

  return res.status(201).json({ message: "User created successfully", data: created });
});

// PUT /users/:id/role - Update user role (Admin only)
router.put("/:id/role", authenticate, authorize("Admin"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const parsed = updateRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const user = db.findUserById(id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const updated = db.updateUserRole(id, parsed.data.role as Role);

  db.addAuditLog({
    action: "USER_ROLE_UPDATED",
    performedBy: req.user?.username || "admin",
    userRole: req.user?.role || "Admin",
    details: `Updated role for user '${user.username}' to '${parsed.data.role}'`,
  });

  return res.json({ message: "User role updated successfully", data: updated });
});

// DELETE /users/:id - Delete user (Admin only)
router.delete("/:id", authenticate, authorize("Admin"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const user = db.findUserById(id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.username === "admin") {
    return res.status(400).json({ message: "Cannot delete master admin user account" });
  }

  const deleted = db.deleteUser(id);

  db.addAuditLog({
    action: "USER_DELETED",
    performedBy: req.user?.username || "admin",
    userRole: req.user?.role || "Admin",
    details: `Deleted user account '${user.username}'`,
  });

  return res.json({ message: "User deleted successfully", data: deleted });
});

export default router;
