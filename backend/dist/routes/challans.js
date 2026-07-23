"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const database_1 = require("../db/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const challanItemSchema = zod_1.z.object({
    productId: zod_1.z.string().min(1),
    quantity: zod_1.z.number().min(1),
});
const challanSchema = zod_1.z.object({
    customerId: zod_1.z.string().min(1),
    products: zod_1.z.array(challanItemSchema).min(1),
    status: zod_1.z.enum(["Draft", "Confirmed", "Cancelled"]),
});
// GET /challans - Admin, Sales, Accounts (Warehouse -> 403)
router.get("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Accounts"), (req, res) => {
    const status = req.query.status || "";
    const allChallans = database_1.db.getChallans();
    const filtered = allChallans.filter((challan) => !status || challan.status === status);
    return res.json({ data: filtered, meta: { total: filtered.length } });
});
// POST /challans - Admin, Sales (Accounts, Warehouse -> 403)
router.post("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales"), (req, res) => {
    const parsed = challanSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const customer = database_1.db.findCustomerById(parsed.data.customerId);
    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }
    // Stock check first if confirmed
    if (parsed.data.status === "Confirmed") {
        for (const item of parsed.data.products) {
            const product = database_1.db.findProductById(item.productId);
            if (!product) {
                return res.status(404).json({ message: `Product ID ${item.productId} not found` });
            }
            if (product.currentStock < item.quantity) {
                return res
                    .status(400)
                    .json({ message: `Insufficient stock for '${product.name}' (Available: ${product.currentStock}, Requested: ${item.quantity})` });
            }
        }
    }
    const lineItems = parsed.data.products.map((item) => {
        const product = database_1.db.findProductById(item.productId);
        return {
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            quantity: item.quantity,
            unitPrice: product.unitPrice,
            totalPrice: product.unitPrice * item.quantity,
        };
    });
    const totalQuantity = lineItems.reduce((sum, item) => sum + item.quantity, 0);
    const existingCount = database_1.db.getChallans().length;
    const challanNumber = `CL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(existingCount + 1).padStart(4, "0")}`;
    const challan = {
        id: `challan-${Date.now()}`,
        challanNumber,
        customerId: customer.id,
        customerName: customer.name,
        products: lineItems,
        totalQuantity,
        status: parsed.data.status,
        createdBy: req.user?.username || "sales",
        createdAt: new Date().toISOString(),
    };
    // Auto-reduce stock and log stock movement if confirmed
    if (parsed.data.status === "Confirmed") {
        for (const item of lineItems) {
            const product = database_1.db.findProductById(item.productId);
            const updatedStock = product.currentStock - item.quantity;
            database_1.db.updateProduct(product.id, { currentStock: updatedStock });
            database_1.db.addStockMovement({
                id: `stock-${Date.now()}-${item.productId}`,
                productId: product.id,
                productName: product.name,
                quantityChanged: item.quantity,
                movementType: "OUT",
                reason: `Sales Challan ${challanNumber} Confirmed`,
                createdBy: req.user?.username || "sales",
                createdAt: new Date().toISOString(),
            });
        }
    }
    database_1.db.addChallan(challan);
    database_1.db.addAuditLog({
        action: "CHALLAN_CREATED",
        performedBy: req.user?.username || "sales",
        userRole: req.user?.role || "Sales",
        details: `Created Sales Challan ${challanNumber} for customer '${customer.name}' (${parsed.data.status})`,
    });
    return res.status(201).json({ message: "Challan saved successfully", data: challan });
});
// GET /challans/:id - Admin, Sales, Accounts (Warehouse -> 403)
router.get("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Accounts"), (req, res) => {
    const id = req.params.id;
    const challan = database_1.db.findChallanById(id);
    if (!challan) {
        return res.status(404).json({ message: "Challan not found" });
    }
    return res.json({ data: challan });
});
// PUT /challans/:id - Admin, Sales (Accounts, Warehouse -> 403)
router.put("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findChallanById(id);
    if (!existing) {
        return res.status(404).json({ message: "Challan not found" });
    }
    const parsed = challanSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const updated = database_1.db.updateChallan(id, { status: parsed.data.status });
    database_1.db.addAuditLog({
        action: "CHALLAN_UPDATED",
        performedBy: req.user?.username || "sales",
        userRole: req.user?.role || "Sales",
        details: `Updated Sales Challan ${existing.challanNumber} status to '${parsed.data.status}'`,
    });
    return res.json({ message: "Challan updated", data: updated });
});
// DELETE /challans/:id - Admin only
router.delete("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findChallanById(id);
    if (!existing) {
        return res.status(404).json({ message: "Challan not found" });
    }
    const deleted = database_1.db.deleteChallan(id);
    database_1.db.addAuditLog({
        action: "CHALLAN_DELETED",
        performedBy: req.user?.username || "admin",
        userRole: req.user?.role || "Admin",
        details: `Deleted Sales Challan ${existing.challanNumber}`,
    });
    return res.json({ message: "Challan deleted successfully", data: deleted });
});
// GET /challans/:id/pdf - Generate/Print Invoice - Admin, Sales, Accounts (Warehouse -> 403)
router.get("/:id/pdf", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Accounts"), (req, res) => {
    const id = req.params.id;
    const challan = database_1.db.findChallanById(id);
    if (!challan) {
        return res.status(404).json({ message: "Challan not found" });
    }
    const grandTotal = challan.products.reduce((acc, p) => acc + p.totalPrice, 0);
    const htmlInvoice = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Sales Challan - ${challan.challanNumber}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; background-color: #ffffff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; }
    .company { font-size: 24px; font-weight: bold; color: #1e3a8a; }
    .challan-title { text-align: right; }
    .challan-num { font-size: 20px; font-weight: bold; color: #2563eb; }
    .details { display: flex; justify-content: space-between; margin: 30px 0; background: #f8fafc; padding: 20px; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background-color: #1e293b; color: white; text-align: left; padding: 12px; font-size: 14px; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    .total-row { font-weight: bold; font-size: 16px; background-color: #f1f5f9; }
    .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 20px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
    .badge-confirmed { background: #dcfce7; color: #166534; }
    .badge-draft { background: #fef3c7; color: #92400e; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px;">
    <button onclick="window.print()" style="background:#2563eb; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; font-weight:bold;">🖨️ Print / Download PDF Invoice</button>
  </div>
  <div class="header">
    <div class="company">
      Mini ERP & CRM Operations Portal
      <div style="font-size: 13px; font-weight: normal; color: #64748b;">Official Tax Invoice & Delivery Challan</div>
    </div>
    <div class="challan-title">
      <div class="challan-num">SALES CHALLAN / INVOICE</div>
      <div style="font-size: 14px; color: #64748b;"># ${challan.challanNumber}</div>
      <div style="margin-top:5px;"><span class="badge ${challan.status === "Confirmed" ? "badge-confirmed" : "badge-draft"}">${challan.status}</span></div>
    </div>
  </div>

  <div class="details">
    <div>
      <strong>Billed To:</strong><br />
      <span style="font-size:16px; font-weight:600;">${challan.customerName}</span><br />
      Customer ID: ${challan.customerId}
    </div>
    <div style="text-align: right;">
      <strong>Date:</strong> ${new Date(challan.createdAt).toLocaleDateString()}<br />
      <strong>Issued By:</strong> ${challan.createdBy}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>SKU</th>
        <th>Product Description</th>
        <th style="text-align: center;">Qty</th>
        <th style="text-align: right;">Unit Price (₹)</th>
        <th style="text-align: right;">Total Price (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${challan.products
        .map((p) => `
        <tr>
          <td><code>${p.sku}</code></td>
          <td><strong>${p.productName}</strong></td>
          <td style="text-align: center;">${p.quantity}</td>
          <td style="text-align: right;">₹${p.unitPrice.toLocaleString()}</td>
          <td style="text-align: right;">₹${p.totalPrice.toLocaleString()}</td>
        </tr>
      `)
        .join("")}
      <tr class="total-row">
        <td colspan="2">Total Amount</td>
        <td style="text-align: center;">${challan.totalQuantity} units</td>
        <td></td>
        <td style="text-align: right;">₹${grandTotal.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    Thank you for your business! This is an official system-generated invoice & delivery challan.
  </div>

  <script>
    if (window.location.search.includes('download=true')) {
      window.print();
    }
  </script>
</body>
</html>
  `;
    res.setHeader("Content-Type", "text/html");
    return res.send(htmlInvoice);
});
exports.default = router;
