import { Search, Bell, UserCircle } from "lucide-react";

function Header() {
  return (
    <header className="header">

      <div className="header-left">
        <h3>Dashboard</h3>
        <p>Welcome back! Here's your business overview.</p>
      </div>

      <div className="header-right">

        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search anything..."
          />
        </div>

        <button className="notification-btn">
          <Bell size={20} />
        </button>

        <div className="profile">
          <UserCircle size={35} />
          <div>
            <h4>Admin User</h4>
            <small>Administrator</small>
          </div>
        </div>

      </div>

    </header>
  );
}

export default Header;