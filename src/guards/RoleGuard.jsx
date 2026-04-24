import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const RoleGuard = ({ allowedRoles }) => {
  const { user, role, loading } = useAuth();

  if (loading) return <div>Cargando seguridad...</div>;

  // Si no está logueado, al login
  if (!user) return <Navigate to="/login" replace />;

  // Si su rol no está permitido, lo mandamos a una ruta base o error
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default RoleGuard;