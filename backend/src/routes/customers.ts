import { Router } from "express";
import { z } from "zod";
import { db } from "../db/database";
import { authorize, authenticate, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const customerSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(8),
  email: z.string().email(),
  businessName: z.string().min(2),
  gstNumber: z.string().optional(),
  customerType: z.enum(["Retail", "Wholesale", "Distributor"]),
  address: z.string().min(4),
  status: z.enum(["Lead", "Active", "Inactive"]),
  followUpDate: z.string().min(1),
  notes: z.string().min(1),
});

const followUpSchema = z.object({
  note: z.string().min(2),
});

// GET /customers - Admin, Sales, Accounts can view customers (Warehouse -> 403)
router.get("/", authenticate, authorize("Admin", "Sales", "Accounts"), (req, res) => {
  const search = (req.query.search as string | undefined)?.toLowerCase() || "";
  const status = (req.query.status as string | undefined) || "";

  const allCustomers = db.getCustomers();
  const filtered = allCustomers.filter((customer) => {
    const matchesSearch =
      !search ||
      [customer.name, customer.mobile, customer.email, customer.businessName].join(" ").toLowerCase().includes(search);
    const matchesStatus = !status || customer.status === status;
    return matchesSearch && matchesStatus;
  });

  res.json({ data: filtered, meta: { total: filtered.length } });
});

// POST /customers - Admin, Sales can create customers (Accounts, Warehouse -> 403)
router.post("/", authenticate, authorize("Admin", "Sales"), (req: AuthenticatedRequest, res) => {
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

  db.addCustomer(customer);

  db.addAuditLog({
    action: "CUSTOMER_CREATED",
    performedBy: req.user?.username || "sales",
    userRole: req.user?.role || "Sales",
    details: `Created customer '${customer.name}' (${customer.businessName})`,
  });

  return res.status(201).json({ message: "Customer created", data: customer });
});

// GET /customers/:id - Admin, Sales, Accounts (Warehouse -> 403)
router.get("/:id", authenticate, authorize("Admin", "Sales", "Accounts"), (req, res) => {
  const id = req.params.id as string;
  const customer = db.findCustomerById(id);
  if (!customer) {
    return res.status(404).json({ message: "Customer not found" });
  }
  return res.json({ data: customer });
});

// PUT /customers/:id - Admin, Sales (Accounts, Warehouse -> 403)
router.put("/:id", authenticate, authorize("Admin", "Sales"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const existing = db.findCustomerById(id);
  if (!existing) {
    return res.status(404).json({ message: "Customer not found" });
  }

  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const updated = db.updateCustomer(id, parsed.data);

  db.addAuditLog({
    action: "CUSTOMER_UPDATED",
    performedBy: req.user?.username || "sales",
    userRole: req.user?.role || "Sales",
    details: `Updated details for customer '${existing.name}'`,
  });

  return res.json({ message: "Customer updated", data: updated });
});

// DELETE /customers/:id - Admin only
router.delete("/:id", authenticate, authorize("Admin"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const existing = db.findCustomerById(id);
  if (!existing) {
    return res.status(404).json({ message: "Customer not found" });
  }

  const deleted = db.deleteCustomer(id);

  db.addAuditLog({
    action: "CUSTOMER_DELETED",
    performedBy: req.user?.username || "admin",
    userRole: req.user?.role || "Admin",
    details: `Deleted customer record '${existing.name}'`,
  });

  return res.json({ message: "Customer deleted successfully", data: deleted });
});

// POST /customers/:id/follow-up - Admin, Sales (Accounts, Warehouse -> 403)
router.post("/:id/follow-up", authenticate, authorize("Admin", "Sales"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const customer = db.findCustomerById(id);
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
  const updatedCustomer = db.updateCustomer(id, { followUpHistory: updatedHistory });

  db.addAuditLog({
    action: "CUSTOMER_FOLLOWUP_ADDED",
    performedBy: req.user?.username || "sales",
    userRole: req.user?.role || "Sales",
    details: `Added follow-up note for customer '${customer.name}'`,
  });

  return res.status(201).json({ message: "Follow-up note added", data: note, customer: updatedCustomer });
});

export default router;
