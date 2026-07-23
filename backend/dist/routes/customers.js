"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const database_1 = require("../db/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const customerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    mobile: zod_1.z.string().min(8),
    email: zod_1.z.string().email(),
    businessName: zod_1.z.string().min(2),
    gstNumber: zod_1.z.string().optional(),
    customerType: zod_1.z.enum(["Retail", "Wholesale", "Distributor"]),
    address: zod_1.z.string().min(4),
    status: zod_1.z.enum(["Lead", "Active", "Inactive"]),
    followUpDate: zod_1.z.string().min(1),
    notes: zod_1.z.string().min(1),
});
const followUpSchema = zod_1.z.object({
    note: zod_1.z.string().min(2),
});
// GET /customers - Admin, Sales, Accounts can view customers (Warehouse -> 403)
router.get("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Accounts"), (req, res) => {
    const search = req.query.search?.toLowerCase() || "";
    const status = req.query.status || "";
    const allCustomers = database_1.db.getCustomers();
    const filtered = allCustomers.filter((customer) => {
        const matchesSearch = !search ||
            [customer.name, customer.mobile, customer.email, customer.businessName].join(" ").toLowerCase().includes(search);
        const matchesStatus = !status || customer.status === status;
        return matchesSearch && matchesStatus;
    });
    res.json({ data: filtered, meta: { total: filtered.length } });
});
// POST /customers - Admin, Sales can create customers (Accounts, Warehouse -> 403)
router.post("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales"), (req, res) => {
    const parsed = customerSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const customer = {
        id: `cust-${Date.now()}`,
        createdAt: new Date().toISOString(),
        followUpHistory: [],
        ...parsed.data,
    };
    database_1.db.addCustomer(customer);
    database_1.db.addAuditLog({
        action: "CUSTOMER_CREATED",
        performedBy: req.user?.username || "sales",
        userRole: req.user?.role || "Sales",
        details: `Created customer '${customer.name}' (${customer.businessName})`,
    });
    return res.status(201).json({ message: "Customer created", data: customer });
});
// GET /customers/:id - Admin, Sales, Accounts (Warehouse -> 403)
router.get("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Accounts"), (req, res) => {
    const id = req.params.id;
    const customer = database_1.db.findCustomerById(id);
    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }
    return res.json({ data: customer });
});
// PUT /customers/:id - Admin, Sales (Accounts, Warehouse -> 403)
router.put("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findCustomerById(id);
    if (!existing) {
        return res.status(404).json({ message: "Customer not found" });
    }
    const parsed = customerSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const updated = database_1.db.updateCustomer(id, parsed.data);
    database_1.db.addAuditLog({
        action: "CUSTOMER_UPDATED",
        performedBy: req.user?.username || "sales",
        userRole: req.user?.role || "Sales",
        details: `Updated details for customer '${existing.name}'`,
    });
    return res.json({ message: "Customer updated", data: updated });
});
// DELETE /customers/:id - Admin only
router.delete("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findCustomerById(id);
    if (!existing) {
        return res.status(404).json({ message: "Customer not found" });
    }
    const deleted = database_1.db.deleteCustomer(id);
    database_1.db.addAuditLog({
        action: "CUSTOMER_DELETED",
        performedBy: req.user?.username || "admin",
        userRole: req.user?.role || "Admin",
        details: `Deleted customer record '${existing.name}'`,
    });
    return res.json({ message: "Customer deleted successfully", data: deleted });
});
// POST /customers/:id/follow-up - Admin, Sales (Accounts, Warehouse -> 403)
router.post("/:id/follow-up", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales"), (req, res) => {
    const id = req.params.id;
    const customer = database_1.db.findCustomerById(id);
    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }
    const parsed = followUpSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const note = {
        id: `follow-${Date.now()}`,
        note: parsed.data.note,
        createdBy: req.user?.username || "Sales",
        createdAt: new Date().toISOString(),
    };
    const updatedHistory = [note, ...(customer.followUpHistory || [])];
    const updatedCustomer = database_1.db.updateCustomer(id, { followUpHistory: updatedHistory });
    database_1.db.addAuditLog({
        action: "CUSTOMER_FOLLOWUP_ADDED",
        performedBy: req.user?.username || "sales",
        userRole: req.user?.role || "Sales",
        details: `Added follow-up note for customer '${customer.name}'`,
    });
    return res.status(201).json({ message: "Follow-up note added", data: note, customer: updatedCustomer });
});
exports.default = router;
