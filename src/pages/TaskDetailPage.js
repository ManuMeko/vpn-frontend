// src/pages/TaskDetailPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiAlertCircle,
  FiClock,
  FiUser,
  FiTag,
  FiCalendar,
  FiActivity,
  FiClipboard,
  FiFileText,
  FiTrash2,
  FiCheckCircle,
} from 'react-icons/fi';

import Card from '../components/Card';
import Button from '../components/Button';
import api, { fetchTaskDetail, deleteTask, updateTask } from '../api';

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

function statusBadge(status) {
  const base = {
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.76rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  switch (status) {
    case 'DONE':
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(22,163,74,0.15), rgba(22,101,52,0.8))',
        border: '1px solid rgba(34,197,94,0.8)',
        color: '#bbf7d0',
      };
    case 'IN_PROGRESS':
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(37,99,235,0.8))',
        border: '1px solid rgba(59,130,246,0.9)',
        color: '#bfdbfe',
      };
    case 'BLOCKED':
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(127,29,29,0.85))',
        border: '1px solid rgba(248,113,113,0.9)',
        color: '#fecaca',
      };
    case 'PENDING':
    default:
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(75,85,99,0.25), rgba(31,41,55,0.9))',
        border: '1px solid rgba(148,163,184,0.7)',
        color: '#e5e7eb',
      };
  }
}

function priorityBadge(priority) {
  const base = {
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.76rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  switch (priority) {
    case 'HIGH':
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(127,29,29,0.85))',
        border: '1px solid rgba(248,113,113,0.9)',
        color: '#fecaca',
      };
    case 'LOW':
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(55,65,81,0.3), rgba(17,24,39,0.98))',
        border: '1px solid rgba(148,163,184,0.7)',
        color: '#e5e7eb',
      };
    case 'MEDIUM':
    default:
      return {
        ...base,
        background:
          'linear-gradient(135deg, rgba(234,179,8,0.25), rgba(202,138,4,0.9))',
        border: '1px solid rgba(234,179,8,0.9)',
        color: '#fef9c3',
      };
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

function formatDateTime(val) {
  if (!val) return '—';
  try {
    return new Date(val).toLocaleString('es-ES');
  } catch {
    return String(val);
  }
}

