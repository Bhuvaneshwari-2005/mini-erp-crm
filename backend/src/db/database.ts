import fs from "fs";
import path from "path";
import { AuditLog, Customer, Product, RevenueSummary, Role, SalesChallan, StockMovement, User } from "../types";
import {
  auditLogs as seedAuditLogs,
  challans as seedChallans,
  customers as seedCustomers,
  products as seedProducts,
  stockMovements as seedStockMovements,
  users as seedUsers,
} from "../data/store";

const DB_FILE = path.join(__dirname, "../../data_store.json");

interface DatabaseSchema {
  users: User[];
  customers: Customer[];
  products: Product[];
  stockMovements: StockMovement[];
  challans: SalesChallan[];
  auditLogs: AuditLog[];
}

function saveDatabase(data: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to persist database to disk:", error);
  }
}

function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (!parsed.auditLogs) {
        parsed.auditLogs = seedAuditLogs;
      }
      return parsed;
    }
  } catch (error) {
    console.error("Failed to read persistent DB file, resetting to seed data:", error);
  }

  const initialData: DatabaseSchema = {
    users: seedUsers,
    customers: seedCustomers,
    products: seedProducts,
    stockMovements: seedStockMovements,
    challans: seedChallans,
    auditLogs: seedAuditLogs,
  };

  saveDatabase(initialData);
  return initialData;
}

let dbInstance: DatabaseSchema = loadDatabase();

const persist = () => saveDatabase(dbInstance);

export const db = {
  // User Management Methods
  getUsers: () =>
    dbInstance.users.map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      role: u.role,
    })),
  findUserByUsername: (username: string) => dbInstance.users.find((u) => u.username === username),
  findUserById: (id: string) => dbInstance.users.find((u) => u.id === id),
  addUser: (user: User) => {
    dbInstance.users.push(user);
    persist();
    return { id: user.id, name: user.name, username: user.username, role: user.role };
  },
  updateUserRole: (id: string, newRole: Role) => {
    const user = dbInstance.users.find((u) => u.id === id);
    if (user) {
      user.role = newRole;
      persist();
      return { id: user.id, name: user.name, username: user.username, role: user.role };
    }
    return null;
  },
  deleteUser: (id: string) => {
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
  findCustomerById: (id: string) => dbInstance.customers.find((c) => c.id === id),
  addCustomer: (customer: Customer) => {
    dbInstance.customers.unshift(customer);
    persist();
    return customer;
  },
  updateCustomer: (id: string, updated: Partial<Customer>) => {
    const targetIdx = dbInstance.customers.findIndex((c) => c.id === id);
    if (targetIdx !== -1) {
      dbInstance.customers[targetIdx] = { ...dbInstance.customers[targetIdx], ...updated };
      persist();
      return dbInstance.customers[targetIdx];
    }
    return null;
  },
  deleteCustomer: (id: string) => {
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
  findProductById: (id: string) => dbInstance.products.find((p) => p.id === id),
  addProduct: (product: Product) => {
    dbInstance.products.unshift(product);
    persist();
    return product;
  },
  updateProduct: (id: string, updated: Partial<Product>) => {
    const targetIdx = dbInstance.products.findIndex((p) => p.id === id);
    if (targetIdx !== -1) {
      dbInstance.products[targetIdx] = { ...dbInstance.products[targetIdx], ...updated };
      persist();
      return dbInstance.products[targetIdx];
    }
    return null;
  },
  deleteProduct: (id: string) => {
    const idx = dbInstance.products.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const deleted = dbInstance.products.splice(idx, 1)[0];
      persist();
      return deleted;
    }
    return null;
  },

  // Stock Movements
  getStockMovements: (productId?: string) => {
    if (productId) {
      return dbInstance.stockMovements.filter((sm) => sm.productId === productId);
    }
    return dbInstance.stockMovements;
  },
  addStockMovement: (movement: StockMovement) => {
    dbInstance.stockMovements.unshift(movement);
    persist();
    return movement;
  },
  getLowStockProducts: () => {
    return dbInstance.products.filter((p) => p.currentStock <= p.minStockAlert);
  },

  // Sales Challans
  getChallans: () => dbInstance.challans,
  findChallanById: (id: string) => dbInstance.challans.find((c) => c.id === id),
  addChallan: (challan: SalesChallan) => {
    dbInstance.challans.unshift(challan);
    persist();
    return challan;
  },
  updateChallan: (id: string, updated: Partial<SalesChallan>) => {
    const targetIdx = dbInstance.challans.findIndex((c) => c.id === id);
    if (targetIdx !== -1) {
      dbInstance.challans[targetIdx] = { ...dbInstance.challans[targetIdx], ...updated };
      persist();
      return dbInstance.challans[targetIdx];
    }
    return null;
  },
  deleteChallan: (id: string) => {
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
  addAuditLog: (log: Omit<AuditLog, "id" | "timestamp">) => {
    const entry: AuditLog = {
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
  getRevenueSummary: (): RevenueSummary => {
    const confirmed = dbInstance.challans.filter((c) => c.status === "Confirmed");
    const totalRevenue = confirmed.reduce((sum, c) => {
      const challanTotal = c.products.reduce((acc, p) => acc + p.totalPrice, 0);
      return sum + challanTotal;
    }, 0);

    const customerMap: Record<string, number> = {};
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
