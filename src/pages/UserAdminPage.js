// src/pages/UserAdminPage.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiUsers,
  FiUserPlus,
  FiEdit2,
  FiTrash2,
  FiKey,
  FiUserCheck,
  FiRefreshCw,
  FiUser,
  FiMail,
  FiShield,
  FiClock,
  FiXCircle,
  FiAlertTriangle,
  FiMapPin,
  FiLock,
} from 'react-icons/fi';

import api from '../api';
import { generateSecurePassword } from '../utils/passwordGenerator';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function UserAdminPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    department_id: '',
    role: 'EMPLOYEE',
  });

  const [currentUser, setCurrentUser] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);

  const [loadingCreateOrEdit, setLoadingCreateOrEdit] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [expandedUserId, setExpandedUserId] = useState(null);
  const [editingUserId, setEditingUserId] = useState(null);

  // Flag lógico de administración, alineado con DepartmentAdminPage
  const isAdmin =
    currentUser &&
    (currentUser.is_staff ||
      currentUser.is_superuser ||
      currentUser.role === 'SUPERADMIN' ||
      currentUser.role === 'DEPT_ADMIN');

  // ===== Helpers =====
  const formatDateTime = (val) => {
    if (!val) return 'N/D';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  const renderRoleLabel = (role) => {
    switch (role) {
      case 'SUPERADMIN':
        return 'Superadministrador';
      case 'DEPT_ADMIN':
        return 'Administrador de departamento';
      case 'EMPLOYEE':
      default:
        return 'Empleado';
    }
  };

  const renderStaffLabel = (user) => {
    if (user.is_superuser) return 'Superadmin';
    if (user.is_staff) return 'Staff';
    return 'Normal';
  };

  // ============================
  //   CARGA INICIAL
  // ============================
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingUsers(true);
        setError('');
        setMessage('');

        const [meRes, deptRes, usersRes] = await Promise.all([
          api.get('/api/auth/me/'),
          api.get('/api/vpn/departments/'),
          api.get('/api/auth/users/'),
        ]);

        setCurrentUser(meRes.data || null);
        setDepartments(deptRes.data || []);
        setUsers(usersRes.data || []);
      } catch (err) {
        console.error(
          'Error cargando datos para administración de usuarios',
          err
        );
        if (err.response && err.response.status === 401) {
          navigate('/login');
        } else {
          setError(
            'No se pudieron cargar departamentos o usuarios. Revisa tus permisos (debes ser administrador).'
          );
        }
      } finally {
        setLoadingUsers(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reloadUsers = async () => {
    try {
      setLoadingUsers(true);
      const usersRes = await api.get('/api/auth/users/');
      setUsers(usersRes.data || []);
    } catch (err) {
      console.error('Error recargando usuarios', err);
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else {
        setError('No se pudieron recargar los usuarios.');
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  // ============================
  //   DERIVADOS (métricas globales)
  // ============================
  const totalUsers = users.length;
  const totalSuperadmins = users.filter((u) => u.role === 'SUPERADMIN').length;
  const totalDeptAdmins = users.filter((u) => u.role === 'DEPT_ADMIN').length;
  const totalEmployees = users.filter((u) => u.role === 'EMPLOYEE').length;
  const totalWithoutDept = users.filter((u) => !u.department).length;

  // ============================
  //   HANDLERS FORM
  // ============================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      department_id: '',
      role: 'EMPLOYEE',
    });
    setEditingUserId(null);
  };

  const handleGeneratePassword = () => {
    const pwd = generateSecurePassword(14);
    setForm((prev) => ({ ...prev, password: pwd }));
    setMessage('Se ha generado una contraseña segura para el usuario.');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!isAdmin) {
      setError('No tienes permisos para crear o modificar usuarios.');
      return;
    }

    setLoadingCreateOrEdit(true);

    const isEditing = !!editingUserId;

    try {
      const payload = {
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name,
        department_id: form.department_id || null,
        role: form.role,
      };

      if (!isEditing) {
        payload.username = form.username;
      }

      if (!isEditing || form.password) {
        payload.password = form.password;
      }

      if (isEditing) {
        await api.patch(`/api/auth/users/${editingUserId}/`, payload);
        setMessage('Usuario actualizado correctamente.');
      } else {
        await api.post('/api/auth/register/', payload);
        setMessage(
          'Usuario creado correctamente. Recuerda comunicarle la contraseña generada.'
        );
      }

      await reloadUsers();
      resetForm();
    } catch (err) {
      console.error('Error guardando usuario', err);
      if (err.response && err.response.data) {
        const data = err.response.data;
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
          setError(
            `No se pudo guardar el usuario: ${firstKey}: ${JSON.stringify(
              data[firstKey]
            )}`
          );
        } else {
          setError(
            'No se pudo guardar el usuario: ' + JSON.stringify(data)
          );
        }
      } else {
        setError(
          'No se pudo guardar el usuario. Revisa los datos o tus permisos (debes ser administrador).'
        );
      }
    } finally {
      setLoadingCreateOrEdit(false);
    }
  };

  const toggleDetails = (id) => {
    setExpandedUserId((prev) => (prev === id ? null : id));
  };

  // === EDITAR ===
  const handleEditClick = (user, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;

    setEditingUserId(user.id);
    setForm({
      username: user.username || '',
      email: user.email || '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      password: '',
      department_id: user.department ? user.department.id : '',
      role: user.role || 'EMPLOYEE',
    });
    setMessage(
      `Editando al usuario '${user.username}'. Modifica los campos necesarios y guarda los cambios.`
    );
    setError('');
  };

  const handleCancelEdit = () => {
    resetForm();
    setMessage('Edición cancelada. El formulario vuelve a modo creación.');
  };

  // === ELIMINAR ===
  const handleDeleteClick = async (user, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;

    const ok = window.confirm(
      `¿Seguro que quieres eliminar al usuario '${user.username}'? Esta acción no se puede deshacer.`
    );
    if (!ok) return;

    try {
      await api.delete(`/api/auth/users/${user.id}/`);
      await reloadUsers();
      if (editingUserId === user.id) {
        resetForm();
      }
      setMessage(`Usuario '${user.username}' eliminado correctamente.`);
      setError('');
    } catch (err) {
      console.error('Error eliminando usuario', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setError(
          'No se pudo eliminar el usuario: ' + err.response.data.detail
        );
      } else {
        setError('No se pudo eliminar el usuario. Revisa tus permisos.');
      }
    }
  };

  // ============================
  //   RENDER
  // ============================
  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>Gestión de usuarios</h1>
      <p style={{ marginBottom: '1.25rem', opacity: 0.8, fontSize: '0.9rem' }}>
        Desde esta sección puedes revisar todos los usuarios registrados, ver su
        departamento y rol dentro de la aplicación, y dar de alta nuevas
        cuentas de acceso a la VPN. Además, dispones de información básica de
        seguridad por usuario.
      </p>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      {/* === RESUMEN GLOBAL DE USUARIOS / ROLES === */}
      <Card
        title="Resumen global de usuarios"
        subtitle="Distribución de cuentas por rol y asignación a departamentos."
        icon={<FiUsers size={18} />}
        style={{ marginBottom: '1.6rem' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '0.9rem',
            fontSize: '0.84rem',
          }}
        >
          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(148,163,184,0.45)',
              background:
                'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                opacity: 0.85,
              }}
            >
              <FiUsers size={14} />
              <span>Usuarios totales</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {totalUsers}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(56,189,248,0.6)',
              background:
                'radial-gradient(circle at top, rgba(15,23,42,0.96), rgba(8,47,73,0.9))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                opacity: 0.9,
              }}
            >
              <FiShield size={14} />
              <span>Superadministradores</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {totalSuperadmins}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(96,165,250,0.8)',
              background:
                'radial-gradient(circle at top, rgba(30,64,175,0.95), rgba(15,23,42,0.96))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                opacity: 0.9,
              }}
            >
              <FiUserCheck size={14} />
              <span>Admins de departamento</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {totalDeptAdmins}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(34,197,94,0.7)',
              background:
                'radial-gradient(circle at top, rgba(22,101,52,0.9), rgba(15,23,42,0.96))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                opacity: 0.9,
              }}
            >
              <FiUser size={14} />
              <span>Empleados</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {totalEmployees}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(248,250,252,0.45)',
              background:
                'radial-gradient(circle at top, rgba(15,23,42,0.97), rgba(15,23,42,0.93))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                opacity: 0.9,
              }}
            >
              <FiAlertTriangle size={14} />
              <span>Sin departamento asignado</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {totalWithoutDept}
            </div>
          </div>
        </div>
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2.1fr) minmax(0, 1.4fr)',
          gap: '1.75rem',
          alignItems: 'flex-start',
        }}
      >
        {/* === LISTADO DE USUARIOS === */}
        <Card
          title="Listado de usuarios"
          subtitle="Vista general de los usuarios, sus departamentos, roles y datos básicos de seguridad."
          icon={<FiUsers size={18} />}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
              gap: '0.75rem',
              fontSize: '0.82rem',
            }}
          >
            <div style={{ opacity: 0.8 }}>
              <Badge variant="info">
                <FiUsers
                  size={12}
                  style={{ marginRight: 4, verticalAlign: 'middle' }}
                />
                Usuarios totales: {users.length}
              </Badge>
            </div>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FiRefreshCw />}
              onClick={reloadUsers}
              disabled={loadingUsers}
              style={{ width: 'auto', flexShrink: 0 }}
            >
              {loadingUsers ? 'Actualizando…' : 'Recargar lista'}
            </Button>
          </div>

          {loadingUsers ? (
            <div className="loading">Cargando usuarios...</div>
          ) : users.length === 0 ? (
            <p style={{ opacity: 0.7 }}>No hay usuarios registrados todavía.</p>
          ) : (
            <div className="table-wrapper">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th style={{ width: '20%' }}>Usuario</th>
                    <th style={{ width: '25%' }}>Email</th>
                    <th style={{ width: '25%' }}>Departamento</th>
                    <th style={{ width: '15%' }}>Rol</th>
                    {isAdmin && (
                      <th style={{ width: '15%', textAlign: 'right' }}>
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const fullName =
                      u.first_name || u.last_name
                        ? `${u.first_name || ''} ${u.last_name || ''}`.trim()
                        : 'N/D';
                    const deptLabel = u.department
                      ? `${u.department.name} (${u.department.code})`
                      : 'Sin asignar';

                    const actionButtonWidth = {
                      width: '130px',
                      paddingInline: '0.7rem',
                      justifyContent: 'center',
                    };

                    // Estos campos de seguridad pueden no venir en el serializer.
                    const lastIp = u.last_ip || 'N/D';
                    const suspiciousCount =
                      u.suspicious_accesses_last_24h ??
                      u.suspicious_accesses_total ??
                      0;
                    const trustedCount = u.total_trusted_ips ?? 0;

                    return (
                      <React.Fragment key={u.id}>
                        <tr
                          style={{ cursor: 'pointer' }}
                          onClick={() => toggleDetails(u.id)}
                        >
                          <td style={{ fontWeight: 500 }}>{u.username}</td>
                          <td
                            title={u.email || '-'}
                            style={{
                              maxWidth: '260px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {u.email || '-'}
                          </td>
                          <td
                            title={deptLabel}
                            style={{
                              maxWidth: '260px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {deptLabel}
                          </td>

                          {/* Rol: limitamos ancho y usamos elipsis para que no se meta en la columna de acciones */}
                          <td
                            title={renderRoleLabel(u.role)}
                            style={{
                              maxWidth: '160px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {renderRoleLabel(u.role)}
                          </td>

                          {isAdmin && (
                            <td
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                paddingTop: '0.45rem',
                                paddingBottom: '0.45rem',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'flex-end',
                                  gap: '0.45rem',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  leftIcon={<FiEdit2 />}
                                  onClick={(e) => handleEditClick(u, e)}
                                  style={actionButtonWidth}
                                >
                                  Editar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  leftIcon={<FiTrash2 />}
                                  onClick={(e) => handleDeleteClick(u, e)}
                                  style={actionButtonWidth}
                                >
                                  Eliminar
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>

                        {expandedUserId === u.id && (
                          <tr>
                            <td colSpan={isAdmin ? 5 : 4}>
                              <div
                                style={{
                                  marginTop: '0.4rem',
                                  padding: '1rem 1.1rem',
                                  background:
                                    'radial-gradient(circle at top left, #111827 0, #020617 52%, #020617 100%)',
                                  borderRadius: '0.9rem',
                                  fontSize: '0.85rem',
                                  lineHeight: 1.5,
                                  border: '1px solid #1f2937',
                                  boxShadow:
                                    '0 18px 40px rgba(15, 23, 42, 0.95)',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '1rem',
                                    marginBottom: '0.9rem',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.8rem',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: '2.4rem',
                                        height: '2.4rem',
                                        borderRadius: '999px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background:
                                          'radial-gradient(circle at 30% 0, #60a5fa, #1d4ed8)',
                                        boxShadow:
                                          '0 10px 26px rgba(37, 99, 235, 0.65)',
                                      }}
                                    >
                                      <FiUser size={18} />
                                    </div>
                                    <div>
                                      <div
                                        style={{
                                          fontSize: '0.8rem',
                                          opacity: 0.8,
                                          marginBottom: '0.1rem',
                                        }}
                                      >
                                        Ficha del usuario
                                      </div>
                                      <div
                                        style={{
                                          fontWeight: 600,
                                          fontSize: '1rem',
                                        }}
                                      >
                                        {u.username}
                                      </div>
                                      <div
                                        style={{
                                          fontSize: '0.78rem',
                                          opacity: 0.8,
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 6,
                                          marginTop: 2,
                                        }}
                                      >
                                        <FiMail size={12} />
                                        <span>{u.email || 'Sin email'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '0.35rem',
                                      alignItems: 'flex-end',
                                    }}
                                  >
                                    <Badge variant="info">
                                      <FiShield
                                        size={12}
                                        style={{
                                          marginRight: 4,
                                          verticalAlign: 'middle',
                                        }}
                                      />
                                      {renderRoleLabel(u.role)}
                                    </Badge>
                                  </div>
                                </div>

                                <div
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns:
                                      'minmax(0, 1.2fr) minmax(0, 1.1fr)',
                                    gap: '1.2rem',
                                  }}
                                >
                                  <div>
                                    <div
                                      style={{
                                        marginBottom: '0.4rem',
                                        fontSize: '0.78rem',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.08em',
                                        opacity: 0.78,
                                      }}
                                    >
                                      Datos generales
                                    </div>
                                    <div
                                      style={{
                                        display: 'grid',
                                        gridTemplateColumns:
                                          'repeat(auto-fit, minmax(170px, 1fr))',
                                        gap: '0.6rem 1.2rem',
                                      }}
                                    >
                                      <div>
                                        <small style={{ opacity: 0.7 }}>
                                          Nombre completo
                                        </small>
                                        <div>{fullName}</div>
                                      </div>

                                      <div>
                                        <small style={{ opacity: 0.7 }}>
                                          Departamento
                                        </small>
                                        <div>{deptLabel}</div>
                                      </div>

                                      <div>
                                        <small style={{ opacity: 0.7 }}>
                                          Staff / Superadmin
                                        </small>
                                        <div>{renderStaffLabel(u)}</div>
                                      </div>

                                      <div>
                                        <small style={{ opacity: 0.7 }}>
                                          Último acceso
                                        </small>
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                          }}
                                        >
                                          <FiClock size={12} />
                                          <span>
                                            {formatDateTime(u.last_login)}
                                          </span>
                                        </div>
                                      </div>

                                      <div>
                                        <small style={{ opacity: 0.7 }}>
                                          ID interno
                                        </small>
                                        <div>{u.id}</div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <div
                                      style={{
                                        marginBottom: '0.4rem',
                                        fontSize: '0.78rem',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.08em',
                                        opacity: 0.78,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                      }}
                                    >
                                      <FiShield size={13} />
                                      <span>Seguridad del usuario</span>
                                    </div>

                                    <div
                                      style={{
                                        display: 'grid',
                                        gridTemplateColumns:
                                          'repeat(auto-fit, minmax(170px, 1fr))',
                                        gap: '0.6rem 1.1rem',
                                      }}
                                    >
                                      <div
                                        style={{
                                          padding: '0.6rem 0.75rem',
                                          borderRadius: '0.8rem',
                                          border:
                                            '1px solid rgba(56,189,248,0.7)',
                                          background:
                                            'radial-gradient(circle at top, rgba(15,23,42,0.96), rgba(8,47,73,0.9))',
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            fontSize: '0.78rem',
                                            opacity: 0.9,
                                            marginBottom: 4,
                                          }}
                                        >
                                          <FiMapPin size={12} />
                                          <span>Última IP</span>
                                        </div>
                                        <div
                                          style={{
                                            fontSize: '0.9rem',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                          }}
                                        >
                                          {lastIp}
                                        </div>
                                      </div>

                                      <div
                                        style={{
                                          padding: '0.6rem 0.75rem',
                                          borderRadius: '0.8rem',
                                          border: suspiciousCount
                                            ? '1px solid rgba(248,113,113,0.8)'
                                            : '1px solid rgba(34,197,94,0.8)',
                                          background: suspiciousCount
                                            ? 'radial-gradient(circle at top, rgba(127,29,29,0.9), rgba(15,23,42,0.96))'
                                            : 'radial-gradient(circle at top, rgba(22,101,52,0.9), rgba(15,23,42,0.96))',
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            fontSize: '0.78rem',
                                            opacity: 0.9,
                                            marginBottom: 4,
                                          }}
                                        >
                                          <FiAlertTriangle size={12} />
                                          <span>
                                            Accesos sospechosos (24 h)
                                          </span>
                                        </div>
                                        <div
                                          style={{
                                            fontSize: '0.9rem',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                          }}
                                        >
                                          {suspiciousCount}
                                        </div>
                                      </div>

                                      <div
                                        style={{
                                          padding: '0.6rem 0.75rem',
                                          borderRadius: '0.8rem',
                                          border:
                                            '1px solid rgba(56,189,248,0.7)',
                                          background:
                                            'radial-gradient(circle at top, rgba(15,23,42,0.96), rgba(8,47,73,0.9))',
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            fontSize: '0.78rem',
                                            opacity: 0.9,
                                            marginBottom: 4,
                                          }}
                                        >
                                          <FiLock size={12} />
                                          <span>IPs confiables</span>
                                        </div>
                                        <div
                                          style={{
                                            fontSize: '0.9rem',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                          }}
                                        >
                                          {trustedCount}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* === FORMULARIO CREAR / EDITAR === */}
        {isAdmin ? (
          <Card
            title={editingUserId ? 'Editar usuario' : 'Crear nuevo usuario'}
            subtitle={
              editingUserId
                ? 'Modifica los campos necesarios y guarda los cambios.'
                : 'Da de alta nuevas cuentas de acceso para empleados y administradores.'
            }
            icon={
              editingUserId ? (
                <FiUserCheck size={18} />
              ) : (
                <FiUserPlus size={18} />
              )
            }
          >
            {/* Centramos el formulario y le damos margen a izquierda y derecha
                para que los inputs no queden pegados al borde del Card */}
            <form
              className="auth-form"
              onSubmit={handleSubmit}
              style={{
                maxWidth: '520px',
                margin: '0 auto',
                padding: '0 0.75rem',
              }}
            >
              <label>
                Nombre de usuario
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required={!editingUserId}
                  disabled={!!editingUserId}
                />
                {editingUserId && (
                  <small style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                    El nombre de usuario no se puede cambiar.
                  </small>
                )}
              </label>

              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                />
              </label>

              <label>
                Nombre
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                />
              </label>

              <label>
                Apellidos
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                />
              </label>

              <label>
                Departamento
                <select
                  name="department_id"
                  value={form.department_id}
                  onChange={handleChange}
                >
                  <option value="">
                    (Sin departamento asignado por ahora)
                  </option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name} ({dept.code})
                    </option>
                  ))}
                </select>
                <small style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  Más adelante, los permisos de acceso a la VPN se basarán en
                  estos departamentos.
                </small>
              </label>

              <label>
                Rol en la aplicación
                <select name="role" value={form.role} onChange={handleChange}>
                  <option value="EMPLOYEE">Empleado</option>
                  <option value="DEPT_ADMIN">
                    Administrador de departamento
                  </option>
                  <option value="SUPERADMIN">Superadministrador</option>
                </select>
                <small style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  El rol controla qué puede hacer el usuario dentro de esta
                  aplicación de gestión (no confundir con los permisos técnicos
                  de la VPN).
                </small>
              </label>

              <label>
                Contraseña
                <div
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    required={!editingUserId}
                    placeholder={
                      editingUserId
                        ? 'Déjalo en blanco para mantener la contraseña actual'
                        : ''
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    leftIcon={<FiKey />}
                    onClick={handleGeneratePassword}
                    style={{ width: 'auto', flexShrink: 0 }}
                  >
                    Generar segura
                  </Button>
                </div>
                <small style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  {editingUserId
                    ? 'Si dejas este campo vacío, la contraseña del usuario no cambiará.'
                    : 'Puedes modificarla si lo necesitas antes de guardar.'}
                </small>
              </label>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={loadingCreateOrEdit}
                leftIcon={<FiUserCheck />}
              >
                {loadingCreateOrEdit
                  ? editingUserId
                    ? 'Guardando cambios...'
                    : 'Creando usuario...'
                  : editingUserId
                  ? 'Guardar cambios'
                  : 'Crear usuario'}
              </Button>

              {editingUserId && (
                <Button
                  type="button"
                  variant="danger"
                  fullWidth
                  onClick={handleCancelEdit}
                  leftIcon={<FiXCircle />}
                  style={{ marginTop: '0.6rem', width: '100%' }}
                >
                  Cancelar edición
                </Button>
              )}
            </form>
          </Card>
        ) : (
          <Card
            title="Permisos restringidos"
            subtitle="Solo un administrador puede crear, editar o eliminar usuarios."
            icon={<FiXCircle size={18} />}
          >
            <p style={{ fontSize: '0.9rem', opacity: 0.85 }}>
              Puedes consultar la lista de usuarios y sus datos básicos, pero no
              tienes permisos para modificarlos desde esta pantalla. Si
              necesitas cambios, contacta con el administrador del sistema.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default UserAdminPage;
