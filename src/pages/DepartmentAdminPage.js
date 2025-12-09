// src/pages/DepartmentAdminPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiLayers,
  FiRefreshCw,
  FiEdit2,
  FiTrash2,
  FiPlusCircle,
  FiUsers,
  FiXCircle,
  FiInfo,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function DepartmentAdminPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [formDept, setFormDept] = useState({
    name: '',
    code: '',
    description: '',
  });

  const [editingId, setEditingId] = useState(null);
  const [expandedDeptId, setExpandedDeptId] = useState(null);

  // Usamos tanto flags de Django como el rol lógico de la app,
  // para que funcione igual con el nuevo esquema de roles.
  const isAdmin =
    user &&
    (user.is_staff ||
      user.is_superuser ||
      user.role === 'SUPERADMIN' ||
      user.role === 'DEPT_ADMIN');

  // ============================
  //   CARGA INICIAL
  // ============================
  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      setMessage('');

      const meRes = await api.get('/api/auth/me/');
      setUser(meRes.data);

      const depRes = await api.get('/api/vpn/departments/');
      setDepartments(depRes.data || []);
    } catch (err) {
      console.error('Error cargando departamentos', err);
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else {
        setError('No se pudieron cargar los departamentos.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================
  //   FORMULARIO (crear/editar)
  // ============================
  const handleChange = (e) => {
    setFormDept({
      ...formDept,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormDept({
      name: '',
      code: '',
      description: '',
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!isAdmin) {
      setError('No tienes permisos para crear o modificar departamentos.');
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        const res = await api.put(
          `/api/vpn/departments/${editingId}/`,
          formDept
        );
        setDepartments((prev) =>
          prev.map((d) => (d.id === editingId ? res.data : d))
        );
        setMessage('Departamento actualizado correctamente.');
      } else {
        const res = await api.post('/api/vpn/departments/', formDept);
        setDepartments((prev) => [res.data, ...prev]);
        setMessage('Departamento creado correctamente.');
      }

      resetForm();
    } catch (err) {
      console.error('Error guardando departamento', err);
      if (err.response && err.response.data) {
        const data = err.response.data;
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
          setError(`${firstKey}: ${data[firstKey]}`);
        } else {
          setError('No se pudo guardar el departamento.');
        }
      } else {
        setError('No se pudo guardar el departamento.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (dept, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;

    setEditingId(dept.id);
    setFormDept({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
    });
    setMessage(`Editando el departamento '${dept.name}'.`);
    setError('');
  };

  const handleCancelEdit = () => {
    resetForm();
    setMessage('Edición cancelada. El formulario vuelve a modo creación.');
  };

  const toggleDetails = (id) => {
    setExpandedDeptId((prev) => (prev === id ? null : id));
  };

  const handleDeleteClick = async (dept, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;

    const ok = window.confirm(
      `¿Seguro que quieres eliminar el departamento '${dept.name}'? Esta acción no se puede deshacer.`
    );
    if (!ok) return;

    try {
      await api.delete(`/api/vpn/departments/${dept.id}/`);

      setDepartments((prev) => prev.filter((d) => d.id !== dept.id));

      if (editingId === dept.id) {
        resetForm();
      }

      setMessage(`Departamento '${dept.name}' eliminado correctamente.`);
      setError('');
    } catch (err) {
      console.error('Error eliminando departamento', err);
      setError('No se pudo eliminar el departamento.');
    }
  };

  // ============================
  //   STATS
  // ============================
  const activeCount = departments.filter((d) => d.is_active !== false).length;
  const inactiveCount = departments.length - activeCount;

  // ============================
  //   RENDER
  // ============================
  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>Gestión de departamentos</h1>
      <p style={{ marginBottom: '1.1rem', opacity: 0.85, fontSize: '0.9rem' }}>
        Desde esta sección se gestionan los departamentos de la organización.
        Más adelante, cada usuario podrá estar asignado a un departamento y los
        permisos de acceso a la VPN se basarán en esta estructura.
      </p>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      {/* ===== RESUMEN GLOBAL DE DEPARTAMENTOS ===== */}
      <Card
        title="Resumen global de departamentos"
        subtitle="Distribución actual de departamentos y estado general de la estructura."
        icon={<FiLayers size={18} />}
        style={{ marginBottom: '1.6rem' }}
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
            <span style={{ opacity: 0.8 }}>Departamentos totales</span>
            <div style={{ fontSize: '1.15rem', fontWeight: 600 }}>
              {departments.length}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border: '1px solid rgba(34,197,94,0.75)',
              background:
                'radial-gradient(circle at top, rgba(22,101,52,0.9), rgba(15,23,42,0.96))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ opacity: 0.9 }}>Departamentos activos</span>
            <div style={{ fontSize: '1.15rem', fontWeight: 600 }}>
              {activeCount}
            </div>
          </div>

          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '0.9rem',
              border:
                inactiveCount > 0
                  ? '1px solid rgba(248,113,113,0.75)'
                  : '1px solid rgba(148,163,184,0.45)',
              background:
                inactiveCount > 0
                  ? 'radial-gradient(circle at top, rgba(127,29,29,0.9), rgba(15,23,42,0.96))'
                  : 'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.93))',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ opacity: 0.9 }}>Departamentos inactivos</span>
            <div style={{ fontSize: '1.15rem', fontWeight: 600 }}>
              {inactiveCount}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '0.8rem',
            fontSize: '0.8rem',
            opacity: 0.85,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <Badge variant="info">Consejo</Badge>
          Procura que la nomenclatura y los códigos de departamento coincidan
          con el organigrama oficial de la empresa. Facilitará futuros informes
          y políticas de acceso.
        </div>
      </Card>

      {/* ===== GRID PRINCIPAL ===== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2.1fr) minmax(0, 1.4fr)',
          gap: '1.75rem',
          alignItems: 'flex-start',
        }}
      >
        {/* === LISTADO DE DEPARTAMENTOS === */}
        <Card
          title="Listado de departamentos"
          subtitle="Vista general de los departamentos configurados. Haz clic en una fila para ver la ficha completa."
          icon={<FiLayers size={18} />}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.9rem',
              gap: '0.75rem',
              fontSize: '0.82rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                alignItems: 'center',
              }}
            >
              <Badge variant="info">
                <FiLayers
                  size={12}
                  style={{ marginRight: 4, verticalAlign: 'middle' }}
                />
                Departamentos totales: {departments.length}
              </Badge>

              <Badge variant="success">Activos: {activeCount}</Badge>

              {inactiveCount > 0 && (
                <Badge variant="danger">Inactivos: {inactiveCount}</Badge>
              )}
            </div>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FiRefreshCw />}
              onClick={loadData}
              disabled={loading}
              style={{ width: 'auto', flexShrink: 0 }}
            >
              {loading ? 'Actualizando…' : 'Recargar lista'}
            </Button>
          </div>

          {loading ? (
            <div className="loading">Cargando departamentos...</div>
          ) : departments.length === 0 ? (
            <p style={{ opacity: 0.7 }}>
              No hay departamentos creados todavía.
            </p>
          ) : (
            <div className="table-wrapper">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th style={{ width: '40%' }}>Nombre</th>
                    <th style={{ width: '20%' }}>Código</th>
                    <th style={{ width: '20%' }}>Estado</th>
                    {isAdmin && (
                      <th style={{ width: '20%', textAlign: 'right' }}>
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => {
                    const isActive = dept.is_active !== false;

                    return (
                      <React.Fragment key={dept.id}>
                        <tr
                          style={{ cursor: 'pointer' }}
                          onClick={() => toggleDetails(dept.id)}
                        >
                          <td
                            style={{
                              fontWeight: 500,
                              verticalAlign: 'top',
                              paddingTop: '0.6rem',
                              paddingBottom: '0.6rem',
                            }}
                          >
                            <div>{dept.name}</div>
                            {dept.description && (
                              <div
                                style={{
                                  fontSize: '0.8rem',
                                  opacity: 0.75,
                                  marginTop: '0.15rem',
                                  maxWidth: '420px',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={dept.description}
                              >
                                {dept.description}
                              </div>
                            )}
                          </td>

                          <td style={{ verticalAlign: 'top' }}>
                            <Badge variant="neutral">{dept.code}</Badge>
                          </td>

                          <td style={{ verticalAlign: 'top' }}>
                            <Badge variant={isActive ? 'success' : 'danger'}>
                              {isActive ? 'Activo' : 'Inactivo'}
                            </Badge>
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
                                  onClick={(e) => handleEditClick(dept, e)}
                                  style={{
                                    width: '140px',
                                    paddingInline: '0.7rem',
                                    justifyContent: 'center',
                                  }}
                                >
                                  Editar
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  leftIcon={<FiTrash2 />}
                                  onClick={(e) => handleDeleteClick(dept, e)}
                                  style={{
                                    width: '140px',
                                    paddingInline: '0.7rem',
                                    justifyContent: 'center',
                                  }}
                                >
                                  Eliminar
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>

                        {/* FICHA DETALLADA DEL DEPARTAMENTO */}
                        {expandedDeptId === dept.id && (
                          <tr>
                            <td colSpan={isAdmin ? 4 : 3}>
                              <div
                                style={{
                                  marginTop: '0.45rem',
                                  padding: '1.15rem 1.25rem',
                                  background:
                                    'radial-gradient(circle at top left, #111827 0, #020617 52%, #020617 100%)',
                                  borderRadius: '1rem',
                                  fontSize: '0.86rem',
                                  lineHeight: 1.55,
                                  border: '1px solid #1f2937',
                                  boxShadow:
                                    '0 18px 40px rgba(15, 23, 42, 0.95)',
                                }}
                              >
                                {/* Cabecera de la ficha */}
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    gap: '1.5rem',
                                    marginBottom: '0.9rem',
                                  }}
                                >
                                  {/* Bloque izquierda: título + tags */}
                                  <div>
                                    <div
                                      style={{
                                        fontSize: '0.78rem',
                                        opacity: 0.8,
                                        marginBottom: '0.1rem',
                                        letterSpacing: '0.06em',
                                        textTransform: 'uppercase',
                                      }}
                                    >
                                      Ficha del departamento
                                    </div>
                                    <div
                                      style={{
                                        fontWeight: 600,
                                        fontSize: '1.1rem',
                                      }}
                                    >
                                      {dept.name}
                                    </div>

                                    <div
                                      style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: '0.45rem',
                                        marginTop: '0.5rem',
                                        alignItems: 'center',
                                      }}
                                    >
                                      <Badge variant="neutral">
                                        Código: {dept.code}
                                      </Badge>
                                      <Badge variant="neutral">
                                        ID interno: {dept.id}
                                      </Badge>
                                    </div>
                                  </div>

                                  {/* Bloque derecha: estado + mini-meta */}
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'flex-end',
                                      gap: '0.4rem',
                                    }}
                                  >
                                    <Badge
                                      variant={
                                        dept.is_active !== false
                                          ? 'success'
                                          : 'danger'
                                      }
                                    >
                                      {dept.is_active !== false
                                        ? 'Activo'
                                        : 'Inactivo'}
                                    </Badge>

                                    <Badge variant="neutral">
                                      <FiLayers
                                        size={12}
                                        style={{
                                          marginRight: 4,
                                          verticalAlign: 'middle',
                                        }}
                                      />
                                      Nodo de estructura VPN
                                    </Badge>
                                  </div>
                                </div>

                                {/* Banda resumen usuarios */}
                                <div
                                  style={{
                                    marginBottom: '1rem',
                                    padding: '0.55rem 0.75rem',
                                    borderRadius: '999px',
                                    background:
                                      'linear-gradient(90deg, rgba(15,23,42,0.6), rgba(15,23,42,0.9))',
                                    border:
                                      '1px solid rgba(148, 163, 184, 0.35)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    maxWidth: '540px',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: 26,
                                      height: 26,
                                      borderRadius: '999px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      background:
                                        'radial-gradient(circle at 30% 0, #38bdf8, #0ea5e9)',
                                      boxShadow:
                                        '0 10px 24px rgba(14, 165, 233, 0.55)',
                                    }}
                                  >
                                    <FiUsers size={14} />
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.8rem',
                                      opacity: 0.9,
                                    }}
                                  >
                                    Los usuarios asociados a este departamento
                                    se gestionan desde la pantalla de usuarios.
                                  </span>
                                </div>

                                {/* Cuerpo en dos columnas */}
                                <div
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns:
                                      'minmax(0, 1.15fr) minmax(0, 1.1fr)',
                                    gap: '1.4rem',
                                  }}
                                >
                                  {/* Descripción */}
                                  <div>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        marginBottom: 4,
                                      }}
                                    >
                                      <span
                                        style={{
                                          opacity: 0.7,
                                          textTransform: 'uppercase',
                                          letterSpacing: '0.05em',
                                          fontSize: '0.72rem',
                                        }}
                                      >
                                        Descripción
                                      </span>
                                    </div>
                                    <div style={{ marginTop: 2 }}>
                                      {dept.description ||
                                        'Sin descripción definida.'}
                                    </div>
                                  </div>

                                  {/* Notas */}
                                  <div>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        marginBottom: 4,
                                      }}
                                    >
                                      <span
                                        style={{
                                          opacity: 0.7,
                                          textTransform: 'uppercase',
                                          letterSpacing: '0.05em',
                                          fontSize: '0.72rem',
                                        }}
                                      >
                                        Notas
                                      </span>
                                    </div>

                                    <div
                                      style={{
                                        display: 'flex',
                                        gap: 10,
                                        alignItems: 'flex-start',
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: 30,
                                          height: 30,
                                          borderRadius: '0.9rem',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          background:
                                            'radial-gradient(circle at 30% 0, #a855f7, #7c3aed)',
                                          boxShadow:
                                            '0 12px 26px rgba(124, 58, 237, 0.55)',
                                          marginTop: 2,
                                        }}
                                      >
                                        <FiInfo size={15} />
                                      </div>
                                      <p
                                        style={{
                                          margin: 0,
                                          opacity: 0.9,
                                          fontSize: '0.83rem',
                                        }}
                                      >
                                        Este departamento se utilizará como nodo
                                        lógico para organizar a los usuarios y
                                        aplicar políticas de acceso a la VPN.
                                        Ajusta su nombre y código para que
                                        encajen con la estructura oficial de la
                                        empresa (organigrama, unidades de
                                        negocio, etc.).
                                      </p>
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
            title={
              editingId ? 'Editar departamento' : 'Crear nuevo departamento'
            }
            subtitle={
              editingId
                ? 'Modifica los campos necesarios y guarda los cambios.'
                : 'Da de alta nuevos departamentos internos para organizar a los usuarios.'
            }
            icon={editingId ? <FiLayers size={18} /> : <FiPlusCircle size={18} />}
          >
            {/* wrapper para añadir margen a la derecha y simetría visual */}
            <div style={{ paddingRight: '1rem' }}>
              <form className="auth-form" onSubmit={handleSubmit}>
                <label>
                  Nombre
                  <input
                    name="name"
                    value={formDept.name}
                    onChange={handleChange}
                    placeholder="Ejemplo: IT, Contabilidad, RRHH"
                    required
                  />
                </label>

                <label>
                  Código
                  <input
                    name="code"
                    value={formDept.code}
                    onChange={handleChange}
                    placeholder="Ejemplo: IT, FIN, HR"
                    required
                  />
                </label>

                <label>
                  Descripción
                  <input
                    name="description"
                    value={formDept.description}
                    onChange={handleChange}
                    placeholder="Descripción breve (opcional)"
                  />
                </label>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    marginTop: '0.5rem',
                  }}
                >
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    disabled={saving}
                    leftIcon={editingId ? <FiLayers /> : <FiPlusCircle />}
                    style={{ width: '100%' }}
                  >
                    {saving
                      ? editingId
                        ? 'Guardando cambios...'
                        : 'Creando departamento...'
                      : editingId
                      ? 'Guardar cambios'
                      : 'Crear departamento'}
                  </Button>

                  {editingId && (
                    <Button
                      type="button"
                      variant="danger"
                      fullWidth
                      onClick={handleCancelEdit}
                      leftIcon={<FiXCircle />}
                      style={{ width: '100%' }}
                    >
                      Cancelar edición
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </Card>
        ) : (
          <Card
            title="Permisos restringidos"
            subtitle="Solo un administrador puede crear o modificar departamentos."
            icon={<FiXCircle size={18} />}
          >
            <p style={{ fontSize: '0.9rem', opacity: 0.85 }}>
              Puedes consultar la lista de departamentos, pero no tienes
              permisos para modificarlos. Si necesitas cambios, contacta con el
              administrador del sistema.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default DepartmentAdminPage;
