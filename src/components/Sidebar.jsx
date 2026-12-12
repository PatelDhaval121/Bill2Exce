import {
  LayoutDashboard,
  ScanLine,
  FileText,
  ShoppingCart,
  TrendingUp,
  Package,
  Receipt,
  FileSpreadsheet,
  Settings
} from "lucide-react";

function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="logo">
        <h2>Bill2Excel</h2>
      </div>

      <div className="menu">

        <p className="menu-title">MAIN MENU</p>

        <a href="#" className="menu-item active">
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </a>

        <a href="#" className="menu-item">
          <ScanLine size={20} />
          <span>Bill Scanner</span>
        </a>

        <a href="#" className="menu-item">
          <FileText size={20} />
          <span>All Bills</span>
        </a>

        <a href="#" className="menu-item">
          <ShoppingCart size={20} />
          <span>Purchase</span>
        </a>

        <a href="#" className="menu-item">
          <TrendingUp size={20} />
          <span>Sales</span>
        </a>

        <a href="#" className="menu-item">
          <Package size={20} />
          <span>Inventory</span>
        </a>

        <a href="#" className="menu-item">
          <Receipt size={20} />
          <span>GST Reports</span>
        </a>

        <a href="#" className="menu-item">
          <FileSpreadsheet size={20} />
          <span>Excel Reports</span>
        </a>

        <p className="menu-title settings-title">PREFERENCES</p>

        <a href="#" className="menu-item">
          <Settings size={20} />
          <span>Settings</span>
        </a>

      </div>

      <div className="sidebar-footer">
        <p>Bill2Excel</p>
        <small>Version 1.0.0</small>
      </div>

    </aside>
    
  );
}

export default Sidebar;