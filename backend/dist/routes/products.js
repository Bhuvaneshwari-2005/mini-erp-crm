"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const database_1 = require("../db/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const productSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    sku: zod_1.z.string().min(2),
    category: zod_1.z.string().min(2),
    unitPrice: zod_1.z.number().min(0),
    currentStock: zod_1.z.number().min(0),
    minStockAlert: zod_1.z.number().min(0),
    location: zod_1.z.string().min(2),
});
const stockMovementSchema = zod_1.z.object({
    productId: zod_1.z.string().min(1),
    quantityChanged: zod_1.z.number().min(1),
    movementType: zod_1.z.enum(["IN", "OUT"]),
    reason: zod_1.z.string().min(3),
});
// GET /products - Admin, Sales, Warehouse, Accounts can view product catalog & available stock
router.get("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Sales", "Warehouse", "Accounts"), (req, res) => {
    const search = req.query.search?.toLowerCase() || "";
    const allProducts = database_1.db.getProducts();
    const filtered = allProducts.filter((product) => {
        const matchesSearch = !search || [product.name, product.sku, product.category, product.location].join(" ").toLowerCase().includes(search);
        return matchesSearch;
    });
    return res.json({ data: filtered, meta: { total: filtered.length } });
});
// GET /products/stock-movements - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/stock-movements", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse", "Accounts"), (req, res) => {
    const productId = req.query.productId;
    const logs = database_1.db.getStockMovements(productId);
    return res.json({ data: logs });
});
// GET /products/low-stock - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/low-stock", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse", "Accounts"), (req, res) => {
    const lowStockItems = database_1.db.getLowStockProducts();
    return res.json({ data: lowStockItems, meta: { total: lowStockItems.length } });
});
// POST /products - Admin, Warehouse (Sales, Accounts -> 403)
router.post("/", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse"), (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const product = {
        id: `prod-${Date.now()}`,
        createdAt: new Date().toISOString(),
        ...parsed.data,
    };
    database_1.db.addProduct(product);
    database_1.db.addAuditLog({
        action: "PRODUCT_CREATED",
        performedBy: req.user?.username || "warehouse",
        userRole: req.user?.role || "Warehouse",
        details: `Added new product '${product.name}' (SKU: ${product.sku}) with stock ${product.currentStock}`,
    });
    return res.status(201).json({ message: "Product created", data: product });
});
// PUT /products/:id - Admin, Warehouse (Sales, Accounts -> 403)
router.put("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findProductById(id);
    if (!existing) {
        return res.status(404).json({ message: "Product not found" });
    }
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const updated = database_1.db.updateProduct(id, parsed.data);
    database_1.db.addAuditLog({
        action: "PRODUCT_UPDATED",
        performedBy: req.user?.username || "warehouse",
        userRole: req.user?.role || "Warehouse",
        details: `Updated product details for '${existing.name}'`,
    });
    return res.json({ message: "Product updated", data: updated });
});
// DELETE /products/:id - Admin, Warehouse (Sales, Accounts -> 403)
router.delete("/:id", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse"), (req, res) => {
    const id = req.params.id;
    const existing = database_1.db.findProductById(id);
    if (!existing) {
        return res.status(404).json({ message: "Product not found" });
    }
    const deleted = database_1.db.deleteProduct(id);
    database_1.db.addAuditLog({
        action: "PRODUCT_DELETED",
        performedBy: req.user?.username || "warehouse",
        userRole: req.user?.role || "Warehouse",
        details: `Deleted product '${existing.name}' (SKU: ${existing.sku})`,
    });
    return res.json({ message: "Product deleted successfully", data: deleted });
});
// GET /products/:id/stock-movements - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/:id/stock-movements", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse", "Accounts"), (req, res) => {
    const id = req.params.id;
    const filtered = database_1.db.getStockMovements(id);
    return res.json({ data: filtered });
});
// POST /products/:id/stock-log - Perform Stock IN / Stock OUT (Admin, Warehouse -> Sales, Accounts 403)
router.post("/:id/stock-log", auth_1.authenticate, (0, auth_1.authorize)("Admin", "Warehouse"), (req, res) => {
    const id = req.params.id;
    const product = database_1.db.findProductById(id);
    if (!product) {
        return res.status(404).json({ message: "Product not found" });
    }
    const parsed = stockMovementSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
    }
    const { quantityChanged, movementType, reason } = parsed.data;
    const updatedStock = movementType === "IN" ? product.currentStock + quantityChanged : product.currentStock - quantityChanged;
    if (updatedStock < 0) {
        return res.status(400).json({ message: `Insufficient stock. Cannot reduce stock below 0.` });
    }
    database_1.db.updateProduct(product.id, { currentStock: updatedStock });
    const movement = {
        id: `stock-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        quantityChanged,
        movementType,
        reason,
        createdBy: req.user?.username || "warehouse",
        createdAt: new Date().toISOString(),
    };
    database_1.db.addStockMovement(movement);
    database_1.db.addAuditLog({
        action: `STOCK_${movementType}`,
        performedBy: req.user?.username || "warehouse",
        userRole: req.user?.role || "Warehouse",
        details: `Stock ${movementType} of ${quantityChanged} units for '${product.name}' (Reason: ${reason})`,
    });
    return res.status(201).json({ message: `Stock ${movementType} recorded successfully`, data: movement });
});
exports.default = router;
