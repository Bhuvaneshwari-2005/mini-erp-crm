import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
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

// API Routes
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/customers", customerRoutes);
app.use("/products", productRoutes);
app.use("/challans", challanRoutes);
app.use("/reports", reportRoutes);

app.get("/api-status", (req, res) => {
  res.json({
    status: "online",
    message: "Mini ERP + CRM Operations API is running 🚀",
    rbac: true,
    roles: ["Admin", "Sales", "Warehouse", "Accounts"],
    endpoints: ["/auth/login", "/users", "/customers", "/products", "/challans", "/reports/revenue", "/reports/audit-logs"],
  });
});

// Serve Static Frontend Build for Single Combined Deployment
const frontendDistPath = path.join(__dirname, "../frontend/dist");
const fallbackFrontendPath = path.join(__dirname, "../../frontend/dist");
const targetDist = fs.existsSync(frontendDistPath) ? frontendDistPath : fallbackFrontendPath;

if (fs.existsSync(targetDist)) {
  app.use(express.static(targetDist));

  app.use((req, res, next) => {
    if (
      req.method === "GET" &&
      !req.path.startsWith("/auth") &&
      !req.path.startsWith("/users") &&
      !req.path.startsWith("/customers") &&
      !req.path.startsWith("/products") &&
      !req.path.startsWith("/challans") &&
      !req.path.startsWith("/reports") &&
      !req.path.startsWith("/api-status")
    ) {
      return res.sendFile(path.join(targetDist, "index.html"));
    }
    next();
  });
} else {
  app.get("/", (req, res) => {
    res.json({
      message: "Mini ERP + CRM Server running 🚀",
      note: "Frontend build not found. Build frontend with 'npm run build' inside frontend directory to enable combined UI serving.",
    });
  });
}

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = Number(process.env.PORT || 5000);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});