import React, { useEffect, useState } from 'react';
import {
  FiShield,
  FiRefreshCw,
  FiPlusCircle,
  FiEdit2,
  FiTrash2,
  FiMapPin,
  FiCpu,
  FiClock,
  FiXCircle,
  FiChevronRight,
  FiSmartphone,
  FiInfo,
  FiGlobe,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function TrustedIPsPage() {
  const [ips, setIps] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Fila desplegada
  const [expandedId, setExpandedId] = useState(null);

  // Formulario (crear / editar)
  const [form, setForm] = useState({
    label: '',
    ip_address: '',
    device_name: '',
    description: '',
    country: '',
  });

  const [editingId, setEditingId] = useState(null);

  // ============================
  //   HELPERS
  // ============================
  const formatDateTime = (val) => {
    if (!val) return 'N/D';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  const loadIps = async () => {
    try {
      setLoadingList(true);
      setError('');
      setMessage('');

      const res = await api.get('/api/security/trusted-ips/');
      setIps(res.data || []);
    } catch (err) {
      console.error('Error cargando IPs confiables', err);
      setError('No se pudieron cargar las IPs / dispositivos confiables.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadIps();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      label: '',
      ip_address: '',
      device_name: '',
      description: '',
      country: '',
    });
    setEditingId(null);
  };

  const toggleRow = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // ============================
  //   CREAR / EDITAR
  // ============================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      label: form.label?.trim() || null,
      ip_address: form.ip_address?.trim(),
      device_name: form.device_name?.trim() || null,
      description: form.description?.trim() || null,
      country: form.country?.trim() || '',
    };

    if (!payload.ip_address) {
      setSaving(false);
      setError('La IP / rango es obligatoria.');
      return;
    }

    try {
      if (editingId) {
        const res = await api.put(
          `/api/security/trusted-ips/${editingId}/`,
          payload
        );
        setIps((prev) =>
          prev.map((ip) => (ip.id === editingId ? res.data : ip))
        );
        setMessage('Entrada de IP confiable actualizada correctamente.');
      } else {
        const res = await api.post('/api/security/trusted-ips/', payload);
        setIps((prev) => [res.data, ...prev]);
        setMessage('Nueva IP / dispositivo confiable creado correctamente.');
      }

      resetForm();
    } catch (err) {
      console.error('Error guardando IP confiable', err);
      if (err.response && err.response.data) {
        setError(
          'No se pudo guardar la entrada: ' +
            JSON.stringify(err.response.data)
        );
      } else {
        setError('Error al guardar. Revisa los datos.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (entry, e) => {
    if (e) e.stopPropagation();
    setEditingId(entry.id);
    setForm({
      label: entry.label || '',
      ip_address: entry.ip_address || '',
      device_name: entry.device_name || '',
      description: entry.description || '',
      country: entry.country || '',
    });
    setMessage(
      `Editando la IP / dispositivo '${entry.label || entry.ip_address}'.`
    );
    setError('');
  };

  const handleCancelEdit = () => {
    resetForm();
    setMessage('Edición cancelada. El formulario vuelve a modo creación.');
  };

  // ============================
  //   ELIMINAR
  // ============================
  const handleDeleteClick = async (entry, e) => {
    if (e) e.stopPropagation();

    const ok = window.confirm(
      `¿Seguro que quieres eliminar '${entry.label || entry.ip_address}'?`
    );
    if (!ok) return;

    try {
      await api.delete(`/api/security/trusted-ips/${entry.id}/`);
      setIps((prev) => prev.filter((ip) => ip.id !== entry.id));
      if (editingId === entry.id) resetForm();

      setMessage(
        `La IP / dispositivo '${entry.label || entry.ip_address}' se ha eliminado correctamente.`
      );
    } catch (err) {
      console.error('Error eliminando IP confiable', err);
      setError('No se pudo eliminar. Revisa tus permisos.');
    }
  };

  // ============================
  //   RENDER
  // ============================
  const activeCount = ips.length;

  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>IPs y dispositivos confiables</h1>
      <p style={{ marginBottom: '1.25rem', opacity: 0.85, fontSize: '0.9rem' }}>
        Desde esta sección puedes registrar IPs y dispositivos considerados
        confiables para el acceso a la VPN. Es una capa extra de seguridad.
      </p>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2.1fr) minmax(0, 1.4fr)',
          gap: '1.75rem',
          alignItems: 'flex-start',
        }}
      >
        {/* === LISTADO === */}
        <Card
          title="Listado de IPs / dispositivos confiables"
          subtitle="Vista general de las IPs y equipos que se consideran de confianza."
          icon={<FiShield size={18} />}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.9rem',
              gap: '0.75rem',
              fontSize: '0.82rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Badge variant="info">
                <FiShield
                  size={12}
                  style={{ marginRight: 4, verticalAlign: 'middle' }}
                />
                Entradas totales: {activeCount}
              </Badge>
            </div>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FiRefreshCw />}
              onClick={loadIps}
              disabled={loadingList}
              style={{ width: 'auto', flexShrink: 0 }}
            >
              {loadingList ? 'Actualizando…' : 'Recargar lista'}
            </Button>
          </div>

          {loadingList ? (
            <div className="loading">Cargando IPs confiables...</div>
          ) : ips.length === 0 ? (
            <p style={{ opacity: 0.7 }}>
              No hay ninguna IP o dispositivo marcado como confiable todavía.
            </p>
          ) : (
            <div className="table-wrapper">
              <table
                className="logs-table"
                style={{
                  width: '100%',
                  tableLayout: 'fixed',
                  borderCollapse: 'collapse',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ width: '5%' }} />
                    <th style={{ width: '35%', textAlign: 'left' }}>Etiqueta</th>
                    <th style={{ width: '25%', textAlign: 'left' }}>
                      IP / rango
                    </th>
                    <th style={{ width: '20%', textAlign: 'left' }}>
                      Dispositivo
                    </th>
                    <th style={{ width: '15%', textAlign: 'right' }}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ips.map((entry) => {
                    const isExpanded = expandedId === entry.id;
                    const ipLabel = entry.ip_address || 'N/D';
                    const deviceLabel = entry.device_name || '';

                    return (
                      <React.Fragment key={entry.id}>
                        <tr
                          style={{ cursor: 'pointer' }}
                          onClick={() => toggleRow(entry.id)}
                        >
                          <td style={{ paddingRight: '0.25rem' }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRow(entry.id);
                              }}
                              style={{
                                width: 26,
                                height: 26,
                                borderRadius: '999px',
                                border: '1px solid rgba(148,163,184,0.55)',
                                background:
                                  'radial-gradient(circle at top, #020617, #020617)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transform: isExpanded
                                  ? 'rotate(90deg)'
                                  : 'rotate(0deg)',
                                transition:
                                  'transform 140ms ease, box-shadow 140ms ease',
                                boxShadow: isExpanded
                                  ? '0 8px 20px rgba(15,23,42,0.9)'
                                  : 'none',
                              }}
                            >
                              <FiChevronRight size={13} />
                            </button>
                          </td>

                          <td
                            style={{
                              fontWeight: 500,
                              verticalAlign: 'top',
                              paddingTop: '0.6rem',
                              paddingBottom: '0.6rem',
                            }}
                          >
                            <div>{entry.label || 'Sin etiqueta'}</div>

                            {entry.description && (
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
                                title={entry.description}
                              >
                                {entry.description}
                              </div>
                            )}
                          </td>

                          <td style={{ paddingTop: '0.6rem' }}>
                            <Badge variant="neutral">
                              <FiMapPin
                                size={12}
                                style={{
                                  marginRight: 4,
                                  verticalAlign: 'middle',
                                }}
                              />
                              {ipLabel}
                            </Badge>
                          </td>

                          <td style={{ paddingTop: '0.6rem' }}>
                            {deviceLabel ? (
                              <Badge variant="info">
                                <FiCpu
                                  size={12}
                                  style={{
                                    marginRight: 4,
                                    verticalAlign: 'middle',
                                  }}
                                />
                                {deviceLabel}
                              </Badge>
                            ) : (
                              <span style={{ opacity: 0.8 }}>—</span>
                            )}
                          </td>

                          <td
                            onClick={(e) => e.stopPropagation()}
                            style={{ paddingTop: '0.45rem' }}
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
                                onClick={(e) => handleEditClick(entry, e)}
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
                                onClick={(e) => handleDeleteClick(entry, e)}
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
                        </tr>

                        {/* FICHA DETALLADA */}
                        {isExpanded && (
                          <tr>
                            <td colSpan={5}>
                              <div
                                style={{
                                  marginTop: '0.45rem',
                                  marginBottom: '0.75rem',
                                  padding: '1.05rem 1.25rem',
                                  background:
                                    'radial-gradient(circle at top left, rgba(15,23,42,0.98), rgba(15,23,42,0.96))',
                                  borderRadius: '1rem',
                                  fontSize: '0.86rem',
                                  lineHeight: 1.55,
                                  border:
                                    '1px solid rgba(34,197,94,0.65)', // verde confianza
                                  boxShadow: '0 20px 55px rgba(15,23,42,0.95)',
                                  display: 'grid',
                                  gridTemplateColumns:
                                    'minmax(0, 1.3fr) minmax(0, 1.1fr)',
                                  columnGap: '1.6rem',
                                  rowGap: '0.9rem',
                                }}
                              >
                                {/* Columna izquierda */}
                                <div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      marginBottom: '0.4rem',
                                      fontSize: '0.75rem',
                                      textTransform: 'uppercase',
                                      letterSpacing: '0.08em',
                                      opacity: 0.78,
                                    }}
                                  >
                                    <FiInfo size={13} />
                                    <span>Ficha de IP / dispositivo</span>
                                  </div>

                                  <div
                                    style={{
                                      fontWeight: 600,
                                      fontSize: '1.05rem',
                                      marginBottom: '0.3rem',
                                    }}
                                  >
                                    {entry.label || ipLabel}
                                  </div>

                                  <div
                                    style={{
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: '0.45rem',
                                      marginBottom: '0.55rem',
                                      alignItems: 'center',
                                    }}
                                  >
                                    <Badge variant="neutral">
                                      IP / rango: {ipLabel}
                                    </Badge>

                                    {entry.device_name && (
                                      <Badge variant="info">
                                        <FiSmartphone
                                          size={12}
                                          style={{
                                            marginRight: 4,
                                            verticalAlign: 'middle',
                                          }}
                                        />
                                        {entry.device_name}
                                      </Badge>
                                    )}

                                    {entry.country && (
                                      <Badge variant="warning">
                                        <FiGlobe
                                          size={12}
                                          style={{
                                            marginRight: 4,
                                            verticalAlign: 'middle',
                                          }}
                                        />
                                        {entry.country}
                                      </Badge>
                                    )}
                                  </div>

                                  <div>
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
                                    <div style={{ marginTop: 4 }}>
                                      {entry.description ||
                                        'Sin descripción adicional.'}
                                    </div>
                                  </div>
                                </div>

                                {/* Columna derecha: auditoría */}
                                <div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      marginBottom: '0.4rem',
                                      fontSize: '0.75rem',
                                      textTransform: 'uppercase',
                                      letterSpacing: '0.08em',
                                      opacity: 0.78,
                                    }}
                                  >
                                    <FiShield size={13} />
                                    <span>Auditoría</span>
                                  </div>

                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '0.25rem',
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                      }}
                                    >
                                      <FiClock size={12} />
                                      <span>
                                        Creada:{' '}
                                        {formatDateTime(entry.created_at)}
                                      </span>
                                    </div>

                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                      }}
                                    >
                                      <FiClock size={12} />
                                      <span>
                                        Último uso:{' '}
                                        {formatDateTime(entry.last_used_at)}
                                      </span>
                                    </div>
                                  </div>

                                  <div
                                    style={{
                                      marginTop: '0.5rem',
                                      display: 'flex',
                                      justifyContent: 'flex-end',
                                    }}
                                  >
                                    <Badge variant="success">
                                      IP considerada confiable
                                    </Badge>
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

        {/* === FORM === */}
        <Card
          title={
            editingId
              ? 'Editar IP / dispositivo confiable'
              : 'Registrar nueva IP / dispositivo'
          }
          subtitle={
            editingId
              ? 'Modifica los datos necesarios y guarda los cambios.'
              : 'Añade una nueva IP o equipo que quieras marcar como confiable.'
          }
          icon={<FiShield size={18} />}
        >
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              Etiqueta
              <input
                name="label"
                value={form.label}
                onChange={handleChange}
                placeholder="Ejemplo: Portátil IT Álvaro, Oficina Madrid..."
              />
            </label>

            <label>
              IP / rango
              <input
                name="ip_address"
                value={form.ip_address}
                onChange={handleChange}
                placeholder="Ejemplo: 203.0.113.7 o 203.0.113.0/24"
                required
              />
            </label>

            <label>
              Nombre del dispositivo
              <input
                name="device_name"
                value={form.device_name}
                onChange={handleChange}
                placeholder="Nombre interno del equipo (opcional)"
              />
            </label>

            <label>
              País / región
              <input
                name="country"
                value={form.country}
                onChange={handleChange}
                placeholder="Ejemplo: España, Alemania, US..."
              />
            </label>

            <label>
              Descripción
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Contexto o notas internas (opcional)"
              />
            </label>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={saving}
              leftIcon={<FiPlusCircle />}
            >
              {saving
                ? editingId
                  ? 'Guardando cambios...'
                  : 'Creando entrada...'
                : editingId
                ? 'Guardar cambios'
                : 'Registrar IP / dispositivo'}
            </Button>

            {editingId && (
              <Button
                type="button"
                variant="danger"
                fullWidth
                onClick={handleCancelEdit}
                leftIcon={<FiXCircle />}
                style={{ marginTop: '0.6rem' }}
              >
                Cancelar edición
              </Button>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}

export default TrustedIPsPage;
