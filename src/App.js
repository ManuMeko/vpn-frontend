// src/App.js
import React, { useEffect, useState } from 'react';
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  FiHome,
  FiShield,
  FiActivity,
  FiUsers,
  FiGrid,
  FiLogOut,
  FiMapPin,
  FiLayers,
  FiKey,
  FiCheckSquare,
} from 'react-icons/fi';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SecurityLogsPage from './pages/SecurityLogsPage';
import UserAdminPage from './pages/UserAdminPage';
import DepartmentAdminPage from './pages/DepartmentAdminPage';
import AuditLogsPage from './pages/AuditLogsPage';
import TrustedIPsPage from './pages/TrustedIPsPage';
import MyDepartmentPage from './pages/MyDepartmentPage';
import MyDepartmentWorkspacePage from './pages/MyDepartmentWorkspacePage';
import MyVPNProfilePage from './pages/MyVPNProfilePage';
import TasksPage from './pages/TasksPage';
import TaskDetailPage from './pages/TaskDetailPage';
import TaskCreatePage from './pages/TaskCreatePage';

import api from './api';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem('accessToken');

  // Cargar usuario actual cuando exista token
  useEffect(() => {
    if (!token) {
      setCurrentUser(null);
      setLoadingUser(false);
      return;
    }

    const fetchUser = async () => {
      setLoadingUser(true);
      try {
        const res = await api.get('/api/auth/me/');
        setCurrentUser(res.data);
      } catch (err) {
        console.error('Error cargando usuario actual', err);
        setCurrentUser(null);
      } finally {
        setLoadingUser(false);
      }
    };

    fetchUser();
  }, [token]);

  const isLoggedIn = !!currentUser;
  const isAdmin =
    currentUser &&
    (currentUser.role === 'DEPT_ADMIN' || currentUser.role === 'SUPERADMIN');

  // ===== CERRAR SESIÓN =====
  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setCurrentUser(null);
    navigate('/login', { replace: true });
  };

  // ===== RUTAS PROTEGIDAS =====
  function RequireAuth({ children }) {
    if (loadingUser) return <div className="loading">Cargando usuario...</div>;
    if (!isLoggedIn)
      return <Navigate to="/login" state={{ from: location }} replace />;
    return children;
  }

  function RequireAdmin({ children }) {
    if (loadingUser) return <div className="loading">Cargando usuario...</div>;
    if (!isLoggedIn)
      return <Navigate to="/login" state={{ from: location }} replace />;
    if (!isAdmin) return <Navigate to="/dashboard" replace />;
    return children;
  }

  const navLinkClass = ({ isActive }) =>
    'nav-link' + (isActive ? ' nav-link-active' : '');

  return (
    <div className="app-layout">
      <header className="app-header">
        <h1>VPN Corporate Access</h1>

        <nav className="top-menu">
          {/* NO logueado → solo Login */}
          {!isLoggedIn && (
            <NavLink to="/login" className={navLinkClass}>
              <FiShield />
              Login
            </NavLink>
          )}

          {/* Logueado → Dashboard */}
          {isLoggedIn && (
            <NavLink to="/dashboard" className={navLinkClass}>
              <FiHome />
              Dashboard
            </NavLink>
          )}

          {/* Logueado → Mi departamento (todos los usuarios autenticados) */}
          {isLoggedIn && (
            <NavLink to="/my-department" className={navLinkClass}>
              <FiLayers />
              Mi departamento
            </NavLink>
          )}

          {/* Logueado → Módulo de tareas internas */}
          {isLoggedIn && (
            <NavLink to="/tasks" className={navLinkClass}>
              <FiCheckSquare />
              Tareas
            </NavLink>
          )}

          {/* Logueado → Mi VPN personal */}
          {isLoggedIn && (
            <NavLink to="/my-vpn-profile" className={navLinkClass}>
              <FiKey />
              Mi VPN
            </NavLink>
          )}

          {/* Logueado → Seguridad y accesos (todos los usuarios autenticados) */}
          {isLoggedIn && (
            <NavLink to="/security/logs" className={navLinkClass}>
              <FiShield />
              Seguridad
            </NavLink>
          )}

          {/* Solo admins → Auditoría / Usuarios / Departamentos / IPs confiables */}
          {isLoggedIn && isAdmin && (
            <>
              <NavLink to="/security/audit" className={navLinkClass}>
                <FiActivity />
                Auditoría
              </NavLink>

              <NavLink to="/security/trusted-ips" className={navLinkClass}>
                <FiMapPin />
                IPs confiables
              </NavLink>

              <NavLink to="/admin/users" className={navLinkClass}>
                <FiUsers />
                Usuarios
              </NavLink>

              <NavLink to="/admin/departments" className={navLinkClass}>
                <FiGrid />
                Departamentos
              </NavLink>
            </>
          )}

          {/* Botón Cerrar sesión */}
          {isLoggedIn && (
            <button onClick={handleLogout} className="logout-btn">
              <FiLogOut />
              Cerrar sesión
            </button>
          )}
        </nav>
      </header>

      <main className="app-main">
        <Routes>
          <Route
            path="/"
            element={
              isLoggedIn ? <Navigate to="/dashboard" replace /> : <LoginPage />
            }
          />

          <Route
            path="/login"
            element={
              isLoggedIn ? <Navigate to="/dashboard" replace /> : <LoginPage />
            }
          />

          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardPage />
              </RequireAuth>
            }
          />

          <Route
            path="/my-department"
            element={
              <RequireAuth>
                <MyDepartmentPage />
              </RequireAuth>
            }
          />

          <Route
            path="/my-department/workspace"
            element={
              <RequireAuth>
                <MyDepartmentWorkspacePage />
              </RequireAuth>
            }
          />

          <Route
            path="/my-vpn-profile"
            element={
              <RequireAuth>
                <MyVPNProfilePage />
              </RequireAuth>
            }
          />

          <Route
            path="/security/logs"
            element={
              <RequireAuth>
                <SecurityLogsPage />
              </RequireAuth>
            }
          />

          <Route
            path="/security/audit"
            element={
              <RequireAdmin>
                <AuditLogsPage />
              </RequireAdmin>
            }
          />

          <Route
            path="/security/trusted-ips"
            element={
              <RequireAdmin>
                <TrustedIPsPage />
              </RequireAdmin>
            }
          />

          <Route
            path="/admin/users"
            element={
              <RequireAdmin>
                <UserAdminPage />
              </RequireAdmin>
            }
          />

          <Route
            path="/admin/departments"
            element={
              <RequireAdmin>
                <DepartmentAdminPage />
              </RequireAdmin>
            }
          />

          {/* TAREAS */}
          <Route
            path="/tasks"
            element={
              <RequireAuth>
                <TasksPage />
              </RequireAuth>
            }
          />

          <Route
            path="/tasks/new"
            element={
              <RequireAuth>
                <TaskCreatePage />
              </RequireAuth>
            }
          />

          <Route
            path="/tasks/:id"
            element={
              <RequireAuth>
                <TaskDetailPage />
              </RequireAuth>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
