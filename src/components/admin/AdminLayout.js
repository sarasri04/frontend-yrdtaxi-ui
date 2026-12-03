import React from "react";
import { NavLink } from "react-router-dom";
import "../../styles/ui.css";

const NAV = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/admin/bookings", label: "Bookings", icon: "🚖" },
  { to: "/admin/fleet", label: "Drivers & Cars", icon: "🚗" },
  { to: "/admin/payments", label: "Payments & Billing", icon: "💳" },
  { to: "/admin/customers", label: "Customers", icon: "👥" },
  { to: "/invoice", label: "Invoices", icon: "🧾" },
  { to: "/admin/routes", label: "Route Pricing", icon: "🛣" },
  { to: "/admin/coupons", label: "Coupons", icon: "🎟" },
];

// Page frame for every admin page: side navigation + title row + content.
function AdminLayout({ title, subtitle, actions, children }) {
  return (
    <div className="admin-shell">
      <nav className="admin-side" aria-label="Admin">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to}>
            <span aria-hidden="true">{item.icon}</span> {item.label}
          </NavLink>
        ))}
      </nav>

      <section className="admin-content">
        <div className="page-head">
          <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="btn-row">{actions}</div>}
        </div>
        {children}
      </section>
    </div>
  );
}

export default AdminLayout;
