// src/pages/MyDepartmentPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiLayers,
  FiUsers,
  FiShield,
  FiArrowRight,
  FiUser,
  FiClock,
  FiArrowRightCircle,
  FiHash,
  FiClipboard,
  FiAlertCircle,
  FiCheckCircle,
  FiCalendar,
  FiTag,
} from 'react-icons/fi';

import api, { fetchTasks } from '../api';
import Card from '../components/Card';
import Button from '../components/Button';

function MyDepartmentPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deptTasks, setDeptTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [tasksError, setTasksError] = useState('');

  // ==============================
  // Helpers
  // ==============================
  const formatDateTime = (val) => {
    if (!val) return 'N/D';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  const formatDate = (val) => {
    if (!val) return '—';
    try {
      return new Date(val).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return String(val);
    }
  };

  const getRoleLabel = (role) => {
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

  // SUPERADMIN también se considera admin del departamento
  const isDeptAdmin = (u) =>
    u && (u.role === 'DEPT_ADMIN' || u.role === 'SUPERADMIN');

  const labelPill = (icon, text) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: '0.86rem',
        opacity: 0.92,
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: '999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(37,99,235,0.18)',
        }}
      >
        {icon}
      </span>
      <span style={{ fontWeight: 500 }}>{text}</span>
    </div>
  );

  // ==============================
  // Carga de datos
  // ==============================
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        setTasksError('');
        setDeptTasks([]);

        // Datos del usuario
        const res = await api.get('/api/auth/me/');
        const me = res.data;
        setUser(me);

        // Tareas del departamento (si hay departamento)
        const departmentName =
          me && me.department ? me.department.name : null;

        if (departmentName) {
          try {
            setLoadingTasks(true);
            const tasksData = await fetchTasks();
            const list = (tasksData || []).filter(
              (t) => t.department_name === departmentName
            );
            setDeptTasks(list);
          } catch (errTasks) {
            console.error(
              'Error cargando tareas del departamento desde Mi departamento',
              errTasks
            );
            setTasksError(
              'No se pudieron cargar las tareas del departamento.'
            );
          } finally {
            setLoadingTasks(false);
          }
        }
      } catch (err) {
        console.error('Error cargando datos de Mi departamento', err);
        setError('No se pudieron cargar tus datos de departamento.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // ==============================
  // Navegación
  // ==============================
  const handleGoTasks = () => {
    navigate('/tasks');
  };

  const handleGoTaskDetail = (id) => {
    navigate(`/tasks/${id}`);
  };

  // ==============================
  // Render básico (loading / error)
  // ==============================
  if (loading && !user) {
    return (
      <div className="dashboard">
        <p className="loading">Cargando información de tu departamento...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dashboard">
        <p className="alert alert-danger">
          No se han podido cargar los datos del usuario.
        </p>
      </div>
    );
  }

  // ==============================
  // Render principal
  // ==============================
  const hasDepartment = !!user.department;
  const roleLabel = getRoleLabel(user.role);

  const departmentName = hasDepartment ? user.department.name : 'Sin asignar';
  const departmentCode = hasDepartment ? user.department.code : null;
  const departmentId = hasDepartment ? user.department.id : null;

  const totalDeptTasks = deptTasks.length;
  const countByStatus = {
    PENDING: deptTasks.filter((t) => t.status === 'PENDING').length,
    IN_PROGRESS: deptTasks.filter((t) => t.status === 'IN_PROGRESS').length,
    BLOCKED: deptTasks.filter((t) => t.status === 'BLOCKED').length,
    DONE: deptTasks.filter((t) => t.status === 'DONE').length,
  };

  const upcomingTasks = [...deptTasks]
    .sort((a, b) => {
      const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      return da - db;
    })
    .slice(0, 4);

  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>Mi departamento</h1>
      <p
        style={{
          marginBottom: '1.25rem',
          opacity: 0.85,
          fontSize: '0.9rem',
          maxWidth: '820px',
        }}
      >
        Consulta tu departamento asignado, tu rol dentro de la organización y a
        quién dirigirte ante una incidencia. Desde aquí también puedes acceder a
        tu <strong>espacio de trabajo</strong> para gestionar tareas internas y
        documentos compartidos, así como a tu{' '}
        <strong>perfil de acceso VPN</strong>.
      </p>

      {error && <p className="alert alert-danger">{error}</p>}

      {/* ================================================================== */}
      {/* RESUMEN PRINCIPAL DEL DEPARTAMENTO                                */}
      {/* ================================================================== */}
      <Card
        title="Resumen de departamento"
        subtitle="Información general sobre tu ubicación dentro de la organización."
        icon={<FiLayers size={22} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top left, #0f172a 0, #111827 52%, #020617 100%)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
        }}
      >
        {hasDepartment ? (
          <div
            className="summary-grid"
            style={{ marginTop: 0, gap: '1.1rem' }}
          >
            {/* Nombre del departamento */}
            <div
              className="summary-item"
              style={{
                padding: '0.95rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(30,64,175,0.65), rgba(15,23,42,0.92))',
                border: '1px solid rgba(147,197,253,0.35)',
                boxShadow: '0 12px 26px rgba(30,64,175,0.28)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              {labelPill(<FiLayers size={13} />, 'Nombre del departamento')}
              <strong style={{ fontSize: '1rem' }}>{departmentName}</strong>
            </div>

            {/* Código interno */}
            <div
              className="summary-item"
              style={{
                padding: '0.95rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(71,85,105,0.95), rgba(15,23,42,0.92))',
                border: '1px solid rgba(148,163,184,0.45)',
                boxShadow: '0 12px 26px rgba(71,85,105,0.28)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              {labelPill(<FiHash size={13} />, 'Código interno')}
              <strong style={{ fontSize: '1rem' }}>{departmentCode}</strong>
            </div>

            {/* ID interno */}
            <div
              className="summary-item"
              style={{
                padding: '0.95rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.95), rgba(30,41,59,0.92))',
                border: '1px solid rgba(148,163,184,0.38)',
                boxShadow: '0 12px 26px rgba(15,23,42,0.4)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              {labelPill(<FiLayers size={13} />, 'ID interno')}
              <strong style={{ fontSize: '1rem' }}>{departmentId}</strong>
            </div>

            {/* Rol del usuario en el departamento */}
            <div
              className="summary-item"
              style={{
                padding: '0.95rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(59,130,246,0.9), rgba(15,23,42,0.92))',
                border: '1px solid rgba(59,130,246,0.55)',
                boxShadow: '0 12px 26px rgba(59,130,246,0.32)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              {labelPill(<FiUser size={13} />, 'Tu rol en este departamento')}
              <strong style={{ fontSize: '1rem' }}>{roleLabel}</strong>
            </div>
          </div>
        ) : (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            Actualmente no tienes un departamento asignado. Contacta con el
            equipo de administración para que te asignen uno.
          </p>
        )}

        {/* Franja inferior con datos de sesión */}
        <div
          style={{
            marginTop: '1rem',
            padding: '0.7rem 1rem',
            borderRadius: '999px',
            background:
              'linear-gradient(90deg, rgba(15,23,42,0.9), rgba(30,64,175,0.9))',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.9rem',
          }}
        >
          <FiUser size={18} />
          <span>
            Sesión iniciada como{' '}
            <strong>{user.first_name || user.username}</strong> · Rol en la
            aplicación: <strong>{roleLabel}</strong>
          </span>
        </div>
      </Card>

      {/* ================================================================== */}
      {/* RESPONSABLE, CONTACTO, ADMINISTRACIÓN                             */}
      {/* ================================================================== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1.1fr)',
          gap: '1.6rem',
          alignItems: 'flex-start',
          marginBottom: '1.6rem',
        }}
      >
        {/* RESPONSABLE / ADMIN */}
        <Card
          title="Responsable del departamento"
          subtitle="Persona de referencia ante incidencias o dudas."
          icon={<FiUsers size={20} />}
          style={{
            background:
              'radial-gradient(circle at top, rgba(30,64,175,0.9), rgba(15,23,42,0.96))',
            border: '1px solid rgba(59,130,246,0.75)',
          }}
        >
          {isDeptAdmin(user) ? (
            <>
              <p style={{ fontSize: '0.9rem', marginBottom: '0.6rem' }}>
                Eres el <strong>administrador de este departamento</strong>.
              </p>

              <p
                style={{
                  fontSize: '0.82rem',
                  opacity: 0.85,
                  marginBottom: '0.9rem',
                }}
              >
                Desde aquí puedes acceder rápidamente a la gestión de usuarios y
                departamentos.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.7rem',
                }}
              >
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => navigate('/admin/users')}
                  leftIcon={<FiUsers />}
                >
                  Gestionar usuarios
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate('/admin/departments')}
                  leftIcon={<FiLayers />}
                >
                  Gestionar departamentos
                </Button>
              </div>
            </>
          ) : (
            <>
              {hasDepartment ? (
                <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                  Tu departamento actual es{' '}
                  <strong>{departmentName}</strong>. Ante incidencias
                  relacionadas con la VPN o con tu acceso, contacta con el
                  administrador de tu departamento o con el equipo de
                  seguridad.
                </p>
              ) : (
                <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                  Al no tener un departamento asignado, cualquier incidencia
                  debe comunicarse directamente al equipo de administración.
                </p>
              )}
            </>
          )}
        </Card>

        {/* INFORMACIÓN PERSONAL / ÚLTIMO ACCESO */}
        <Card
          title="Mi información dentro de la VPN"
          subtitle="Resumen de tu cuenta en el sistema."
          icon={<FiShield size={20} />}
          style={{
            background:
              'radial-gradient(circle at top, rgba(24,24,27,0.98), rgba(15,23,42,0.96))',
            border: '1px solid rgba(148,163,184,0.6)',
          }}
        >
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              fontSize: '0.9rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
            }}
          >
            <li>
              <strong>Usuario:</strong> {user.username}
            </li>
            <li>
              <strong>Email:</strong> {user.email || 'No especificado'}
            </li>
            <li>
              <strong>Nombre completo:</strong>{' '}
              {(user.first_name || user.last_name) &&
              `${user.first_name || ''} ${user.last_name || ''}`.trim().length >
                0
                ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                : 'No especificado'}
            </li>
            <li>
              <strong>Rol en la aplicación:</strong> {roleLabel}
            </li>

            <li
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginTop: '0.3rem',
              }}
            >
              <FiClock size={14} />
              <span>
                Último acceso registrado:{' '}
                <strong>{formatDateTime(user.last_login)}</strong>
              </span>
            </li>
          </ul>

          <Button
            type="button"
            variant="secondary"
            leftIcon={<FiArrowRight />}
            style={{ marginTop: '0.9rem' }}
            onClick={() => navigate('/dashboard')}
          >
            Volver al panel principal
          </Button>
        </Card>
      </div>

      {/* ================================================================== */}
      {/* TAREAS DEL DEPARTAMENTO                                           */}
      {/* ================================================================== */}
      <Card
        title="Tareas del departamento"
        subtitle="Resumen rápido de las tareas internas asociadas a tu departamento."
        icon={<FiClipboard size={20} />}
        style={{
          marginBottom: '1.4rem',
          background:
            'radial-gradient(circle at top, rgba(49,46,129,0.95), rgba(15,23,42,0.96))',
          border: '1px solid rgba(129,140,248,0.7)',
        }}
      >
        {tasksError && (
          <p
            className="alert alert-danger"
            style={{ marginBottom: '0.8rem', display: 'flex', gap: 8 }}
          >
            <FiAlertCircle size={16} />
            {tasksError}
          </p>
        )}

        {loadingTasks && (
          <p style={{ fontSize: '0.9rem', opacity: 0.85 }}>
            Cargando tareas del departamento…
          </p>
        )}

        {!loadingTasks && deptTasks.length === 0 && (
          <p style={{ fontSize: '0.9rem', opacity: 0.85 }}>
            No hay tareas registradas para este departamento todavía.
          </p>
        )}

        {!loadingTasks && deptTasks.length > 0 && (
          <>
            {/* Métricas compactas */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '0.8rem',
                marginBottom: '1rem',
                fontSize: '0.8rem',
              }}
            >
              <div
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.8rem',
                  border: '1px solid rgba(148,163,184,0.6)',
                  background:
                    'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <span style={{ opacity: 0.8 }}>Pendientes / En progreso</span>
                <strong style={{ fontSize: '1.05rem' }}>
                  {countByStatus.PENDING + countByStatus.IN_PROGRESS}
                </strong>
              </div>

              <div
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.8rem',
                  border: '1px solid rgba(248,113,113,0.75)',
                  background:
                    'radial-gradient(circle at top, rgba(127,29,29,0.9), rgba(15,23,42,0.96))',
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
                  <FiAlertCircle size={13} />
                  <span>Bloqueadas</span>
                </div>
                <strong style={{ fontSize: '1.05rem' }}>
                  {countByStatus.BLOCKED}
                </strong>
              </div>

              <div
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.8rem',
                  border: '1px solid rgba(34,197,94,0.8)',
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
                  <FiCheckCircle size={13} />
                  <span>Finalizadas</span>
                </div>
                <strong style={{ fontSize: '1.05rem' }}>
                  {countByStatus.DONE}
                </strong>
              </div>
            </div>

            {/* Lista de próximas tareas */}
            <div
              style={{
                fontSize: '0.86rem',
                marginBottom: '0.5rem',
                opacity: 0.85,
              }}
            >
              Próximas tareas del departamento:
            </div>

            <div className="table-wrapper">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th style={{ width: '38%' }}>Título</th>
                    <th style={{ width: '22%' }}>Responsable</th>
                    <th style={{ width: '20%' }}>Fecha límite</th>
                    <th style={{ width: '20%' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingTasks.map((task) => (
                    <tr
                      key={task.id}
                      onClick={() => handleGoTaskDetail(task.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>{task.title}</td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            gap: 6,
                            alignItems: 'center',
                          }}
                        >
                          <FiUser size={13} />
                          {task.assigned_to_display || 'Sin asignar'}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            gap: 6,
                            alignItems: 'center',
                          }}
                        >
                          <FiCalendar size={13} />
                          {formatDate(task.deadline)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${(() => {
                            switch (task.status) {
                              case 'DONE':
                                return 'badge-success';
                              case 'IN_PROGRESS':
                                return 'badge-info';
                              case 'BLOCKED':
                                return 'badge-danger';
                              case 'PENDING':
                              default:
                                return 'badge-secondary';
                            }
                          })()}`}
                        >
                          {task.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                marginTop: '0.9rem',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <Button
                variant="secondary"
                onClick={handleGoTasks}
                leftIcon={<FiArrowRightCircle />}
                style={{ whiteSpace: 'nowrap' }}
              >
                Ver todas las tareas
              </Button>
            </div>
          </>
        )}
      </Card>

      {/* ================================================================== */}
      {/* ESPACIO DE TRABAJO                                                */}
      {/* ================================================================== */}
      <Card
        title="Espacio de trabajo del departamento"
        subtitle="Acceso a tareas internas y documentos compartidos."
        icon={<FiArrowRightCircle size={20} />}
        style={{
          marginBottom: '1.4rem',
          background:
            'radial-gradient(circle at top, rgba(8,47,73,0.98), rgba(15,23,42,0.96))',
          border: '1px solid rgba(56,189,248,0.75)',
        }}
      >
        {hasDepartment ? (
          <>
            <p
              style={{
                fontSize: '0.9rem',
                opacity: 0.9,
                marginBottom: '0.9rem',
                maxWidth: '760px',
              }}
            >
              Desde el espacio de trabajo podrás gestionar las{' '}
              <strong>tareas del departamento</strong> y acceder al{' '}
              <strong>repositorio de documentos</strong> relacionado con la VPN
              corporativa.
            </p>

            <Button
              type="button"
              variant="primary"
              leftIcon={<FiArrowRightCircle />}
              onClick={() => navigate('/my-department/workspace')}
              style={{
                minWidth: 260,
                justifyContent: 'center',
              }}
            >
              Abrir espacio de trabajo
            </Button>
          </>
        ) : (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            Para acceder al espacio de trabajo necesitas tener un departamento
            asignado. Contacta con el administrador para que configure tu
            perfil.
          </p>
        )}
      </Card>

      {/* ================================================================== */}
      {/* ACCESO VPN PERSONAL                                               */}
      {/* ================================================================== */}
      <Card
        title="Mi acceso VPN personal"
        subtitle="Genera y descarga tu perfil de conexión VPN corporativa."
        icon={<FiShield size={20} />}
        style={{
          background:
            'radial-gradient(circle at top, rgba(30,64,175,0.9), rgba(15,23,42,0.96))',
          border: '1px solid rgba(59,130,246,0.75)',
        }}
      >
        {hasDepartment ? (
          <>
            <p
              style={{
                fontSize: '0.9rem',
                opacity: 0.9,
                marginBottom: '0.9rem',
                maxWidth: '760px',
              }}
            >
              Desde esta sección podrás{' '}
              <strong>generar tu perfil VPN</strong> y{' '}
              <strong>descargar el fichero de configuración</strong> para tu
              cliente OpenVPN (u otro software compatible).
            </p>

            <Button
              type="button"
              variant="primary"
              leftIcon={<FiArrowRightCircle />}
              onClick={() => navigate('/my-vpn-profile')}
              style={{
                minWidth: 260,
                justifyContent: 'center',
              }}
            >
              Gestionar mi acceso VPN
            </Button>
          </>
        ) : (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            Para disponer de un perfil VPN necesitas tener un departamento
            asignado. Contacta con el administrador para que configure tu
            departamento y permisos.
          </p>
        )}
      </Card>
    </div>
  );
}

export default MyDepartmentPage;