// Normaliza la fecha para usarla en <input type="date" />
function normalizeDateInput(val) {
  if (!val) return '';
  if (typeof val === 'string' && val.length >= 10) {
    return val.slice(0, 10);
  }
  try {
    return new Date(val).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Edición rápida
  const [editStatus, setEditStatus] = useState('PENDING');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [editDeadline, setEditDeadline] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const role = user?.role || null;
  const isAdmin =
    role === 'SUPERADMIN' || role === 'DEPT_ADMIN';
  const canEditTask = !loadingUser && isAdmin;

  const loadUser = async () => {
    try {
      const res = await api.get('/api/auth/me/');
      setUser(res.data || null);
    } catch (err) {
      console.error('Error cargando usuario', err);
    } finally {
      setLoadingUser(false);
    }
  };

  const loadTask = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await fetchTaskDetail(id);
      setTask(data);

      // Inicializamos los campos de edición rápida
      setEditStatus(data.status || 'PENDING');
      setEditPriority(data.priority || 'MEDIUM');
      setEditDeadline(normalizeDateInput(data.deadline));
    } catch (err) {
      console.error('Error cargando detalle de tarea', err);
      setError('No se ha podido cargar la tarea.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
    loadTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleBack = () => {
    navigate('/tasks');
  };

  const handleDelete = async () => {
    if (!task || !canEditTask) return;

    const confirmed = window.confirm(
      '¿Seguro que deseas eliminar esta tarea? Esta acción no se puede deshacer.'
    );
    if (!confirmed) return;

    try {
      setIsDeleting(true);
      setDeleteError('');
      await deleteTask(task.id);
      navigate('/tasks');
    } catch (err) {
      console.error('Error eliminando tarea', err);
      if (err.response && err.response.status === 403) {
        setDeleteError(
          'No tienes permisos para eliminar esta tarea. Solo puede hacerlo un administrador o usuario autorizado.'
        );
      } else {
        setDeleteError(
          'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.'
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQuickSave = async () => {
    if (!task || !canEditTask) return;

    try {
      setIsSaving(true);
      setSaveError('');
      setSaveMessage('');

      const payload = {
        status: editStatus,
        priority: editPriority,
        deadline: editDeadline || null,
      };

      const updated = await updateTask(task.id, payload);
      setTask(updated);
      setEditStatus(updated.status || editStatus);
      setEditPriority(updated.priority || editPriority);
      setEditDeadline(normalizeDateInput(updated.deadline));

      setSaveMessage('Tarea actualizada correctamente.');
    } catch (err) {
      console.error('Error actualizando tarea', err);
      if (err.response && err.response.status === 403) {
        setSaveError(
          'No tienes permisos para actualizar esta tarea. Solo puede hacerlo un administrador o usuario autorizado.'
        );
      } else {
        setSaveError(
          'No se ha podido actualizar la tarea. Inténtalo de nuevo más tarde.'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <p style={{ padding: '2rem' }}>Cargando detalle de la tarea...</p>
    );
  }

  if (error) {
    return (
      <div className="dashboard">
        <div
          style={{
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <Button variant="secondary" onClick={handleBack}>
            <FiArrowLeft style={{ marginRight: 8 }} />
            Volver a tareas
          </Button>
        </div>
        <p
          style={{
            padding: '1.2rem',
            borderRadius: '0.9rem',
            background:
              'linear-gradient(135deg, rgba(127,29,29,0.85), rgba(15,23,42,0.96))',
            border: '1px solid rgba(248,113,113,0.9)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <FiAlertCircle size={18} />
          {error}
        </p>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="dashboard">
      {/* Barra superior: volver + info rápida */}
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
        <Button variant="secondary" onClick={handleBack}>
          <FiArrowLeft style={{ marginRight: 8 }} />
          Volver a tareas
        </Button>

        {/* SUBTÍTULO TAREA #ID (tipo título) */}
        <div
          style={{
            fontSize: '1.05rem',
            fontWeight: 600,
            opacity: 0.9,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          <span>Tarea #{task.id}</span>
          <span>·</span>
          <span>Creada: {formatDateTime(task.created_at)}</span>
        </div>
      </div>

      {/* Mensajes de error/éxito de acciones */}
      {deleteError && (
        <p
          style={{
            marginBottom: '0.6rem',
            padding: '0.9rem 1.1rem',
            borderRadius: '0.9rem',
            background:
              'linear-gradient(135deg, rgba(127,29,29,0.9), rgba(15,23,42,0.96))',
            border: '1px solid rgba(248,113,113,0.9)',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <FiAlertCircle size={18} />
          {deleteError}
        </p>
      )}

      {saveError && (
        <p
          style={{
            marginBottom: '0.6rem',
            padding: '0.9rem 1.1rem',
            borderRadius: '0.9rem',
            background:
              'linear-gradient(135deg, rgba(127,29,29,0.9), rgba(15,23,42,0.96))',
            border: '1px solid rgba(248,113,113,0.9)',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <FiAlertCircle size={18} />
          {saveError}
        </p>
      )}

      {saveMessage && (
        <p
          style={{
            marginBottom: '0.6rem',
            padding: '0.9rem 1.1rem',
            borderRadius: '0.9rem',
            background:
              'linear-gradient(135deg, rgba(22,101,52,0.95), rgba(15,23,42,0.96))',
            border: '1px solid rgba(34,197,94,0.85)',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <FiCheckCircle size={18} />
          {saveMessage}
        </p>
      )}

      {/* Cabecera principal */}
      <h1 style={{ marginBottom: '0.25rem' }}>{task.title}</h1>
      <p style={{ marginBottom: '1.1rem', opacity: 0.82, fontSize: '0.9rem' }}>
        Tarea interna del departamento{' '}
        <strong>{task.department_name || '—'}</strong>. Revisa el estado,
        responsables, fechas clave y el historial de actividad.
      </p>

      {/* GRID PRINCIPAL 2x2 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1.3fr)',
          gap: '1.6rem',
          alignItems: 'flex-start',
        }}
      >
        {/* ==== TARJETA 1: RESUMEN DE LA TAREA ==== */}
        <Card
          title="Resumen de la tarea"
          subtitle="Estado actual, prioridad y responsables principales."
          icon={<FiClipboard size={18} />}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '0.95rem',
              fontSize: '0.84rem',
              marginTop: '0.4rem',
            }}
          >
            {/* Estado */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(148,163,184,0.45)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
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
                <span>Estado</span>
              </div>
              <span style={statusBadge(task.status)}>
                {STATUS_LABELS[task.status] || task.status}
              </span>
            </div>

            {/* Prioridad */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(234,179,8,0.7)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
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
                <FiAlertCircle size={14} />
                <span>Prioridad</span>
              </div>
              <span style={priorityBadge(task.priority)}>
                {PRIORITY_LABELS[task.priority] || task.priority}
              </span>
            </div>

            {/* Departamento */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(56,189,248,0.7)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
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
                <FiTag size={14} />
                <span>Departamento</span>
              </div>
              <div
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#bfdbfe',
                }}
              >
                {task.department_name || '—'}
              </div>
            </div>

            {/* Responsable */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(56,189,248,0.7)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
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
                <FiUser size={14} />
                <span>Responsable</span>
              </div>
              <div
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#e5e7eb',
                }}
              >
                {task.assigned_to_display || 'Sin asignar'}
              </div>
            </div>
          </div>

          {/* Banda inferior con creador */}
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
            <FiUser size={18} />
            <span style={{ opacity: 0.9 }}>
              Creada por{' '}
              <strong>{task.created_by_display || '—'}</strong>.
            </span>
          </div>

          {/* Bloque de acciones rápidas */}
          {canEditTask ? (
            <div
              style={{
                marginTop: '1.1rem',
                padding: '0.85rem 0.95rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(148,163,184,0.55)',
                fontSize: '0.82rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.78rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  opacity: 0.8,
                  marginBottom: '0.55rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <FiActivity size={13} />
                <span>Acciones rápidas</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  alignItems: 'center',
                }}
              >
                <div style={{ minWidth: 180 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      opacity: 0.85,
                      marginBottom: 4,
                    }}
                  >
                    Estado
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: 'rgba(15,23,42,0.95)',
                      borderRadius: '999px',
                      border: '1px solid rgba(75,85,99,0.9)',
                      padding: '0.35rem 0.8rem',
                      fontSize: '0.8rem',
                      color: '#e5e7eb',
                      outline: 'none',
                    }}
                  >
                    <option value="PENDING">Pendiente</option>
                    <option value="IN_PROGRESS">En progreso</option>
                    <option value="BLOCKED">Bloqueada</option>
                    <option value="DONE">Finalizada</option>
                  </select>
                </div>

                <div style={{ minWidth: 180 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      opacity: 0.85,
                      marginBottom: 4,
                    }}
                  >
                    Prioridad
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: 'rgba(15,23,42,0.95)',
                      borderRadius: '999px',
                      border: '1px solid rgba(75,85,99,0.9)',
                      padding: '0.35rem 0.8rem',
                      fontSize: '0.8rem',
                      color: '#e5e7eb',
                      outline: 'none',
                    }}
                  >
                    <option value="HIGH">Alta</option>
                    <option value="MEDIUM">Media</option>
                    <option value="LOW">Baja</option>
                  </select>
                </div>

                <div style={{ minWidth: 190 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      opacity: 0.85,
                      marginBottom: 4,
                    }}
                  >
                    Fecha límite
                  </label>
                  <input
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: 'rgba(15,23,42,0.95)',
                      borderRadius: '999px',
                      border: '1px solid rgba(75,85,99,0.9)',
                      padding: '0.35rem 0.8rem',
                      fontSize: '0.8rem',
                      color: '#e5e7eb',
                      outline: 'none',
                    }}
                  />
                </div>

                <div
                  style={{
                    marginLeft: 'auto',
                    display: 'flex',
                    alignItems: 'flex-end',
                  }}
                >
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleQuickSave}
                    disabled={isSaving}
                    leftIcon={<FiCheckCircle />}
                    style={{
                      borderRadius: '999px',
                      background:
                        'linear-gradient(135deg, #2563eb, #1d4ed8)',
                      borderColor: 'rgba(37,99,235,0.95)',
                      boxShadow: '0 12px 26px rgba(37,99,235,0.55)',
                      fontSize: '0.8rem',
                      paddingInline: '1.1rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isSaving ? 'Guardando…' : 'Guardar cambios'}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                marginTop: '1.1rem',
                padding: '0.85rem 0.95rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(148,163,184,0.55)',
                fontSize: '0.82rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.78rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  opacity: 0.8,
                  marginBottom: '0.45rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <FiActivity size={13} />
                <span>Acciones rápidas</span>
              </div>
              <p
                style={{
                  fontSize: '0.86rem',
                  opacity: 0.9,
                }}
              >
                La actualización de estado, prioridad y fecha límite está
                reservada a los administradores de departamento y al
                superadministrador.
              </p>
            </div>
          )}
        </Card>

        {/* ==== TARJETA 2: FECHAS Y PLANIFICACIÓN ==== */}
        <Card
          title="Fechas y planificación"
          subtitle="Visión de creación, última actualización y fecha límite."
          icon={<FiCalendar size={18} />}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '0.75rem',
              marginTop: '0.4rem',
              fontSize: '0.86rem',
            }}
          >
            {/* Creación */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(148,163,184,0.6)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <FiClock size={16} />
              <div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    opacity: 0.75,
                  }}
                >
                  Fecha de creación
                </div>
                <div style={{ fontWeight: 500 }}>
                  {formatDateTime(task.created_at)}
                </div>
              </div>
            </div>

            {/* Actualización */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
                border: '1px solid rgba(59,130,246,0.7)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <FiActivity size={16} />
              <div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    opacity: 0.75,
                  }}
                >
                  Última actualización
                </div>
                <div style={{ fontWeight: 500 }}>
                  {formatDateTime(task.updated_at)}
                </div>
              </div>
            </div>

            {/* Fecha límite */}
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                background:
                  'radial-gradient(circle at top, rgba(22,101,52,0.95), rgba(15,23,42,0.96))',
                border: '1px solid rgba(34,197,94,0.7)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <FiCalendar size={16} />
              <div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    opacity: 0.8,
                  }}
                >
                  Fecha límite
                </div>
                <div style={{ fontWeight: 600 }}>
                  {formatDate(task.deadline)}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* ==== TARJETA 3: DESCRIPCIÓN ==== */}
        <Card
          title="Descripción"
          subtitle="Contexto, alcance y notas clave de la tarea."
          icon={<FiFileText size={18} />}
        >
          <p
            style={{
              marginTop: '0.5rem',
              fontSize: '0.95rem',
              lineHeight: 1.6,
              color: 'rgba(226,232,240,0.9)',
            }}
          >
            {task.description && task.description.trim().length > 0
              ? task.description
              : 'Sin descripción definida para esta tarea.'}
          </p>
        </Card>

        {/* ==== TARJETA 4: HISTORIAL DE ACTIVIDAD ==== */}
        <Card
          title="Historial de actividad"
          subtitle="Registro de cambios y acciones realizadas sobre la tarea."
          icon={<FiActivity size={18} />}
        >
          {!task.activities || task.activities.length === 0 ? (
            <p
              style={{ marginTop: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}
            >
              No hay actividad registrada todavía.
            </p>
          ) : (
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                marginTop: '0.6rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              {task.activities.map((activity) => (
                <li
                  key={activity.id}
                  style={{
                    paddingLeft: '0.6rem',
                    borderLeft: '2px solid rgba(148,163,184,0.4)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      opacity: 0.8,
                      marginBottom: '0.15rem',
                    }}
                  >
                    <span>{activity.action_type}</span>
                    <span>{formatDateTime(activity.created_at)}</span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      color: '#e5e7eb',
                      marginBottom: '0.1rem',
                    }}
                  >
                    {activity.user_display}
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.88rem',
                      color: 'rgba(209,213,219,0.9)',
                    }}
                  >
                    {activity.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* BOTÓN PRINCIPAL DE ELIMINAR (ABAJO A LA DERECHA) */}
      {canEditTask && (
        <div
          style={{
            marginTop: '1.8rem',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <Button
            variant="secondary"
            onClick={handleDelete}
            disabled={isDeleting}
            leftIcon={<FiTrash2 />}
            style={{
              borderRadius: '999px',
              background:
                'linear-gradient(135deg, rgba(185,28,28,0.95), rgba(248,113,113,0.95))',
              borderColor: 'rgba(248,113,113,0.9)',
              boxShadow: '0 14px 32px rgba(248,113,113,0.65)',
              fontSize: '0.9rem',
              paddingInline: '1.4rem',
              paddingBlock: '0.55rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}
          >
            {isDeleting ? 'Eliminando…' : 'Eliminar tarea'}
          </Button>
        </div>
      )}
    </div>
  );
}

export default TaskDetailPage;
