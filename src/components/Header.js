import React, { useContext, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import "../styles/header.css";
import { ThemeContext } from "../context/ThemeContext";
import {
  clearSession,
  getRole,
  getUser,
  isLoggedIn as checkLoggedIn,
} from "../services/auth";

const PHONE = "+917871477770";
const PHONE_LABEL = "+91 78714 77770";

// One list of links per role, used by both the desktop bar and the mobile menu.
const LINKS = {
  guest: [
    { to: "/", label: "Home", icon: "🏠", end: true },
    { to: "/#tariff", label: "Tariff", icon: "🚖", tariff: true },
    { to: "/about", label: "About", icon: "ℹ" },
    { to: "/contact", label: "Contact", icon: "📞" },
  ],
  CUSTOMER: [
    { to: "/", label: "Book a Ride", icon: "🚖", end: true },
    { to: "/booking-history", label: "My Bookings", icon: "📖" },
    { to: "/invoice", label: "Invoices", icon: "🧾" },
    { to: "/contact", label: "Contact", icon: "📞" },
  ],
  DRIVER: [
    { to: "/driver/dashboard", label: "My Trips", icon: "🚕" },
    { to: "/driver/earnings", label: "Earnings", icon: "💰" },
  ],
  ADMIN: [
    { to: "/admin/dashboard", label: "Dashboard", icon: "📊" },
    { to: "/admin/bookings", label: "Bookings", icon: "🚖" },
    { to: "/admin/fleet", label: "Drivers & Cars", icon: "🚗" },
    { to: "/admin/payments", label: "Payments", icon: "💳" },
    { to: "/admin/customers", label: "Customers", icon: "👥" },
  ],
};

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [animateLogo, setAnimateLogo] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useContext(ThemeContext);

  const loggedIn = checkLoggedIn();
  const role = loggedIn ? getRole() : null;
  const user = loggedIn ? getUser() : null;
  const links = LINKS[role] || LINKS.guest;

  // Close the mobile menu whenever the page changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogoClick = () => {
    setAnimateLogo(true);
    setTimeout(() => setAnimateLogo(false), 700);
  };

  const scrollToTariff = () =>
    document.getElementById("tariff")?.scrollIntoView({ behavior: "smooth" });

  const handleTariffClick = (e) => {
    e.preventDefault();
    closeMenu();

    if (location.pathname === "/") {
      scrollToTariff();
    } else {
      navigate("/#tariff");
      setTimeout(scrollToTariff, 300);
    }
  };

  const handleLogout = () => {
    clearSession();
    // Bookings cached in this browser belong to whoever booked them;
    // don't leave them for the next person who logs in on this device.
    localStorage.removeItem("yrdBookings");
    localStorage.removeItem("latestYrdBooking");
    closeMenu();
    navigate("/login", { replace: true });
  };

  const renderLink = (link, withIcon) => {
    const text = withIcon ? `${link.icon} ${link.label}` : link.label;

    if (link.tariff) {
      return (
        <a href="/#tariff" onClick={handleTariffClick}>
          {text}
        </a>
      );
    }

    return (
      <NavLink to={link.to} end={link.end} onClick={closeMenu}>
        {text}
      </NavLink>
    );
  };

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <header className="header">
      <div className="navbar">
        <Link to={loggedIn && role !== "CUSTOMER" ? links[0].to : "/"} className="nav-logo">
          <img
            src="/logo.png"
            alt="YRD TAXI"
            onClick={handleLogoClick}
            className={`company-logo ${animateLogo ? "bounce-logo" : ""}`}
          />
          <span className="nav-logo-text">
            <strong>YRD TAXI</strong>
            <span>Trusted Rides</span>
          </span>
        </Link>

        <nav className="nav-menu" aria-label="Main">
          {links.map((link) => (
            <React.Fragment key={link.to}>{renderLink(link, false)}</React.Fragment>
          ))}
        </nav>

        <div className="nav-actions">
          <a href={`tel:${PHONE}`} className="nav-phone">
            📞 {PHONE_LABEL}
          </a>

          <button className="theme-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "light" ? "🌙" : "☀"}
          </button>

          {loggedIn ? (
            <div className="nav-account">
              <Link to="/profile" className="nav-user" title="My profile">
                👤 {firstName || "Profile"}
              </Link>
              <button className="nav-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="nav-account">
              <Link to="/login" className="nav-user">
                Login
              </Link>
              <Link to="/register" className="nav-register-btn">
                Register
              </Link>
            </div>
          )}
        </div>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          ☰
        </button>
      </div>

      {menuOpen && (
        <>
          <div className="sidebar-overlay" onClick={closeMenu} />

          <aside className="sidebar-menu">
            <div className="sidebar-header">
              <h2>🚖 YRD TAXI</h2>
              <button className="sidebar-close" onClick={closeMenu} aria-label="Close menu">
                ✕
              </button>
            </div>

            {user?.name && <p className="sidebar-user">Hi, {user.name}</p>}

            {links.map((link) => (
              <React.Fragment key={link.to}>{renderLink(link, true)}</React.Fragment>
            ))}

            {loggedIn ? (
              <>
                <Link to="/profile" onClick={closeMenu}>
                  👤 Profile
                </Link>
                <button className="sidebar-logout" onClick={handleLogout}>
                  🚪 Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={closeMenu}>
                  🔐 Login
                </Link>
                <Link to="/register" onClick={closeMenu}>
                  📝 Register
                </Link>
              </>
            )}

            <hr />

            <a href={`tel:${PHONE}`}>📞 {PHONE_LABEL}</a>

            <button className="sidebar-theme" onClick={toggleTheme}>
              {theme === "light" ? "🌙 Dark mode" : "☀ Light mode"}
            </button>
          </aside>
        </>
      )}
    </header>
  );
}

export default Header;
