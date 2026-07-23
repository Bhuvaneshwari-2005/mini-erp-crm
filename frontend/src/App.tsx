import { useEffect, useMemo, useState } from "react";

type Role = "Admin" | "Sales" | "Warehouse" | "Accounts";

type User = {
  id: string;
  name: string;
  username: string;
  role: Role;
};

type FollowUpNote = {
  id: string;
  note: string;
  createdBy: string;
  createdAt: string;
};

type Customer = {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber?: string;
  customerType: "Retail" | "Wholesale" | "Distributor";
  address: string;
  status: "Lead" | "Active" | "Inactive";
  followUpDate: string;
  notes: string;
  followUpHistory?: FollowUpNote[];
};

type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location: string;
};

type StockMovement = {
  id: string;
  productId: string;
  productName: string;
  quantityChanged: number;
  movementType: "IN" | "OUT";
  reason: string;
  createdBy: string;
  createdAt: string;
};

type ChallanItem = {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

type Challan = {
  id: string;
  challanNumber: string;
  customerId: string;
  customerName: string;
  products: ChallanItem[];
  totalQuantity: number;
  status: "Draft" | "Confirmed" | "Cancelled";
  createdBy: string;
  createdAt: string;
};

type AuditLog = {
  id: string;
  action: string;
  performedBy: string;
  userRole: Role;
  details: string;
  timestamp: string;
};

type RevenueSummary = {
  totalRevenue: number;
  totalChallans: number;
  confirmedChallans: number;
  draftChallans: number;
  revenueByCustomer: { customerName: string; totalAmount: number }[];
};

type Toast = {
  id: string;
  message: string;
  type: "success" | "error";
};

const API_BASE =
  typeof window !== "undefined" && (window.location.port === "3000" || window.location.port === "5173")
    ? "http://localhost:5000"
    : "";

function App() {
  const [token, setToken] = useState<string>("");
  const [user, setUser] = useState<User | null>(null);
  const [loginForm, setLoginForm] = useState({ username: "admin", password: "admin123" });
  const [activeTab, setActiveTab] = useState<"dashboard" | "customers" | "products" | "challans" | "users" | "reports">("dashboard");
  const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem("erp_theme") as "dark" | "light") || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("erp_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Data states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [challans, setChallans] = useState<Challan[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [revenueSummary, setRevenueSummary] = useState<RevenueSummary | null>(null);

  // Toast state
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: "success" | "error" = "success") => {
    const id = `toast-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Search & Filter states
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerStatusFilter, setCustomerStatusFilter] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [challanStatusFilter, setChallanStatusFilter] = useState("");

  // Customer Modal state
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState<{
    name: string;
    mobile: string;
    email: string;
    businessName: string;
    gstNumber: string;
    customerType: "Retail" | "Wholesale" | "Distributor";
    address: string;
    status: "Lead" | "Active" | "Inactive";
    followUpDate: string;
    notes: string;
  }>({
    name: "",
    mobile: "",
    email: "",
    businessName: "",
    gstNumber: "",
    customerType: "Wholesale",
    address: "",
    status: "Lead",
    followUpDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [newFollowUpNote, setNewFollowUpNote] = useState("");

  // Product Modal state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    category: "",
    unitPrice: 100,
    currentStock: 10,
    minStockAlert: 5,
    location: "Warehouse-A",
  });

  // Stock Log Modal state
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [stockForm, setStockForm] = useState({
    quantityChanged: 1,
    movementType: "IN" as "IN" | "OUT",
    reason: "Consignment Restock",
  });

  // Challan Modal state
  const [showChallanModal, setShowChallanModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [challanStatus, setChallanStatus] = useState<"Draft" | "Confirmed">("Draft");
  const [challanItems, setChallanItems] = useState<Array<{ productId: string; quantity: number }>>([
    { productId: "", quantity: 1 },
  ]);

  // User Creation Modal state
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "Sales" as Role,
  });

  const isLoggedIn = Boolean(token);

  useEffect(() => {
    if (!token) return;
    const storedUser = localStorage.getItem("erp_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadData();
  }, [token]);

  const loadData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const cRes = fetch(`${API_BASE}/customers`, { headers }).catch(() => null);
      const pRes = fetch(`${API_BASE}/products`, { headers }).catch(() => null);
      const chRes = fetch(`${API_BASE}/challans`, { headers }).catch(() => null);
      const smRes = fetch(`${API_BASE}/products/stock-movements`, { headers }).catch(() => null);
      const uRes = fetch(`${API_BASE}/users`, { headers }).catch(() => null);
      const rRes = fetch(`${API_BASE}/reports/revenue`, { headers }).catch(() => null);
      const aRes = fetch(`${API_BASE}/reports/audit-logs`, { headers }).catch(() => null);

      const [c, p, ch, sm, u, r, a] = await Promise.all([cRes, pRes, chRes, smRes, uRes, rRes, aRes]);

      if (c && c.ok) {
        const cData = await c.json();
        setCustomers(cData.data || []);
      }
      if (p && p.ok) {
        const pData = await p.json();
        setProducts(pData.data || []);
      }
      if (ch && ch.ok) {
        const chData = await ch.json();
        setChallans(chData.data || []);
      }
      if (sm && sm.ok) {
        const smData = await sm.json();
        setStockMovements(smData.data || []);
      }
      if (u && u.ok) {
        const uData = await u.json();
        setUsersList(uData.data || []);
      }
      if (r && r.ok) {
        const rData = await r.json();
        setRevenueSummary(rData.data || null);
      }
      if (a && a.ok) {
        const aData = await a.json();
        setAuditLogs(aData.data || []);
      }
    } catch (err) {
      console.error("Error loading portal data:", err);
    }
  };

  const login = async (overrideForm?: { username: string; password: string }) => {
    const targetForm = overrideForm || loginForm;
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(targetForm),
    });

    const data = await response.json();
    if (!response.ok) {
      addToast(data.message || "Login failed", "error");
      return;
    }

    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("erp_token", data.token);
    localStorage.setItem("erp_user", JSON.stringify(data.user));
    addToast(`Authenticated as ${data.user.name} (${data.user.role})`);
  };

  const switchRole = async (targetRole: Role) => {
    const creds: Record<Role, { username: string; password: string }> = {
      Admin: { username: "admin", password: "admin123" },
      Sales: { username: "sales", password: "sales123" },
      Warehouse: { username: "warehouse", password: "warehouse123" },
      Accounts: { username: "accounts", password: "accounts123" },
    };
    await login(creds[targetRole]);
  };

  const logout = () => {
    localStorage.removeItem("erp_token");
    localStorage.removeItem("erp_user");
    setToken("");
    setUser(null);
    setActiveTab("dashboard");
    addToast("Logged out successfully");
  };

  const exportCSV = (filename: string, rows: object[]) => {
    if (!rows.length) {
      addToast("No data available to export", "error");
      return;
    }
    const separator = ",";
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      "\n" +
      rows
        .map((row: any) => {
          return keys
            .map((k) => {
              let cell = row[k] === null || row[k] === undefined ? "" : row[k];
              if (typeof cell === "object") cell = JSON.stringify(cell);
              cell = cell.toString().replace(/"/g, '""');
              if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
              return cell;
            })
            .join(separator);
        })
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    addToast(`Exported ${filename}`);
  };

  // Customer Actions
  const handleOpenCustomerModal = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setCustomerForm({
        name: customer.name,
        mobile: customer.mobile,
        email: customer.email,
        businessName: customer.businessName,
        gstNumber: customer.gstNumber || "",
        customerType: customer.customerType,
        address: customer.address,
        status: customer.status,
        followUpDate: customer.followUpDate,
        notes: customer.notes,
      });
    } else {
      setEditingCustomer(null);
      setCustomerForm({
        name: "",
        mobile: "",
        email: "",
        businessName: "",
        gstNumber: "",
        customerType: "Wholesale",
        address: "",
        status: "Lead",
        followUpDate: new Date().toISOString().slice(0, 10),
        notes: "",
      });
    }
    setShowCustomerModal(true);
  };

  const handleSaveCustomer = async () => {
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const url = editingCustomer ? `${API_BASE}/customers/${editingCustomer.id}` : `${API_BASE}/customers`;
    const method = editingCustomer ? "PUT" : "POST";

    const res = await fetch(url, { method, headers, body: JSON.stringify(customerForm) });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to save customer", "error");
      return;
    }
    setShowCustomerModal(false);
    addToast(editingCustomer ? "Customer record updated" : "Customer created successfully");
    loadData();
  };

  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete customer '${name}'?`)) return;
    const headers = { Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/customers/${id}`, { method: "DELETE", headers });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "403 Forbidden: Only Admin can delete customers", "error");
      return;
    }
    addToast(`Customer '${name}' deleted`);
    loadData();
  };

  const handleAddFollowUpNote = async () => {
    if (!viewingCustomer || !newFollowUpNote.trim()) return;
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/customers/${viewingCustomer.id}/follow-up`, {
      method: "POST",
      headers,
      body: JSON.stringify({ note: newFollowUpNote }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to add note", "error");
      return;
    }
    setNewFollowUpNote("");
    if (data.customer) {
      setViewingCustomer(data.customer);
    }
    addToast("Follow-up note logged");
    loadData();
  };

  // Product Actions
  const handleOpenProductModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        sku: product.sku,
        category: product.category,
        unitPrice: product.unitPrice,
        currentStock: product.currentStock,
        minStockAlert: product.minStockAlert,
        location: product.location,
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: "",
        sku: "",
        category: "Groceries",
        unitPrice: 100,
        currentStock: 25,
        minStockAlert: 5,
        location: "Warehouse-A",
      });
    }
    setShowProductModal(true);
  };

  const handleSaveProduct = async () => {
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const url = editingProduct ? `${API_BASE}/products/${editingProduct.id}` : `${API_BASE}/products`;
    const method = editingProduct ? "PUT" : "POST";

    const res = await fetch(url, { method, headers, body: JSON.stringify(productForm) });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to save product", "error");
      return;
    }
    setShowProductModal(false);
    addToast(editingProduct ? "Product details updated" : "New product added to inventory");
    loadData();
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete product '${name}'?`)) return;
    const headers = { Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/products/${id}`, { method: "DELETE", headers });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to delete product", "error");
      return;
    }
    addToast(`Product '${name}' removed`);
    loadData();
  };

  const handleSaveStockLog = async () => {
    if (!stockProduct) return;
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/products/${stockProduct.id}/stock-log`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...stockForm, productId: stockProduct.id }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to log stock movement", "error");
      return;
    }
    setShowStockModal(false);
    addToast(`Stock movement recorded (${stockForm.movementType} ${stockForm.quantityChanged} units)`);
    loadData();
  };

  // Challan Actions
  const handleCreateChallan = async () => {
    if (!selectedCustomerId) {
      addToast("Please select a customer", "error");
      return;
    }
    if (challanItems.some((item) => !item.productId || item.quantity <= 0)) {
      addToast("Please select valid products and positive quantities", "error");
      return;
    }

    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/challans`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        customerId: selectedCustomerId,
        products: challanItems,
        status: challanStatus,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to create sales challan", "error");
      return;
    }
    setShowChallanModal(false);
    addToast(`Sales Challan issued successfully (${challanStatus})`);
    loadData();
  };

  const handlePrintPDF = (challanId: string) => {
    window.open(`${API_BASE}/challans/${challanId}/pdf?download=true&token=${encodeURIComponent(token)}`, "_blank");
  };

  // User Management Actions (Admin)
  const handleCreateUser = async () => {
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/users`, {
      method: "POST",
      headers,
      body: JSON.stringify(userForm),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to create user", "error");
      return;
    }
    setShowUserModal(false);
    setUserForm({ name: "", username: "", password: "", role: "Sales" });
    addToast(`User '${data.data.username}' created with '${data.data.role}' role`);
    loadData();
  };

  const handleUpdateUserRole = async (userId: string, newRole: Role) => {
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/users/${userId}/role`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ role: newRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to update role", "error");
      return;
    }
    addToast("User role updated");
    loadData();
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!confirm(`Delete user account '${username}'?`)) return;
    const headers = { Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_BASE}/users/${userId}`, { method: "DELETE", headers });
    const data = await res.json();
    if (!res.ok) {
      addToast(data.message || "Failed to delete user", "error");
      return;
    }
    addToast(`User '${username}' deleted`);
    loadData();
  };

  // Filtered views
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        !customerSearch || [c.name, c.mobile, c.email, c.businessName].join(" ").toLowerCase().includes(customerSearch.toLowerCase());
      const matchesStatus = !customerStatusFilter || c.status === customerStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [customers, customerSearch, customerStatusFilter]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      return !productSearch || [p.name, p.sku, p.category, p.location].join(" ").toLowerCase().includes(productSearch.toLowerCase());
    });
  }, [products, productSearch]);

  const filteredChallans = useMemo(() => {
    return challans.filter((c) => !challanStatusFilter || c.status === challanStatusFilter);
  }, [challans, challanStatusFilter]);

  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.currentStock <= p.minStockAlert);
  }, [products]);

  // Authorization Helpers
  const userRole = user?.role || "Sales";
  const canManageCustomers = userRole === "Admin" || userRole === "Sales";
  const canViewCustomers = userRole === "Admin" || userRole === "Sales" || userRole === "Accounts";
  const canManageProducts = userRole === "Admin" || userRole === "Warehouse";
  const canManageChallans = userRole === "Admin" || userRole === "Sales";
  const canViewChallans = userRole === "Admin" || userRole === "Sales" || userRole === "Accounts";
  const canViewReports = userRole === "Admin" || userRole === "Accounts";
  const isAdmin = userRole === "Admin";

  if (!isLoggedIn) {
    return (
      <div className="login-split-container" data-theme="dark">
        {/* Left Hero Section */}
        <div className="login-hero">
          <div className="login-hero-content">
            <div className="login-hero-logo">🛡️</div>
            <h1 className="login-hero-title">Mini ERP & CRM Portal</h1>
            <p className="login-hero-subtitle">
              Enterprise management workspace for customer relations, inventory, sales invoicing, and role-based security.
            </p>
            <div className="login-hero-features">
              <div className="feature-item">
                <span className="feature-icon">🔒</span>
                <span>Role-Based Access Control (Admin, Sales, Warehouse, Accounts)</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">📦</span>
                <span>Real-Time Inventory Stock Tracking & Audit Logs</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">📈</span>
                <span>Automated Financial Revenue Intelligence & Reports</span>
              </div>
            </div>
            <div className="login-hero-status">
              <span className="status-dot">●</span> Operations Gateway Active
            </div>
          </div>
        </div>

        {/* Right Form Section */}
        <div className="login-form-section">
          <div className="login-form-card">
            <div className="login-card-header">
              <h2>Welcome Back</h2>
              <p>Sign in to access your workspace</p>
            </div>

            <div className="role-switcher-box">
              <div className="role-switcher-header">⚡ One-Click Role Sign-In:</div>
              <div className="role-grid">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => login({ username: "admin", password: "admin123" })}>
                  👑 Admin
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => login({ username: "sales", password: "sales123" })}>
                  💼 Sales
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => login({ username: "warehouse", password: "warehouse123" })}>
                  📦 Warehouse
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => login({ username: "accounts", password: "accounts123" })}>
                  📊 Accounts
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                login();
              }}
            >
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: "16px", padding: "10px" }}>
                Sign In to Portal →
              </button>
            </form>
          </div>
        </div>

        {/* Toasts */}
        <div className="toast-container">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.message}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <header className="navbar">
        {/* Left Zone: Brand Logo & Role Badge */}
        <div className="navbar-brand">
          <span>🛡️</span> Mini ERP & CRM
          <span className={`badge badge-${userRole.toLowerCase()}`}>
            {userRole}
          </span>
        </div>

        {/* Center Zone: Clean Centered Navigation Tabs */}
        <div className="nav-links">
          <button className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`} onClick={() => setActiveTab("dashboard")}>
            📊 Dashboard
          </button>
          {canViewCustomers && (
            <button className={`nav-item ${activeTab === "customers" ? "active" : ""}`} onClick={() => setActiveTab("customers")}>
              👥 Customers
            </button>
          )}
          <button className={`nav-item ${activeTab === "products" ? "active" : ""}`} onClick={() => setActiveTab("products")}>
            📦 Products & Stock
          </button>
          {canViewChallans && (
            <button className={`nav-item ${activeTab === "challans" ? "active" : ""}`} onClick={() => setActiveTab("challans")}>
              📄 Sales Invoices
            </button>
          )}
          {isAdmin && (
            <button className={`nav-item ${activeTab === "users" ? "active" : ""}`} onClick={() => setActiveTab("users")}>
              👥 Users
            </button>
          )}
          {canViewReports && (
            <button className={`nav-item ${activeTab === "reports" ? "active" : ""}`} onClick={() => setActiveTab("reports")}>
              📈 Reports
            </button>
          )}
        </div>

        {/* Right Zone: User Profile Controls */}
        <div className="user-profile">
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>

          <span className="user-name-tag">
            {user?.name}
          </span>

          <select
            value={userRole}
            onChange={(e) => switchRole(e.target.value as Role)}
            className="form-control"
            style={{ width: "auto", padding: "4px 8px", fontSize: "12px", cursor: "pointer" }}
          >
            <option value="Admin">Role: Admin</option>
            <option value="Sales">Role: Sales</option>
            <option value="Warehouse">Role: Warehouse</option>
            <option value="Accounts">Role: Accounts</option>
          </select>

          <button className="btn btn-logout" onClick={logout}>
            🚪 Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>Operations Executive Dashboard</h2>
                <p>Real-time enterprise metrics & data visualisations ({userRole} Workspace)</p>
              </div>
              <div className="quick-actions-bar">
                {canManageCustomers && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handleOpenCustomerModal()}>
                    ➕ Add Customer
                  </button>
                )}
                {canManageProducts && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handleOpenProductModal()}>
                    📦 New Product
                  </button>
                )}
                {canManageChallans && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setSelectedCustomerId(customers[0]?.id || "");
                      setChallanItems([{ productId: products[0]?.id || "", quantity: 1 }]);
                      setShowChallanModal(true);
                    }}
                  >
                    📄 Generate Sales Invoice
                  </button>
                )}
              </div>
            </div>

            {/* Top KPI Cards Grid */}
            <div className="stats-grid">
              {canViewReports && (
                <div className="stat-card" style={{ borderLeft: "4px solid var(--primary)" }}>
                  <div className="stat-value">₹{(revenueSummary?.totalRevenue || 0).toLocaleString()}</div>
                  <div className="stat-label">Total Enterprise Revenue</div>
                </div>
              )}
              {canViewCustomers && (
                <div className="stat-card">
                  <div className="stat-value">{customers.length}</div>
                  <div className="stat-label">Active Customers (CRM)</div>
                </div>
              )}
              <div className="stat-card">
                <div className="stat-value">{products.length}</div>
                <div className="stat-label">Products in Catalog</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: lowStockProducts.length > 0 ? "var(--status-warning-color)" : "var(--text-primary)" }}>
                  {lowStockProducts.length}
                </div>
                <div className="stat-label">Low Stock Alerts</div>
              </div>
              {canViewChallans && (
                <div className="stat-card">
                  <div className="stat-value">{challans.length}</div>
                  <div className="stat-label">Sales Invoices Issued</div>
                </div>
              )}
            </div>

            {/* Low Stock Alerts Banner */}
            {lowStockProducts.length > 0 && (
              <div className="chart-card" style={{ borderLeft: "4px solid var(--status-warning-color)", marginBottom: "20px" }}>
                <h3 style={{ color: "var(--status-warning-color)", fontSize: "15px", marginBottom: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
                  ⚠️ Low Stock Reorder Threshold Alert
                </h3>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
                  The following items are running low on stock and require immediate replenishment:
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        background: "var(--status-warning-bg)",
                        color: "var(--status-warning-color)",
                        border: "1px solid rgba(245, 158, 11, 0.3)",
                        padding: "5px 12px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    >
                      📦 {p.name} — <strong>{p.currentStock} units remaining</strong> (Alert threshold: {p.minStockAlert})
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Data Visualisations Grid Layout */}
            <div className="dashboard-grid">
              {/* Left Column: Visual Charts & Meter Bars */}
              <div>
                {/* Visual SVG Bar Chart: Customer Revenue Breakdown */}
                <div className="chart-card">
                  <div className="chart-header">
                    <div className="chart-title">
                      <h3>📊 Revenue Performance by Customer</h3>
                      <p>Top revenue-contributing client accounts</p>
                    </div>
                    <span className="badge badge-sales">Live Financial Data</span>
                  </div>

                  <div className="chart-container" style={{ padding: "10px 0" }}>
                    {(() => {
                      const data = revenueSummary?.revenueByCustomer || [];
                      const maxVal = Math.max(...data.map((d) => d.totalAmount), 1000);
                      return data.length === 0 ? (
                        <div style={{ padding: "40px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
                          No confirmed revenue invoices recorded yet. Generate sales challans to view visual chart trends.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                          {data.map((item, idx) => {
                            const percentage = Math.min(100, Math.round((item.totalAmount / maxVal) * 100));
                            return (
                              <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", fontWeight: 600 }}>
                                  <span>{item.customerName}</span>
                                  <span style={{ color: "var(--primary)", fontFamily: "JetBrains Mono, monospace" }}>
                                    ₹{item.totalAmount.toLocaleString()} ({percentage}%)
                                  </span>
                                </div>
                                <div className="progress-track">
                                  <div
                                    className="progress-bar-fill"
                                    style={{
                                      width: `${percentage}%`,
                                      background: `linear-gradient(90deg, var(--primary), #6366f1)`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Inventory Stock Health per Category Meter */}
                <div className="chart-card">
                  <div className="chart-header">
                    <div className="chart-title">
                      <h3>📦 Inventory Category Stock Health</h3>
                      <p>Category stock availability vs minimum alert thresholds</p>
                    </div>
                    <span className="badge badge-warehouse">Warehouse Control</span>
                  </div>

                  <div className="category-health-list">
                    {(() => {
                      const categories: Record<string, { totalStock: number; minAlert: number; count: number }> = {};
                      products.forEach((p) => {
                        const cat = p.category || "General";
                        if (!categories[cat]) categories[cat] = { totalStock: 0, minAlert: 0, count: 0 };
                        categories[cat].totalStock += p.currentStock;
                        categories[cat].minAlert += p.minStockAlert;
                        categories[cat].count += 1;
                      });

                      const entries = Object.entries(categories);
                      return entries.length === 0 ? (
                        <div style={{ padding: "20px 0", textAlign: "center", color: "var(--text-muted)" }}>No products cataloged.</div>
                      ) : (
                        entries.map(([catName, data]) => {
                          const healthRatio = data.totalStock / (data.minAlert * 2 || 1);
                          const isWarning = data.totalStock <= data.minAlert;
                          const isHealthy = healthRatio > 1;
                          const barColor = isWarning
                            ? "var(--status-warning-color)"
                            : isHealthy
                            ? "var(--status-active-color)"
                            : "var(--primary)";
                          const fillPct = Math.min(100, Math.round(healthRatio * 50));

                          return (
                            <div key={catName} className="category-health-item">
                              <div className="category-info">
                                <span>{catName} ({data.count} items)</span>
                                <span style={{ color: barColor }}>
                                  {data.totalStock} units in stock {isWarning ? "⚠️ (Low)" : "✓ (Healthy)"}
                                </span>
                              </div>
                              <div className="progress-track">
                                <div
                                  className="progress-bar-fill"
                                  style={{
                                    width: `${fillPct}%`,
                                    background: barColor,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Right Column: CRM Pipeline & Live Activity Feed */}
              <div>
                {/* Customer Status Breakdown Widget */}
                <div className="chart-card">
                  <div className="chart-header">
                    <div className="chart-title">
                      <h3>👥 CRM Lead Pipeline</h3>
                      <p>Customer account status distribution</p>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "6px 0" }}>
                    {(() => {
                      const total = customers.length || 1;
                      const active = customers.filter((c) => c.status === "Active").length;
                      const leads = customers.filter((c) => c.status === "Lead").length;
                      const inactive = customers.filter((c) => c.status === "Inactive").length;

                      const activePct = Math.round((active / total) * 100);
                      const leadsPct = Math.round((leads / total) * 100);
                      const inactivePct = Math.round((inactive / total) * 100);

                      return (
                        <>
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px" }}>
                              <span style={{ fontWeight: 600, color: "var(--status-active-color)" }}>● Active Clients</span>
                              <strong>{active} ({activePct}%)</strong>
                            </div>
                            <div className="progress-track">
                              <div className="progress-bar-fill" style={{ width: `${activePct}%`, background: "var(--status-active-color)" }} />
                            </div>
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px" }}>
                              <span style={{ fontWeight: 600, color: "var(--status-warning-color)" }}>● Sales Leads</span>
                              <strong>{leads} ({leadsPct}%)</strong>
                            </div>
                            <div className="progress-track">
                              <div className="progress-bar-fill" style={{ width: `${leadsPct}%`, background: "var(--status-warning-color)" }} />
                            </div>
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px" }}>
                              <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>● Inactive Accounts</span>
                              <strong>{inactive} ({inactivePct}%)</strong>
                            </div>
                            <div className="progress-track">
                              <div className="progress-bar-fill" style={{ width: `${inactivePct}%`, background: "var(--text-muted)" }} />
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* System Activity & Operations Feed */}
                <div className="chart-card">
                  <div className="chart-header">
                    <div className="chart-title">
                      <h3>⚡ Operations Activity Feed</h3>
                      <p>Recent system transactions & movements</p>
                    </div>
                  </div>

                  <div className="activity-timeline">
                    {challans.slice(0, 3).map((ch) => {
                      const chTotal = ch.products.reduce((acc, item) => acc + (item.totalPrice || item.quantity * item.unitPrice), 0);
                      return (
                        <div key={ch.id} className="timeline-item" style={{ borderLeftColor: ch.status === "Confirmed" ? "var(--status-active-color)" : "var(--status-warning-color)" }}>
                          <span className="timeline-icon">📄</span>
                          <div className="timeline-content">
                            <strong>{ch.challanNumber} — {ch.customerName}</strong>
                            <span style={{ color: "var(--text-secondary)" }}>
                              {ch.status === "Confirmed" ? "Confirmed Invoice" : "Draft Order"} • ₹{chTotal.toLocaleString()}
                            </span>
                            <span className="timeline-time">{new Date(ch.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      );
                    })}

                    {stockMovements.slice(0, 2).map((sm) => (
                      <div key={sm.id} className="timeline-item" style={{ borderLeftColor: sm.movementType === "IN" ? "var(--status-active-color)" : "var(--status-danger-color)" }}>
                        <span className="timeline-icon">📦</span>
                        <div className="timeline-content">
                          <strong>Stock Movement ({sm.movementType})</strong>
                          <span style={{ color: "var(--text-secondary)" }}>
                            {sm.productName}: {sm.movementType === "IN" ? `+${sm.quantityChanged}` : `-${sm.quantityChanged}`} units ({sm.reason})
                          </span>
                          <span className="timeline-time">{new Date(sm.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
{challans.length === 0 && stockMovements.length === 0 && (
                      <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "16px 0" }}>
                        No recent activity recorded yet.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === "customers" && canViewCustomers && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>Customer Directory (CRM)</h2>
                <p>Manage sales leads, active clients, and follow-up history ({userRole} Scope)</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => exportCSV("customers.csv", customers)}>
                  📥 Export CSV
                </button>
                {canManageCustomers && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleOpenCustomerModal()}>
                    ➕ Add Customer
                  </button>
                )}
              </div>
            </div>

            {/* Customers Module Mini KPI Cards */}
            <div className="stats-grid" style={{ marginBottom: "20px" }}>
              <div className="stat-card stat-card-customers">
                <div className="stat-value">{customers.length}</div>
                <div className="stat-label">Total Accounts</div>
              </div>
              <div className="stat-card stat-card-customers">
                <div className="stat-value">
                  {customers.filter((c) => c.status === "Active").length}
                </div>
                <div className="stat-label">Active Clients</div>
              </div>
              <div className="stat-card stat-card-customers">
                <div className="stat-value">
                  {customers.filter((c) => c.status === "Lead").length}
                </div>
                <div className="stat-label">Sales Leads</div>
              </div>
              <div className="stat-card stat-card-customers">
                <div className="stat-value">
                  {customers.filter((c) => c.customerType === "Distributor").length}
                </div>
                <div className="stat-label">Distributors</div>
              </div>
            </div>

            <div className="filter-bar">
              <input
                type="text"
                placeholder="Search by customer name, business, email, phone, or GST number"
                className="form-control"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
              <select
                className="form-control"
                style={{ width: "200px" }}
                value={customerStatusFilter}
                onChange={(e) => setCustomerStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="Lead">Lead</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer Account</th>
                    <th>Business / GST</th>
                    <th>Contact Info</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Follow-Up Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                        No matching customer records found.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div className="avatar-circle">
                              {c.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <strong>{c.name}</strong>
                              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>📍 {c.address}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{c.businessName}</strong>
                          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                            {c.gstNumber ? `🏷️ GST: ${c.gstNumber}` : "No GST Registered"}
                          </div>
                        </td>
                        <td>
                          <div>📱 {c.mobile}</div>
                          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>✉️ {c.email}</div>
                        </td>
                        <td>
                          <span className="badge badge-info">{c.customerType}</span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              c.status === "Active"
                                ? "badge-success"
                                : c.status === "Lead"
                                ? "badge-warning"
                                : "badge-secondary"
                            }`}
                          >
                            ● {c.status}
                          </span>
                        </td>
                        <td>📅 {c.followUpDate}</td>
                        <td>
                          <div style={{ display: "flex", gap: "4px" }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => setViewingCustomer(c)}>
                              👁️ Notes
                            </button>
                            {canManageCustomers && (
                              <button className="btn btn-secondary btn-sm" onClick={() => handleOpenCustomerModal(c)}>
                                ✏️ Edit
                              </button>
                            )}
                            {isAdmin && (
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCustomer(c.id, c.name)}>
                                🗑️
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>Product Catalog & Inventory (ERP)</h2>
                <p>Track stock levels, reorder alerts, and warehouse movements</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => exportCSV("products.csv", products)}>
                  📥 Export CSV
                </button>
                {canManageProducts && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleOpenProductModal()}>
                    ➕ Add Product
                  </button>
                )}
              </div>
            </div>

            {/* Product Module Mini KPI Cards */}
            <div className="stats-grid" style={{ marginBottom: "20px" }}>
              <div className="stat-card stat-card-products">
                <div className="stat-value">{products.length}</div>
                <div className="stat-label">Catalog SKUs</div>
              </div>
              <div className="stat-card stat-card-products">
                <div className="stat-value">
                  {products.reduce((acc, p) => acc + p.currentStock, 0)}
                </div>
                <div className="stat-label">Total Units Stocked</div>
              </div>
              <div className="stat-card stat-card-products">
                <div className="stat-value">
                  {lowStockProducts.length}
                </div>
                <div className="stat-label">Low Stock Alerts</div>
              </div>
              <div className="stat-card stat-card-products">
                <div className="stat-value">
                  {new Set(products.map((p) => p.location)).size}
                </div>
                <div className="stat-label">Warehouse Locations</div>
              </div>
            </div>

            <div className="filter-bar">
              <input
                type="text"
                placeholder="Search by product name, SKU, category, or warehouse location"
                className="form-control"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>SKU Code</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Unit Price</th>
                    <th>Stock Level & Status</th>
                    <th>Location</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                        No inventory items found.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <code>{p.sku}</code>
                        </td>
                        <td>
                          <strong>{p.name}</strong>
                        </td>
                        <td>
                          <span className="badge badge-secondary">{p.category}</span>
                        </td>
                        <td>
                          <span style={{ fontFamily: "JetBrains Mono, monospace", fontWeight: 700 }}>
                            ₹{p.unitPrice.toLocaleString()}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              p.currentStock <= p.minStockAlert ? "badge-danger" : "badge-success"
                            }`}
                          >
                            ● {p.currentStock} units {p.currentStock <= p.minStockAlert ? "(Low Stock)" : ""}
                          </span>
                        </td>
                        <td>📍 {p.location}</td>
                        <td>
                          <div style={{ display: "flex", gap: "4px" }}>
                            {canManageProducts && (
                              <>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setStockProduct(p);
                                    setShowStockModal(true);
                                  }}
                                >
                                  📦 Stock IN/OUT
                                </button>
                                <button className="btn btn-secondary btn-sm" onClick={() => handleOpenProductModal(p)}>
                                  ✏️ Edit
                                </button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleDeleteProduct(p.id, p.name)}>
                                  🗑️
                                </button>
                              </>
                            )}
                            {!canManageProducts && (
                              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Read Only</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Stock Movement Log History (Warehouse, Admin, Accounts) */}
            {(userRole === "Warehouse" || userRole === "Admin" || userRole === "Accounts") && (
              <div style={{ marginTop: "28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 700 }}>📦 Inventory Stock Movement Audit History</h3>
                  <span className="badge badge-warehouse">Live Audit Trail</span>
                </div>

                <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Product Item</th>
                        <th>Movement Type</th>
                        <th>Qty Changed</th>
                        <th>Adjustment Reason</th>
                        <th>Recorded By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockMovements.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: "center", padding: "1.5rem", color: "var(--text-muted)" }}>
                            No stock movement records logged yet.
                          </td>
                        </tr>
                      ) : (
                        stockMovements.map((sm) => (
                          <tr key={sm.id}>
                            <td>{new Date(sm.createdAt).toLocaleString()}</td>
                            <td>
                              <strong>{sm.productName}</strong>
                            </td>
                            <td>
                              <span className={`badge ${sm.movementType === "IN" ? "badge-success" : "badge-danger"}`}>
                                {sm.movementType === "IN" ? "📥 Stock IN" : "📤 Stock OUT"}
                              </span>
                            </td>
                            <td>
                              <strong style={{ color: sm.movementType === "IN" ? "var(--status-active-color)" : "var(--status-danger-color)" }}>
                                {sm.movementType === "IN" ? `+${sm.quantityChanged}` : `-${sm.quantityChanged}`}
                              </strong>
                            </td>
                            <td>{sm.reason}</td>
                            <td>👤 {sm.createdBy}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SALES CHALLANS / INVOICES TAB */}
        {activeTab === "challans" && canViewChallans && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>Sales Challans & Invoices</h2>
                <p>Generate sales orders, confirm challans, and print PDF invoices</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => exportCSV("sales_challans.csv", challans)}>
                  📥 Export CSV
                </button>
                {canManageChallans && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setSelectedCustomerId(customers[0]?.id || "");
                      setChallanItems([{ productId: products[0]?.id || "", quantity: 1 }]);
                      setShowChallanModal(true);
                    }}
                  >
                    ➕ Issue Sales Challan
                  </button>
                )}
              </div>
            </div>

            {/* Challan Module Mini KPI Cards */}
            <div className="stats-grid" style={{ marginBottom: "20px" }}>
              <div className="stat-card stat-card-challans">
                <div className="stat-value">{challans.length}</div>
                <div className="stat-label">Total Challans Issued</div>
              </div>
              <div className="stat-card stat-card-challans">
                <div className="stat-value">
                  {challans.filter((c) => c.status === "Confirmed").length}
                </div>
                <div className="stat-label">Confirmed Invoices</div>
              </div>
              <div className="stat-card stat-card-challans">
                <div className="stat-value">
                  {challans.filter((c) => c.status === "Draft").length}
                </div>
                <div className="stat-label">Draft Orders</div>
              </div>
              <div className="stat-card stat-card-challans">
                <div className="stat-value">
                  ₹
                  {challans
                    .filter((c) => c.status === "Confirmed")
                    .reduce((acc, c) => acc + c.products.reduce((sub, p) => sub + (p.totalPrice || p.quantity * p.unitPrice), 0), 0)
                    .toLocaleString()}
                </div>
                <div className="stat-label">Confirmed Revenue</div>
              </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Challan #</th>
                    <th>Customer Name</th>
                    <th>Purchased Line Items</th>
                    <th>Total Qty</th>
                    <th>Order Status</th>
                    <th>Created Date</th>
                    <th>Invoice Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredChallans.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                        No sales challans recorded. Click "Issue Sales Challan" to create your first invoice.
                      </td>
                    </tr>
                  ) : (
                    filteredChallans.map((ch) => (
                      <tr key={ch.id}>
                        <td>
                          <strong>📄 {ch.challanNumber}</strong>
                        </td>
                        <td>
                          <strong>{ch.customerName}</strong>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                            {ch.products.map((p, idx) => (
                              <span key={idx} className="item-pill">
                                📦 {p.productName} ({p.quantity})
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <strong>{ch.totalQuantity} units</strong>
                        </td>
                        <td>
                          <span className={`badge ${ch.status === "Confirmed" ? "badge-success" : "badge-warning"}`}>
                            ● {ch.status}
                          </span>
                        </td>
                        <td>{new Date(ch.createdAt).toLocaleDateString()}</td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => handlePrintPDF(ch.id)}>
                            🖨️ Download PDF Invoice
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS MANAGEMENT TAB (Admin only) */}
        {activeTab === "users" && isAdmin && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>User Management & RBAC Roles</h2>
                <p>Create accounts and assign operational department permissions</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setShowUserModal(true)}>
                ➕ Create User Account
              </button>
            </div>

            {/* User Module Mini KPI Cards */}
            <div className="stats-grid" style={{ marginBottom: "20px" }}>
              <div className="stat-card stat-card-users">
                <div className="stat-value">{usersList.length}</div>
                <div className="stat-label">User Accounts</div>
              </div>
              <div className="stat-card stat-card-users">
                <div className="stat-value">
                  {usersList.filter((u) => u.role === "Admin").length}
                </div>
                <div className="stat-label">Admin Accounts</div>
              </div>
              <div className="stat-card stat-card-users">
                <div className="stat-value">
                  {usersList.filter((u) => u.role === "Sales").length}
                </div>
                <div className="stat-label">Sales Team</div>
              </div>
              <div className="stat-card stat-card-users">
                <div className="stat-value">
                  {usersList.filter((u) => u.role === "Warehouse").length}
                </div>
                <div className="stat-label">Warehouse Team</div>
              </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>User Profile</th>
                    <th>Username</th>
                    <th>Current Role</th>
                    <th>Modify Department Role</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div className="avatar-circle">
                            {u.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                          </div>
                          <strong>{u.name}</strong>
                        </div>
                      </td>
                      <td><code>{u.username}</code></td>
                      <td>
                        <span className={`badge badge-${u.role.toLowerCase()}`}>{u.role}</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <select
                            value={u.role}
                            className="form-control"
                            style={{ width: "auto", padding: "4px 8px", fontSize: "12px" }}
                            onChange={(e) => handleUpdateUserRole(u.id, e.target.value as Role)}
                          >
                            <option value="Admin">Admin</option>
                            <option value="Sales">Sales</option>
                            <option value="Warehouse">Warehouse</option>
                            <option value="Accounts">Accounts</option>
                          </select>
                          {u.username !== "admin" && (
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.id, u.username)}>
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REPORTS & AUDIT LOGS TAB (Admin, Accounts) */}
        {activeTab === "reports" && canViewReports && (
          <div>
            <div className="page-header">
              <div className="page-title">
                <h2>Financial Reports & Audit Trail</h2>
                <p>Enterprise revenue summaries and system security audit logs</p>
              </div>
            </div>

            {revenueSummary && (
              <div className="stats-grid">
                <div className="stat-card stat-card-reports">
                  <div className="stat-value">
                    ₹{revenueSummary.totalRevenue.toLocaleString()}
                  </div>
                  <div className="stat-label">Confirmed Revenue</div>
                </div>
                <div className="stat-card stat-card-reports">
                  <div className="stat-value">{revenueSummary.totalChallans}</div>
                  <div className="stat-label">Total Sales Invoices</div>
                </div>
                <div className="stat-card stat-card-reports">
                  <div className="stat-value">
                    {revenueSummary.confirmedChallans}
                  </div>
                  <div className="stat-label">Confirmed Orders</div>
                </div>
                <div className="stat-card stat-card-reports">
                  <div className="stat-value">
                    {revenueSummary.draftChallans}
                  </div>
                  <div className="stat-label">Draft Orders</div>
                </div>
              </div>
            )}

            {/* Audit Logs Table (Admin Only) */}
            {isAdmin && (
              <div style={{ marginTop: "28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: 700 }}>🛡️ System Operations Audit Log History</h3>
                  <span className="badge badge-admin">Security Trail</span>
                </div>

                <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Action Type</th>
                        <th>User Account</th>
                        <th>Role</th>
                        <th>Log Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((a) => (
                        <tr key={a.id}>
                          <td>{new Date(a.timestamp).toLocaleString()}</td>
                          <td>
                            <span className="action-tag">{a.action}</span>
                          </td>
                          <td>👤 {a.performedBy}</td>
                          <td>
                            <span className={`badge badge-${a.userRole.toLowerCase()}`}>{a.userRole}</span>
                          </td>
                          <td>{a.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* CUSTOMER MODAL */}
      {showCustomerModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editingCustomer ? "Edit Customer" : "Add New Customer"}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveCustomer();
              }}
            >
              <div className="form-group">
                <label>Customer Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Mobile Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customerForm.mobile}
                    onChange={(e) => setCustomerForm({ ...customerForm, mobile: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Business Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customerForm.businessName}
                    onChange={(e) => setCustomerForm({ ...customerForm, businessName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>GST Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customerForm.gstNumber}
                    onChange={(e) => setCustomerForm({ ...customerForm, gstNumber: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Type</label>
                  <select
                    className="form-control"
                    value={customerForm.customerType}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        customerType: e.target.value as any,
                      })
                    }
                  >
                    <option value="Wholesale">Wholesale</option>
                    <option value="Retail">Retail</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-control"
                    value={customerForm.status}
                    onChange={(e) => setCustomerForm({ ...customerForm, status: e.target.value as any })}
                  >
                    <option value="Lead">Lead</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  className="form-control"
                  value={customerForm.address}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={customerForm.notes}
                  onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCustomerModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEWING CUSTOMER NOTES MODAL */}
      {viewingCustomer && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>CRM History: {viewingCustomer.name}</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>
              Business: {viewingCustomer.businessName} ({viewingCustomer.customerType})
            </p>
            <div style={{ margin: "1rem 0" }}>
              <strong>Initial Notes:</strong>
              <p style={{ background: "var(--bg-input)", padding: "10px", borderRadius: "6px", fontSize: "13px", marginTop: "4px" }}>
                {viewingCustomer.notes}
              </p>
            </div>

            {canManageCustomers && (
              <div className="form-group">
                <label>Add Follow-Up Note</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter discussion notes..."
                    value={newFollowUpNote}
                    onChange={(e) => setNewFollowUpNote(e.target.value)}
                  />
                  <button className="btn btn-primary" onClick={handleAddFollowUpNote}>
                    Append
                  </button>
                </div>
              </div>
            )}

            <h4 style={{ fontSize: "14px", marginTop: "12px" }}>Follow-Up Note History</h4>
            <div style={{ maxHeight: "200px", overflowY: "auto", marginTop: "0.5rem" }}>
              {(!viewingCustomer.followUpHistory || viewingCustomer.followUpHistory.length === 0) && (
                <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>No previous follow-up notes logged.</p>
              )}
              {viewingCustomer.followUpHistory?.map((fn) => (
                <div
                  key={fn.id}
                  style={{
                    background: "var(--bg-input)",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    marginBottom: "8px",
                    fontSize: "13px",
                  }}
                >
                  <div>{fn.note}</div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
                    By {fn.createdBy} on {new Date(fn.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem" }}>
              <button className="btn btn-secondary" onClick={() => setViewingCustomer(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT MODAL */}
      {showProductModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveProduct();
              }}
            >
              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>SKU</label>
                  <input
                    type="text"
                    className="form-control"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    className="form-control"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Unit Price (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={productForm.unitPrice}
                    onChange={(e) => setProductForm({ ...productForm, unitPrice: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Initial Stock</label>
                  <input
                    type="number"
                    className="form-control"
                    value={productForm.currentStock}
                    onChange={(e) => setProductForm({ ...productForm, currentStock: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Alert Threshold</label>
                  <input
                    type="number"
                    className="form-control"
                    value={productForm.minStockAlert}
                    onChange={(e) => setProductForm({ ...productForm, minStockAlert: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Warehouse Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={productForm.location}
                  onChange={(e) => setProductForm({ ...productForm, location: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowProductModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STOCK LOG MODAL */}
      {showStockModal && stockProduct && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Stock IN / Stock OUT Log</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>
              Item: <strong>{stockProduct.name}</strong> (Available Stock: {stockProduct.currentStock})
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveStockLog();
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", margin: "1rem 0" }}>
                <div className="form-group">
                  <label>Movement Type</label>
                  <select
                    className="form-control"
                    value={stockForm.movementType}
                    onChange={(e) => setStockForm({ ...stockForm, movementType: e.target.value as "IN" | "OUT" })}
                  >
                    <option value="IN">Stock IN (Receive)</option>
                    <option value="OUT">Stock OUT (Dispatch)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={stockForm.quantityChanged}
                    onChange={(e) => setStockForm({ ...stockForm, quantityChanged: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Reason / Audit Note</label>
                <input
                  type="text"
                  className="form-control"
                  value={stockForm.reason}
                  onChange={(e) => setStockForm({ ...stockForm, reason: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowStockModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Log Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SALES CHALLAN MODAL */}
      {showChallanModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "580px" }}>
            <h3>Issue Sales Challan / Invoice</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateChallan();
              }}
            >
              <div className="form-group">
                <label>Select Customer</label>
                <select
                  className="form-control"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  required
                >
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.businessName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Challan Status</label>
                <select
                  className="form-control"
                  value={challanStatus}
                  onChange={(e) => setChallanStatus(e.target.value as any)}
                >
                  <option value="Draft">Draft</option>
                  <option value="Confirmed">Confirmed (Auto-reduces inventory stock)</option>
                </select>
              </div>

              <h4 style={{ fontSize: "14px", margin: "12px 0 8px 0" }}>Products & Quantities</h4>
              {challanItems.map((item, idx) => (
                <div key={idx} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                  <select
                    className="form-control"
                    style={{ flex: 2 }}
                    value={item.productId}
                    onChange={(e) => {
                      const updated = [...challanItems];
                      updated[idx].productId = e.target.value;
                      setChallanItems(updated);
                    }}
                    required
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stock: {p.currentStock}) - ₹{p.unitPrice}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    style={{ flex: 1 }}
                    className="form-control"
                    value={item.quantity}
                    onChange={(e) => {
                      const updated = [...challanItems];
                      updated[idx].quantity = Number(e.target.value);
                      setChallanItems(updated);
                    }}
                    required
                  />

                  {challanItems.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setChallanItems(challanItems.filter((_, i) => i !== idx))}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setChallanItems([...challanItems, { productId: "", quantity: 1 }])}
              >
                ➕ Add Item
              </button>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1.5rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowChallanModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate Challan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL (Admin) */}
      {showUserModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Create User Account</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateUser();
              }}
            >
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  className="form-control"
                  value={userForm.username}
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  className="form-control"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Assigned Role</label>
                <select
                  className="form-control"
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })}
                >
                  <option value="Admin">Admin (Full Access)</option>
                  <option value="Sales">Sales (CRM & Challans)</option>
                  <option value="Warehouse">Warehouse (Products & Stock IN/OUT)</option>
                  <option value="Accounts">Accounts (Read-Only & Invoices/Reports)</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowUserModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
