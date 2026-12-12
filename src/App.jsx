import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ScanLine,
  FileText,
  ShoppingCart,
  TrendingUp,
  Package,
  FileSpreadsheet,
  Bell,
  AlertTriangle,
  UserCircle,
  IndianRupee,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
} from "lucide-react";

import { BrowserRouter, Routes, Route, NavLink, Link } from "react-router-dom";

import BillScanner from "./pages/BillScanner";
import AllBills from "./pages/AllBills";
import Purchase from "./pages/Purchase";
import Sales from "./pages/Sales";
import Inventory from "./pages/Inventory";
import GSTReports from "./pages/GSTReports";
import ExcelReports from "./pages/ExcelReports";
import {
  getLowStockProducts,
  INVENTORY_UPDATED_EVENT,
} from "./utils/inventoryStorage";
import Login from "./pages/Login";


import "./App.css";

// SIDEBAR
function Sidebar() {
  const menuItems = [
    { icon: LayoutDashboard, name: "Dashboard", path: "/" },
    { icon: Package, name: "Inventory", path: "/inventory" },
    { icon: ShoppingCart, name: "Purchase", path: "/purchase" },
    { icon: TrendingUp, name: "Sales", path: "/sales" },
    { icon: ScanLine, name: "Bill Scanner", path: "/scanner" },
    { icon: FileText, name: "All Bills", path: "/all-bills" },
    { icon: FileSpreadsheet, name: "Excel Reports", path: "/excel-reports" },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <FileSpreadsheet size={25} />
        </div>
        <div>
          <h2>Bill2Excel</h2>
          <span>AI MANAGEMENT</span>
        </div>
      </div>

      <p className="menu-label">MAIN MENU</p>

      <nav>
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
              key={item.name}
              end={item.path === "/"}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-footer">
          <div className="footer-logo">B</div>
          <div>
            <strong>Bill2Excel AI</strong>
            <small>Version 1.0.0</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

// HEADER
function Header({ loginId, onSignOut }) {
  const [lowStockProducts, setLowStockProducts] = useState(getLowStockProducts);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    const refreshLowStockProducts = () => {
      setLowStockProducts(getLowStockProducts());
    };

    window.addEventListener(INVENTORY_UPDATED_EVENT, refreshLowStockProducts);
    window.addEventListener("storage", refreshLowStockProducts);

    return () => {
      window.removeEventListener(
        INVENTORY_UPDATED_EVENT,
        refreshLowStockProducts
      );
      window.removeEventListener("storage", refreshLowStockProducts);
    };
  }, []);

  return (
    <header className="top-header">
      <div>
        <h2>Dashboard</h2>
        <p>Welcome back! Here's your business overview.</p>
      </div>

      <div className="header-actions">
        <div className="notification-wrapper">
          <button
            type="button"
            className="icon-button notification-button"
            aria-label={`Notifications: ${lowStockProducts.length} low-stock products`}
            aria-expanded={notificationsOpen}
            aria-haspopup="true"
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <Bell size={20} />
            {lowStockProducts.length > 0 && (
              <span className="notification-count" aria-hidden="true">
                {lowStockProducts.length > 99
                  ? "99+"
                  : lowStockProducts.length}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="notification-panel" role="dialog" aria-label="Notifications">
              <div className="notification-heading">
                <strong>Low Stock Alerts</strong>
                <span>{lowStockProducts.length}</span>
              </div>
              {lowStockProducts.length > 0 ? (
                <ul>
                  {lowStockProducts.map((product) => (
                    <li key={product.id}>
                      <Link
                        to="/inventory"
                        onClick={() => setNotificationsOpen(false)}
                      >
                        <AlertTriangle size={18} aria-hidden="true" />
                        <span>
                          <strong>{product.name}</strong>
                          <small>{product.quantity} units remaining</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="no-stock-notifications">
                  No products are currently low on stock.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="profile-wrapper">
          <button
            type="button"
            className="user-profile"
            aria-label="Open admin profile"
            aria-expanded={profileOpen}
            aria-haspopup="dialog"
            onClick={() => setProfileOpen((open) => !open)}
          >
            <UserCircle size={38} />
            <span>
              <strong>{loginId}</strong>
              <small>Administrator</small>
            </span>
          </button>

          {profileOpen && (
            <div className="profile-menu" role="dialog" aria-label="Profile information">
              <p>Profile information</p>
              <strong>{loginId}</strong>
              <small>Administrator</small>
              {profileError && (
                <small className="profile-error" role="alert">
                  {profileError}
                </small>
              )}
              <button
                type="button"
                onClick={async () => {
                  setProfileError("");
                  try {
                    await onSignOut();
                  } catch (error) {
                    setProfileError(
                      error instanceof Error
                        ? error.message
                        : "Could not sign out."
                    );
                  }
                }}
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// STAT CARD
function StatCard({ title, value, change, icon: Icon, color, down }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div>
          <p>{title}</p>
          <h2>{value}</h2>
        </div>

        <div className={`stat-icon ${color}`}>
          <Icon size={23} />
        </div>
      </div>

      <div className={`stat-change ${down ? "negative" : ""}`}>
        {down ? (
          <ArrowDownRight size={17} />
        ) : (
          <ArrowUpRight size={17} />
        )}
        <strong>{change}</strong>
        <span>from last month</span>
      </div>
    </div>
  );
}

// SALES CHART
function SalesChart() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

  const purchase = [45, 65, 50, 80, 60, 90];
  const sales = [60, 45, 75, 60, 85, 70];

  return (
    <div className="chart-card">
      <div className="section-heading">
        <div>
          <h3>Purchase & Sales Overview</h3>
          <p>Monthly business performance</p>
        </div>

        <select>
          <option>Last 6 months</option>
          <option>Last 12 months</option>
        </select>
      </div>

      <div className="chart">
        <div className="chart-grid">
          <span>100k</span>
          <span>75k</span>
          <span>50k</span>
          <span>25k</span>
          <span>0</span>
        </div>

        <div className="chart-bars">
          {months.map((month, index) => (
            <div className="month-column" key={month}>
              <div className="bars">
                <div
                  className="bar purchase-bar"
                  style={{ height: `${purchase[index]}%` }}
                ></div>

                <div
                  className="bar sales-bar"
                  style={{ height: `${sales[index]}%` }}
                ></div>
              </div>
              <span>{month}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="chart-legend">
        <span>
          <i className="legend-purchase"></i> Purchases
        </span>
        <span>
          <i className="legend-sales"></i> Sales
        </span>
      </div>
    </div>
  );
}

// RECENT BILLS
function RecentBills() {
  const bills = [
    {
      id: "INV-1001",
      supplier: "ABC Traders",
      date: "10 Dec 2026",
      amount: "₹12,500",
      status: "Paid",
    },
    {
      id: "INV-1002",
      supplier: "XYZ Enterprises",
      date: "09 Dec 2026",
      amount: "₹8,400",
      status: "Pending",
    },
    {
      id: "INV-1003",
      supplier: "Shreeji Suppliers",
      date: "08 Dec 2026",
      amount: "₹15,200",
      status: "Paid",
    },
    {
      id: "INV-1004",
      supplier: "Patel Agency",
      date: "07 Dec 2026",
      amount: "₹6,800",
      status: "Pending",
    },
  ];

  return (
    <div className="recent-card">
      <div className="section-heading">
        <div>
          <h3>Recent Bills</h3>
          <p>Your latest uploaded bills</p>
        </div>

        <NavLink to="/all-bills" className="view-button">
          View All
        </NavLink>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Bill Number</th>
              <th>Supplier</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {bills.map((bill) => (
              <tr key={bill.id}>
                <td>{bill.id}</td>
                <td>{bill.supplier}</td>
                <td>{bill.date}</td>
                <td>{bill.amount}</td>
                <td>
                  <span
                    className={`status ${
                      bill.status === "Paid" ? "paid" : "pending"
                    }`}
                  >
                    {bill.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// DASHBOARD
function Dashboard() {
  return (
    <div className="dashboard-content">
      <div className="welcome-section">
        <div>
          <h2>Business Overview</h2>
          <p>Track your bills, purchases, sales and inventory.</p>
        </div>

        <NavLink to="/scanner" className="add-button">
          <Plus size={18} />
          Add New Bill
        </NavLink>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Bills"
          value="125"
          change="+12.5%"
          icon={FileText}
          color="purple"
        />

        <StatCard
          title="Total Purchases"
          value="₹2,50,000"
          change="+8.2%"
          icon={ShoppingCart}
          color="orange"
        />

        <StatCard
          title="Total Sales"
          value="₹3,50,000"
          change="+15.3%"
          icon={IndianRupee}
          color="green"
        />

        <StatCard
          title="Inventory Items"
          value="250"
          change="-2.4%"
          icon={Package}
          color="blue"
          down
        />
      </div>

      <SalesChart />
      <RecentBills />

      <p className="demo-note">
        Demo dashboard data — actual business data will be connected later.
      </p>
    </div>
  );
}

// MAIN APP
function App() {
  const [authState, setAuthState] = useState({
    ready: false,
    authenticated: false,
    loginId: "",
    error: "",
  });

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const response = await fetch("/api/auth/session", {
          credentials: "same-origin",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not check the login session.");
        }
        if (active) {
          setAuthState({
            ready: true,
            authenticated: result.authenticated === true,
            loginId: result.loginId || "",
            error: "",
          });
        }
      } catch (error) {
        if (active) {
          setAuthState({
            ready: true,
            authenticated: false,
            loginId: "",
            error:
              error instanceof Error
                ? error.message
                : "Could not connect to the login server.",
          });
        }
      }
    };

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  const signOut = async () => {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not sign out.");
    }

    setAuthState({
      ready: true,
      authenticated: false,
      loginId: "",
      error: "",
    });
  };

  if (!authState.ready) {
    return (
      <div className="account-login-loading" role="status">
        Checking your login...
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <Login
        authError={authState.error}
        onAuthenticated={(loginId) =>
          setAuthState({
            ready: true,
            authenticated: true,
            loginId,
            error: "",
          })
        }
      />
    );
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Sidebar />

        <main className="main-content">
          <Header loginId={authState.loginId} onSignOut={signOut} />

         <Routes>
  <Route path="/" element={<Dashboard />} />
  <Route path="/scanner" element={<BillScanner />} />
  <Route path="/all-bills" element={<AllBills />} />
  <Route path="/purchase" element={<Purchase />} />
  <Route path="/sales" element={<Sales />} />
  <Route path="/inventory" element={<Inventory />} />
  <Route path="/gst-reports" element={<GSTReports />} />

  {/* Excel Reports */}
  <Route path="/excel-reports" element={<ExcelReports />} />
</Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;