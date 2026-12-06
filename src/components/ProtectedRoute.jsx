import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../store/authStore.js";

export function ProtectedRoute() {
  const accessToken = useAuth((state) => state.accessToken);
  return accessToken ? <Outlet /> : <Navigate to="/auth" replace />;
}
