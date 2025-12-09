// src/pages/TasksPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiClipboard,
  FiPlus,
  FiAlertCircle,
  FiActivity,
  FiFilter,
  FiTag,
  FiUser,
  FiCalendar,
  FiRefreshCw,
  FiCheckCircle,
  FiTrash2,
} from 'react-icons/fi';

import Card from '../components/Card';
import Button from '../components/Button';
import api, { fetchTasks, deleteTask } from '../api';

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En progreso',
  BLOCKED: 'Bloqueada',
  DONE: 'Finalizada',
};

const PRIORITY_LABELS = {
  HIGH: 'Alta',
  MEDIUM: 'Media',
  LOW: 'Baja',
};

function statusBadgeClass(status) {
  switch (status) {
    case 'DONE':
      return 'badge badge-success';
    case 'IN_PROGRESS':
      return 'badge badge-info';
    case 'BLOCKED':
      return 'badge badge-danger';
    case 'PENDING':
    default:
      return 'badge badge-secondary';
  }
}

function priorityBadgeClass(priority) {
  switch (priority) {
    case 'HIGH':
      return 'badge badge-danger';
    case 'LOW':
      return 'badge badge-secondary';
    case 'MEDIUM':
    default:
      return 'badge badge-warning';
  }
}

function formatDate(val) {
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
}

function TasksPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const [deletingId, setDeletingId] = useState(null);

  const role = user?.role || null;
  const isAdmin = role === 'SUPERADMIN' || role === 'DEPT_ADMIN';
  const canManageTasks = !loadingUser && isAdmin;

  const loadTasks = async () => {
    try {
      setLoading(true);
      setError('');

      const [userRes, data] = await Promise.all([
        api.get('/api/auth/me/'),
        fetchTasks(),
      ]);

      setUser(userRes.data || null);
      setTasks(data || []);
    } catch (err) {
      console.error('Error cargando tareas', err);
      setError('No se han podido cargar las tareas.');
    } finally {
      setLoading(false);
      setLoadingUser(false);
    }
  };

  const reloadTasks = async () => {
    try {
      setLoadingList(true);
      setError('');
      const data = await fetchTasks();
      setTasks(data || []);
    } catch (err) {
      console.error('Error recargando tareas', err);
      setError('No se han podido recargar las tareas.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = () => {
    if (!canManageTasks) return;
    navigate('/tasks/new');
  };

  const handleOpenDetail = (id) => {
    navigate(`/tasks/${id}`);
  };

  const handleDelete = async (event, task) => {
    event.stopPropagation(); // evita navegar al detalle al hacer clic en Eliminar
    if (!task || !canManageTasks) return;

    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar la tarea "${task.title}" (#${task.id})? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(task.id);
      setError('');
      await deleteTask(task.id);
      // Actualizamos lista tras la eliminación
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch (err) {
      console.error('Error eliminando tarea', err);
      if (err.response && err.response.status === 403) {
        setError(
          'No tienes permisos para eliminar esta tarea. Solo puede hacerlo un administrador o usuario autorizado.'
        );
      } else {
        setError(
          'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.'
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  const total = tasks.length;
  const countByStatus = {
    PENDING: tasks.filter((t) => t.status === 'PENDING').length,
    IN_PROGRESS: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    BLOCKED: tasks.filter((t) => t.status === 'BLOCKED').length,
    DONE: tasks.filter((t) => t.status === 'DONE').length,
  };

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
    return true;
  });

  if (loading) {
    return <p style={{ padding: '2rem' }}>Cargando tareas...</p>;
  }

  return (
    <div className="dashboard">
      {/* CABECERA */}
      <div
        style={{
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.75rem',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Tareas</h1>
          <p
            style={{
              marginBottom: 0,
              opacity: 0.82,
              fontSize: '0.9rem',
            }}
          >
            Gestiona las tareas internas de la organización: estado, prioridad,
            responsables y fechas clave.
          </p>
        </div>

        {canManageTasks && (
          <Button
            variant="primary"
            leftIcon={<FiPlus />}
            onClick={handleCreate}
          >
            Nueva tarea
          </Button>
        )}
      </div>

      {error && (
        <p className="alert alert-danger" style={{ marginBottom: '1rem' }}>
          <FiAlertCircle style={{ marginRight: 6 }} />
          {error}
        </p>
      )}

      {/* TARJETAS RESUMEN */}
      <Card
        title="Resumen de tareas"
        subtitle="Estado actual del tablero de tareas."
        icon={<FiClipboard size={18} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top left, #0f172a 0, #111827 52%, #020617 100%)',
          border: '1px solid rgba(148,163,184,0.25)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '0.95rem',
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
                opacity: 0.8,
              }}
            >
              <FiActivity size={14} />
              <span>Pendientes</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {countByStatus.PENDING}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(59,130,246,0.8)',
              background:
                'radial-gradient(circle at top, rgba(37,99,235,0.9), rgba(15,23,42,0.96))',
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
              <FiActivity size={14} />
              <span>En progreso</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {countByStatus.IN_PROGRESS}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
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
              <FiAlertCircle size={14} />
              <span>Bloqueadas</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {countByStatus.BLOCKED}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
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
              <FiCheckCircle size={14} />
              <span>Finalizadas</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {countByStatus.DONE}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '0.9rem',
            padding: '0.55rem 0.85rem',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.83rem',
            background:
              'linear-gradient(90deg, rgba(15,23,42,1), rgba(15,23,42,0.85))',
          }}
        >
          <FiClipboard size={18} />
          <span style={{ opacity: 0.95 }}>
            Tablero con <strong>{total}</strong> tareas activas.
          </span>
        </div>
      </Card>

      {/* LISTADO */}
      <Card
        title="Listado de tareas"
        subtitle="Visualiza y navega por todas las tareas según su estado y prioridad."
        icon={<FiActivity size={18} />}
        style={{
          background:
            'radial-gradient(circle at top, rgba(24,24,27,0.98), rgba(15,23,42,0.96))',
          border: '1px solid rgba(148,163,184,0.6)',
        }}
      >
        <div
          style={{
            marginBottom: '0.9rem',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '0.75rem',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                padding: '0.25rem',
                borderRadius: '999px',
                background:
                  'linear-gradient(90deg, rgba(15,23,42,1), rgba(15,23,42,0.85))',
                border: '1px solid rgba(75,85,99,0.8)',
              }}
            >
              {[
                { id: 'ALL', label: 'Todos' },
                { id: 'PENDING', label: 'Pendientes' },
                { id: 'IN_PROGRESS', label: 'En progreso' },
                { id: 'BLOCKED', label: 'Bloqueadas' },
                { id: 'DONE', label: 'Finalizadas' },
              ].map((opt) => {
                const isActive = statusFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    style={{
                      border: 'none',
                      outline: 'none',
                      cursor: 'pointer',
                      padding: '0.45rem 0.9rem',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: isActive ? 600 : 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: isActive
                        ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
                        : 'transparent',
                      color: isActive ? '#fff' : 'rgba(209,213,219,0.9)',
                      boxShadow: isActive
                        ? '0 10px 25px rgba(37,99,235,0.55)'
                        : 'none',
                      transition: 'all 0.18s ease-out',
                    }}
                  >
                    {opt.id === 'ALL' && <FiFilter size={14} />}
                    {opt.id !== 'ALL' && <FiActivity size={14} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.8rem',
                opacity: 0.9,
              }}
            >
              <FiAlertCircle size={13} />
              <span>Prioridad:</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                style={{
                  backgroundColor: 'rgba(15,23,42,0.95)',
                  borderRadius: '999px',
                  border: '1px solid rgba(75,85,99,0.9)',
                  padding: '0.25rem 0.7rem',
                  fontSize: '0.8rem',
                  color: '#e5e7eb',
                  outline: 'none',
                }}
              >
                <option value="ALL">Todas</option>
                <option value="HIGH">Alta</option>
                <option value="MEDIUM">Media</option>
                <option value="LOW">Baja</option>
              </select>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={reloadTasks}
            disabled={loadingList}
            leftIcon={<FiRefreshCw />}
            style={{ width: 'auto', whiteSpace: 'nowrap' }}
          >
            {loadingList ? 'Actualizando…' : 'Actualizar lista'}
          </Button>
        </div>

        {filteredTasks.length === 0 ? (
          <p style={{ opacity: 0.8, fontSize: '0.9rem' }}>
            No hay tareas que coincidan con los filtros seleccionados.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="logs-table">
              <thead>
                <tr>
                  <th style={{ width: '7%' }}>ID</th>
                  <th style={{ width: '23%' }}>Título</th>
                  <th style={{ width: '12%' }}>Estado</th>
                  <th style={{ width: '11%' }}>Prioridad</th>
                  <th style={{ width: '17%' }}>Departamento</th>
                  <th style={{ width: '15%' }}>Responsable</th>
                  <th style={{ width: '9%' }}>Fecha límite</th>
                  {canManageTasks && <th style={{ width: '6%' }}>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => handleOpenDetail(task.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>#{task.id}</td>
                    <td>{task.title}</td>
                    <td>
                      <span className={statusBadgeClass(task.status)}>
                        {STATUS_LABELS[task.status] || task.status}
                      </span>
                    </td>
                    <td>
                      <span className={priorityBadgeClass(task.priority)}>
                        {PRIORITY_LABELS[task.priority] || task.priority}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 6 }}>
                        <FiTag size={13} />
                        {task.department_name || '—'}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 6 }}>
                        <FiUser size={13} />
                        {task.assigned_to_display || 'Sin asignar'}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 6 }}>
                        <FiCalendar size={13} />
                        {formatDate(task.deadline)}
                      </span>
                    </td>
                    {canManageTasks && (
                      <td
                        onClick={(e) => e.stopPropagation()}
                        style={{ textAlign: 'center' }}
                      >
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, task)}
                          disabled={deletingId === task.id}
                          style={{
                            border: 'none',
                            outline: 'none',
                            cursor:
                              deletingId === task.id ? 'default' : 'pointer',
                            padding: '0.32rem 0.9rem',
                            borderRadius: '999px',
                            background:
                              'linear-gradient(135deg, #dc2626, #b91c1c)',
                            color: '#fee2e2',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            boxShadow: '0 10px 24px rgba(248,113,113,0.55)',
                            transform:
                              deletingId === task.id
                                ? 'scale(0.97)'
                                : 'scale(1)',
                            opacity: deletingId === task.id ? 0.82 : 1,
                            transition: 'all 0.16s ease-out',
                            minWidth: '5.2rem',
                          }}
                        >
                          <FiTrash2 size={13} />
                          {deletingId === task.id ? 'Borrando' : 'Eliminar'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default TasksPage;
