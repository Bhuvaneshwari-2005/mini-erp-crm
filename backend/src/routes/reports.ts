import { Router } from "express";
import { db } from "../db/database";
import { authenticate, authorize, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// GET /reports/revenue - Financial Reports & Revenue Summaries (Admin, Accounts)
router.get("/revenue", authenticate, authorize("Admin", "Accounts"), (req: AuthenticatedRequest, res) => {
  const summary = db.getRevenueSummary();
  return res.json({ data: summary });
});

// GET /reports/audit-logs - Audit Logs (Admin only)
router.get("/audit-logs", authenticate, authorize("Admin"), (req: AuthenticatedRequest, res) => {
  const logs = db.getAuditLogs();
  return res.json({ data: logs });
});

export default router;
