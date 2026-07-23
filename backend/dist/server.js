"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const auth_1 = __importDefault(require("./routes/auth"));
const customers_1 = __importDefault(require("./routes/customers"));
const products_1 = __importDefault(require("./routes/products"));
const challans_1 = __importDefault(require("./routes/challans"));
const users_1 = __importDefault(require("./routes/users"));
const reports_1 = __importDefault(require("./routes/reports"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// API Routes
app.use("/auth", auth_1.default);
app.use("/users", users_1.default);
app.use("/customers", customers_1.default);
app.use("/products", products_1.default);
app.use("/challans", challans_1.default);
app.use("/reports", reports_1.default);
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
const frontendDistPath = path_1.default.join(__dirname, "../frontend/dist");
const fallbackFrontendPath = path_1.default.join(__dirname, "../../frontend/dist");
const targetDist = fs_1.default.existsSync(frontendDistPath) ? frontendDistPath : fallbackFrontendPath;
if (fs_1.default.existsSync(targetDist)) {
    app.use(express_1.default.static(targetDist));
    app.use((req, res, next) => {
        if (req.method === "GET" &&
            !req.path.startsWith("/auth") &&
            !req.path.startsWith("/users") &&
            !req.path.startsWith("/customers") &&
            !req.path.startsWith("/products") &&
            !req.path.startsWith("/challans") &&
            !req.path.startsWith("/reports") &&
            !req.path.startsWith("/api-status")) {
            return res.sendFile(path_1.default.join(targetDist, "index.html"));
        }
        next();
    });
}
else {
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
