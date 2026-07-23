"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../db/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// GET /reports/revenue - Financial Reports & Revenue Summaries (Admin, Accounts)
router.get("/revenue", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Accounts"), (req, res) => {
    const summary = database_1.db.getRevenueSummary();
    return res.json({ data: summary });
});
// GET /reports/audit-logs - Audit Logs (Admin only)
router.get("/audit-logs", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const logs = database_1.db.getAuditLogs();
    return res.json({ data: logs });
});
exports.default = router;
