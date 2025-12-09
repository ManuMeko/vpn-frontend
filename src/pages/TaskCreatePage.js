// src/pages/TaskCreatePage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiPlus,
  FiAlertCircle,
  FiCalendar,
  FiUser,
  FiTag,
} from 'react-icons/fi';

import Card from '../components/Card';
import Button from '../components/Button';
import {
  createTask,
  fetchDepartments,
  fetchUsers,
} from '../api';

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

function TaskCreatePage() {
  const navigate = useNavigate();

  // Campos formulario
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [priority, setPriority] = useState('MEDIUM');
  const [deadline, setDeadline] = useState('');

  const [departmentId, setDepartmentId] = useState('');
  const [assignedToId, setAssignedToId] = useState('');

  // Datos auxiliares
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);

  // Estados UI
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const loadOptions = async () => {
      setLoading(true);
      setLoadError('');
      try {
        // Cargamos departamentos y usuarios en paralelo
        const [deptData, userData] = await Promise.all([
          fetchDepartments(),
          fetchUsers(),
        ]);

        setDepartments(deptData || []);
        setUsers(userData || []);

        // Si solo hay un departamento, lo preseleccionamos
        if (deptData && deptData.length === 1) {
          setDepartmentId(String(deptData[0].id));
        }
      } catch (err) {
        console.error('Error cargando catálogos para tareas', err);
        setLoadError(
          'No se han podido cargar departamentos y usuarios. Revisa la configuración del sistema.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadOptions();
  }, []);

  const handleBack = () => {
    navigate('/tasks');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('El título de la tarea es obligatorio.');
      return;
    }

    if (!departmentId) {
      setFormError('Selecciona un departamento para asociar la tarea.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      deadline: deadline || null,
      department: parseInt(departmentId, 10),
      assigned_to: assignedToId ? parseInt(assignedToId, 10) : null,
    };

    setSaving(true);
    try {
      const data = await createTask(payload);
      // Redirigimos al detalle de la tarea recién creada
      navigate(`/tasks/${data.id}`);
    } catch (err) {
      console.error('Error creando tarea', err);
      setFormError(
        'No se ha podido crear la tarea. Revisa los datos e inténtalo de nuevo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      {/* Cabecera */}
      <div className="page-header">
        <div className="page-header-left">
          <Button variant="secondary" onClick={handleBack}>
            <FiArrowLeft style={{ marginRight: 8 }} />
            Volver a tareas
          </Button>
        </div>
      </div>

      <Card>
        <div className="task-create-header">
          <div>
            <h1 className="page-title">
              <FiPlus style={{ marginRight: 8 }} />
              Nueva tarea
            </h1>
            <p className="page-subtitle">
              Crea una tarea interna, asígnala a un usuario y define su
              prioridad y fecha objetivo.
            </p>
          </div>
        </div>

        {loading && (
          <div className="table-loading" style={{ marginTop: '1rem' }}>
            <FiCalendar className="loading-icon" />
            <span>Cargando departamentos y usuarios...</span>
          </div>
        )}

        {!loading && loadError && (
          <div className="table-error" style={{ marginTop: '1rem' }}>
            <FiAlertCircle className="error-icon" />
            <span>{loadError}</span>
          </div>
        )}

        {!loading && !loadError && (
          <form className="task-form" onSubmit={handleSubmit}>
            {formError && (
              <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
                {formError}
              </div>
            )}

            <div className="task-form-grid">
              {/* Título */}
              <div className="task-form-field task-form-field--full">
                <label className="task-form-label">Título de la tarea</label>
                <input
                  type="text"
                  className="task-form-input"
                  placeholder="Ej.: Revisar logs de accesos VPN de la última semana"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Descripción */}
              <div className="task-form-field task-form-field--full">
                <label className="task-form-label">Descripción</label>
                <textarea
                  className="task-form-input task-form-textarea"
                  placeholder="Añade contexto, pasos a seguir, enlaces a documentación interna, etc."
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Departamento */}
              <div className="task-form-field">
                <label className="task-form-label">Departamento</label>
                <div className="task-form-control">
                  <FiTag className="task-form-icon" />
                  <select
                    className="task-form-select"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                  >
                    <option value="">Selecciona un departamento</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} {dept.code ? `(${dept.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Asignado a */}
              <div className="task-form-field">
                <label className="task-form-label">Asignar a</label>
                <div className="task-form-control">
                  <FiUser className="task-form-icon" />
                  <select
                    className="task-form-select"
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                  >
                    <option value="">Sin asignar (queda en la bandeja del dept.)</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.full_name || user.username}
                        {user.role ? ` · ${user.role}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Estado */}
              <div className="task-form-field">
                <label className="task-form-label">Estado inicial</label>
                <div className="task-form-control">
                  <select
                    className="task-form-select task-form-select--noicon"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Prioridad */}
              <div className="task-form-field">
                <label className="task-form-label">Prioridad</label>
                <div className="task-form-control">
                  <select
                    className="task-form-select task-form-select--noicon"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fecha límite */}
              <div className="task-form-field">
                <label className="task-form-label">Fecha objetivo</label>
                <div className="task-form-control">
                  <FiCalendar className="task-form-icon" />
                  <input
                    type="date"
                    className="task-form-input task-form-input--date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="task-form-footer">
              <Button
                type="button"
                variant="secondary"
                onClick={handleBack}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
              >
                {saving ? 'Creando tarea...' : 'Crear tarea'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export default TaskCreatePage;
