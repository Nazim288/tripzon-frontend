import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { type AuthRole, useAuth } from "./AuthProvider";

export const ProtectedRoute: React.FC<{
  children: React.ReactElement;
  requiredRole?: AuthRole;
}> = ({ children, requiredRole }) => {
  const { isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/" replace />;
  }

  return children;
};
