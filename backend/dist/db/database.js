"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const store_1 = require("../data/store");
const DB_FILE = path_1.default.join(__dirname, "../../data_store.json");
function saveDatabase(data) {
    try {
        fs_1.default.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    }
    catch (error) {
        console.error("Failed to persist database to disk:", error);
    }
}
function loadDatabase() {
    try {
        if (fs_1.default.existsSync(DB_FILE)) {
            const data = fs_1.default.readFileSync(DB_FILE, "utf-8");
            const parsed = JSON.parse(data);
            if (!parsed.auditLogs) {
                parsed.auditLogs = store_1.auditLogs;
            }
            return parsed;
        }
    }
    catch (error) {
        console.error("Failed to read persistent DB file, resetting to seed data:", error);
    }
    const initialData = {
        users: store_1.users,
        customers: store_1.customers,
        products: store_1.products,
        stockMovements: store_1.stockMovements,
        challans: store_1.challans,
        auditLogs: store_1.auditLogs,
    };
    saveDatabase(initialData);
    return initialData;
}
let dbInstance = loadDatabase();
const persist = () => saveDatabase(dbInstance);
exports.db = {
    // User Management Methods
    getUsers: () => dbInstance.users.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        role: u.role,
    })),
    findUserByUsername: (username) => dbInstance.users.find((u) => u.username === username),
    findUserById: (id) => dbInstance.users.find((u) => u.id === id),
    addUser: (user) => {
        dbInstance.users.push(user);
        persist();
        return { id: user.id, name: user.name, username: user.username, role: user.role };
    },
    updateUserRole: (id, newRole) => {
        const user = dbInstance.users.find((u) => u.id === id);
        if (user) {
            user.role = newRole;
            persist();
            return { id: user.id, name: user.name, username: user.username, role: user.role };
        }
        return null;
    },
    deleteUser: (id) => {
        const idx = dbInstance.users.findIndex((u) => u.id === id);
        if (idx !== -1) {
            const removed = dbInstance.users.splice(idx, 1)[0];
            persist();
            return { id: removed.id, username: removed.username };
        }
        return null;
    },
    // Customers
    getCustomers: () => dbInstance.customers,
    findCustomerById: (id) => dbInstance.customers.find((c) => c.id === id),
    addCustomer: (customer) => {
        dbInstance.customers.unshift(customer);
        persist();
        return customer;
    },
    updateCustomer: (id, updated) => {
        const targetIdx = dbInstance.customers.findIndex((c) => c.id === id);
        if (targetIdx !== -1) {
            dbInstance.customers[targetIdx] = { ...dbInstance.customers[targetIdx], ...updated };
            persist();
            return dbInstance.customers[targetIdx];
        }
        return null;
    },
    deleteCustomer: (id) => {
        const idx = dbInstance.customers.findIndex((c) => c.id === id);
        if (idx !== -1) {
            const deleted = dbInstance.customers.splice(idx, 1)[0];
            persist();
            return deleted;
        }
        return null;
    },
    // Products
    getProducts: () => dbInstance.products,
    findProductById: (id) => dbInstance.products.find((p) => p.id === id),
    addProduct: (product) => {
        dbInstance.products.unshift(product);
        persist();
        return product;
    },
    updateProduct: (id, updated) => {
        const targetIdx = dbInstance.products.findIndex((p) => p.id === id);
        if (targetIdx !== -1) {
            dbInstance.products[targetIdx] = { ...dbInstance.products[targetIdx], ...updated };
            persist();
            return dbInstance.products[targetIdx];
        }
        return null;
    },
    deleteProduct: (id) => {
        const idx = dbInstance.products.findIndex((p) => p.id === id);
        if (idx !== -1) {
            const deleted = dbInstance.products.splice(idx, 1)[0];
            persist();
            return deleted;
        }
        return null;
    },
    // Stock Movements
    getStockMovements: (productId) => {
        if (productId) {
            return dbInstance.stockMovements.filter((sm) => sm.productId === productId);
        }
        return dbInstance.stockMovements;
    },
    addStockMovement: (movement) => {
        dbInstance.stockMovements.unshift(movement);
        persist();
        return movement;
    },
    getLowStockProducts: () => {
        return dbInstance.products.filter((p) => p.currentStock <= p.minStockAlert);
    },
    // Sales Challans
    getChallans: () => dbInstance.challans,
    findChallanById: (id) => dbInstance.challans.find((c) => c.id === id),
    addChallan: (challan) => {
        dbInstance.challans.unshift(challan);
        persist();
        return challan;
    },
    updateChallan: (id, updated) => {
        const targetIdx = dbInstance.challans.findIndex((c) => c.id === id);
        if (targetIdx !== -1) {
            dbInstance.challans[targetIdx] = { ...dbInstance.challans[targetIdx], ...updated };
            persist();
            return dbInstance.challans[targetIdx];
        }
        return null;
    },
    deleteChallan: (id) => {
        const idx = dbInstance.challans.findIndex((c) => c.id === id);
        if (idx !== -1) {
            const deleted = dbInstance.challans.splice(idx, 1)[0];
            persist();
            return deleted;
        }
        return null;
    },
    // Audit Logs
    getAuditLogs: () => dbInstance.auditLogs || [],
    addAuditLog: (log) => {
        const entry = {
            id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            timestamp: new Date().toISOString(),
            ...log,
        };
        if (!dbInstance.auditLogs) {
            dbInstance.auditLogs = [];
        }
        dbInstance.auditLogs.unshift(entry);
        persist();
        return entry;
    },
    // Revenue Summary & Financial Reports
    getRevenueSummary: () => {
        const confirmed = dbInstance.challans.filter((c) => c.status === "Confirmed");
        const totalRevenue = confirmed.reduce((sum, c) => {
            const challanTotal = c.products.reduce((acc, p) => acc + p.totalPrice, 0);
            return sum + challanTotal;
        }, 0);
        const customerMap = {};
        confirmed.forEach((c) => {
            const amount = c.products.reduce((acc, p) => acc + p.totalPrice, 0);
            customerMap[c.customerName] = (customerMap[c.customerName] || 0) + amount;
        });
        const revenueByCustomer = Object.entries(customerMap).map(([customerName, totalAmount]) => ({
            customerName,
            totalAmount,
        }));
        return {
            totalRevenue,
            totalChallans: dbInstance.challans.length,
            confirmedChallans: confirmed.length,
            draftChallans: dbInstance.challans.filter((c) => c.status === "Draft").length,
            revenueByCustomer,
        };
    },
};
