import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import customerRoutes from "./routes/customers";
import productRoutes from "./routes/products";
import challanRoutes from "./routes/challans";
import userRoutes from "./routes/users";
import reportRoutes from "./routes/reports";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/customers", customerRoutes);
app.use("/products", productRoutes);
app.use("/challans", challanRoutes);
app.use("/reports", reportRoutes);

app.get("/api-status", (req, res) => {
  res.json({
    status: "online",
    message: "Mini ERP CRM API is running 🚀",
  });
});

async function runTests() {
  console.log("🧪 Starting Automated RBAC Integration Tests...\n");
  const PORT = 5099;
  const server = app.listen(PORT);
  const baseURL = `http://localhost:${PORT}`;

  let passed = 0;
  let failed = 0;

  async function assertTest(name: string, fn: () => Promise<boolean>) {
    try {
      const success = await fn();
      if (success) {
        console.log(`✅ [PASS] ${name}`);
        passed++;
      } else {
        console.error(`❌ [FAIL] ${name}`);
        failed++;
      }
    } catch (err) {
      console.error(`❌ [FAIL] ${name}:`, err);
      failed++;
    }
  }

  const getTokens = async () => {
    const roles = [
      { username: "admin", password: "admin123" },
      { username: "sales", password: "sales123" },
      { username: "warehouse", password: "warehouse123" },
      { username: "accounts", password: "accounts123" },
    ];
    const tokens: Record<string, string> = {};

    for (const r of roles) {
      const res = await fetch(`${baseURL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(r),
      });
      const data = (await res.json()) as any;
      if (res.status === 200 && data.token) {
        tokens[r.username] = data.token;
      }
    }
    return tokens;
  };

  // Login Test
  let tokens: Record<string, string> = {};
  await assertTest("Authenticate all 4 roles (Admin, Sales, Warehouse, Accounts) & get JWTs", async () => {
    tokens = await getTokens();
    return Boolean(tokens.admin && tokens.sales && tokens.warehouse && tokens.accounts);
  });

  // Test 1: Admin full access
  await assertTest("Admin can access /users and /reports/audit-logs", async () => {
    const resUsers = await fetch(`${baseURL}/users`, { headers: { Authorization: `Bearer ${tokens.admin}` } });
    const resAudit = await fetch(`${baseURL}/reports/audit-logs`, { headers: { Authorization: `Bearer ${tokens.admin}` } });
    return resUsers.status === 200 && resAudit.status === 200;
  });

  // Test 2: Sales permissions & restrictions
  await assertTest("Sales can access /customers but is FORBIDDEN (403) from /users", async () => {
    const resCust = await fetch(`${baseURL}/customers`, { headers: { Authorization: `Bearer ${tokens.sales}` } });
    const resUsers = await fetch(`${baseURL}/users`, { headers: { Authorization: `Bearer ${tokens.sales}` } });
    return resCust.status === 200 && resUsers.status === 403;
  });

  await assertTest("Sales is FORBIDDEN (403) from Stock IN/OUT on /products/prod-001/stock-log", async () => {
    const resStock = await fetch(`${baseURL}/products/prod-001/stock-log`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokens.sales}`, "Content-Type": "application/json" },
      body: JSON.stringify({ productId: "prod-001", quantityChanged: 5, movementType: "IN", reason: "Test" }),
    });
    return resStock.status === 403;
  });

  // Test 3: Warehouse permissions & restrictions
  await assertTest("Warehouse can execute Stock IN/OUT on /products/prod-001/stock-log", async () => {
    const resStock = await fetch(`${baseURL}/products/prod-001/stock-log`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokens.warehouse}`, "Content-Type": "application/json" },
      body: JSON.stringify({ productId: "prod-001", quantityChanged: 2, movementType: "IN", reason: "Restock" }),
    });
    return resStock.status === 201;
  });

  await assertTest("Warehouse is FORBIDDEN (403) from accessing /customers", async () => {
    const resCust = await fetch(`${baseURL}/customers`, { headers: { Authorization: `Bearer ${tokens.warehouse}` } });
    return resCust.status === 403;
  });

  // Test 4: Accounts permissions & restrictions
  await assertTest("Accounts can view /reports/revenue & PDF invoices but FORBIDDEN (403) from POST /customers", async () => {
    const resRev = await fetch(`${baseURL}/reports/revenue`, { headers: { Authorization: `Bearer ${tokens.accounts}` } });
    const resPdf = await fetch(`${baseURL}/challans/challan-001/pdf`, { headers: { Authorization: `Bearer ${tokens.accounts}` } });
    const resPostCust = await fetch(`${baseURL}/customers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokens.accounts}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Cust",
        mobile: "9998887776",
        email: "test@test.com",
        businessName: "Test LLC",
        customerType: "Retail",
        address: "Test City",
        status: "Active",
        followUpDate: "2026-07-25",
        notes: "Notes",
      }),
    });
    return resRev.status === 200 && resPdf.status === 200 && resPostCust.status === 403;
  });

  // Test 5: Unauthenticated Request Returns 401
  await assertTest("Unauthenticated request to /customers returns 401 Unauthorized", async () => {
    const res = await fetch(`${baseURL}/customers`);
    return res.status === 401;
  });

  await new Promise((resolve) => server.close(resolve));

  console.log(`\n===================================`);
  console.log(`RBAC Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log(`===================================\n`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runTests();
