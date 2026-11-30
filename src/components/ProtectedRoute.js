import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isLoggedIn, getRole, homeForRole } from "../services/auth";

// Usage: <ProtectedRoute roles={["ADMIN"]}><AdminDashboard /></ProtectedRoute>
// Omit "roles" to allow any logged-in user.
function ProtectedRoute({ roles, children }) {
  const location = useLocation();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const role = getRole();

  if (roles && !roles.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  return children;
}

export default ProtectedRoute;
