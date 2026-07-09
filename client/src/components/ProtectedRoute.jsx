/**
 * ProtectedRoute.jsx
 * ------------------
 * Wraps any route that requires a logged-in user. If there's no token,
 * redirect to /login instead of rendering the page (and hitting APIs
 * that would just 401 anyway).
 */

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}
