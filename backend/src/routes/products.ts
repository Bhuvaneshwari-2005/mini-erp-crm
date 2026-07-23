import { Router } from "express";
import { z } from "zod";
import { db } from "../db/database";
import { authorize, authenticate, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const productSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2),
  category: z.string().min(2),
  unitPrice: z.number().min(0),
  currentStock: z.number().min(0),
  minStockAlert: z.number().min(0),
  location: z.string().min(2),
});

const stockMovementSchema = z.object({
  productId: z.string().min(1),
  quantityChanged: z.number().min(1),
  movementType: z.enum(["IN", "OUT"]),
  reason: z.string().min(3),
});

// GET /products - Admin, Sales, Warehouse, Accounts can view product catalog & available stock
router.get("/", authenticate, authorize("Admin", "Sales", "Warehouse", "Accounts"), (req, res) => {
  const search = (req.query.search as string | undefined)?.toLowerCase() || "";
  const allProducts = db.getProducts();
  const filtered = allProducts.filter((product) => {
    const matchesSearch =
      !search || [product.name, product.sku, product.category, product.location].join(" ").toLowerCase().includes(search);
    return matchesSearch;
  });
  return res.json({ data: filtered, meta: { total: filtered.length } });
});

// GET /products/stock-movements - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/stock-movements", authenticate, authorize("Admin", "Warehouse", "Accounts"), (req, res) => {
  const productId = req.query.productId as string | undefined;
  const logs = db.getStockMovements(productId);
  return res.json({ data: logs });
});

// GET /products/low-stock - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/low-stock", authenticate, authorize("Admin", "Warehouse", "Accounts"), (req, res) => {
  const lowStockItems = db.getLowStockProducts();
  return res.json({ data: lowStockItems, meta: { total: lowStockItems.length } });
});

// POST /products - Admin, Warehouse (Sales, Accounts -> 403)
router.post("/", authenticate, authorize("Admin", "Warehouse"), (req: AuthenticatedRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const product = {
    id: `prod-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...parsed.data,
  };

  db.addProduct(product);

  db.addAuditLog({
    action: "PRODUCT_CREATED",
    performedBy: req.user?.username || "warehouse",
    userRole: req.user?.role || "Warehouse",
    details: `Added new product '${product.name}' (SKU: ${product.sku}) with stock ${product.currentStock}`,
  });

  return res.status(201).json({ message: "Product created", data: product });
});

// PUT /products/:id - Admin, Warehouse (Sales, Accounts -> 403)
router.put("/:id", authenticate, authorize("Admin", "Warehouse"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const existing = db.findProductById(id);
  if (!existing) {
    return res.status(404).json({ message: "Product not found" });
  }

  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const updated = db.updateProduct(id, parsed.data);

  db.addAuditLog({
    action: "PRODUCT_UPDATED",
    performedBy: req.user?.username || "warehouse",
    userRole: req.user?.role || "Warehouse",
    details: `Updated product details for '${existing.name}'`,
  });

  return res.json({ message: "Product updated", data: updated });
});

// DELETE /products/:id - Admin, Warehouse (Sales, Accounts -> 403)
router.delete("/:id", authenticate, authorize("Admin", "Warehouse"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const existing = db.findProductById(id);
  if (!existing) {
    return res.status(404).json({ message: "Product not found" });
  }

  const deleted = db.deleteProduct(id);

  db.addAuditLog({
    action: "PRODUCT_DELETED",
    performedBy: req.user?.username || "warehouse",
    userRole: req.user?.role || "Warehouse",
    details: `Deleted product '${existing.name}' (SKU: ${existing.sku})`,
  });

  return res.json({ message: "Product deleted successfully", data: deleted });
});

// GET /products/:id/stock-movements - Admin, Warehouse, Accounts (Sales -> 403)
router.get("/:id/stock-movements", authenticate, authorize("Admin", "Warehouse", "Accounts"), (req, res) => {
  const id = req.params.id as string;
  const filtered = db.getStockMovements(id);
  return res.json({ data: filtered });
});

// POST /products/:id/stock-log - Perform Stock IN / Stock OUT (Admin, Warehouse -> Sales, Accounts 403)
router.post("/:id/stock-log", authenticate, authorize("Admin", "Warehouse"), (req: AuthenticatedRequest, res) => {
  const id = req.params.id as string;
  const product = db.findProductById(id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  const parsed = stockMovementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten() });
  }

  const { quantityChanged, movementType, reason } = parsed.data;
  const updatedStock =
    movementType === "IN" ? product.currentStock + quantityChanged : product.currentStock - quantityChanged;

  if (updatedStock < 0) {
    return res.status(400).json({ message: `Insufficient stock. Cannot reduce stock below 0.` });
  }

  db.updateProduct(product.id, { currentStock: updatedStock });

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

  db.addStockMovement(movement);

  db.addAuditLog({
    action: `STOCK_${movementType}`,
    performedBy: req.user?.username || "warehouse",
    userRole: req.user?.role || "Warehouse",
    details: `Stock ${movementType} of ${quantityChanged} units for '${product.name}' (Reason: ${reason})`,
  });

  return res.status(201).json({ message: `Stock ${movementType} recorded successfully`, data: movement });
});

export default router;
