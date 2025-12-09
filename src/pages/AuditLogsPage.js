// src/pages/AuditLogsPage.js
import React, { useEffect, useState } from 'react';
import {
  FiFilter,
  FiSearch,
  FiRefreshCw,
  FiActivity,
  FiAlertCircle,
  FiShield,
  FiLock,
  FiTrash2,
  FiChevronRight,
  FiClock,
  FiMapPin,
  FiGlobe,
  FiSmartphone,
  FiInfo,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  // Filtro visual extra (pestañas)
  const [severityFilter, setSeverityFilter] = useState('ALL'); // ALL | CRITICAL | SECURITY

  // Hover para métricas (animación ligera)
  const [hoverMetric, setHoverMetric] = useState(null);

  // Fila desplegada
  const [expandedId, setExpandedId] = useState(null);

  // ============================
  //   HELPERS
  // ============================
  const formatDateTime = (val) => {
    if (!val) return '-';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  const getActionVariant = (action) => {
    if (!action) return 'neutral';
    if (action.includes('DELETE')) return 'danger';
    if (action.includes('LOGIN_FAILED')) return 'danger';
    if (action.includes('LOGIN_SUCCESS')) return 'success';
    if (action.includes('CREATE') || action.includes('UPDATE')) {
      return 'info';
    }
    if (action.includes('SECURITY')) return 'info';
    return 'neutral';
  };

  // Etiqueta corta para mostrar en la tabla
  const getActionLabel = (action) => {
    if (!action) return '-';

    const map = {
      LOGIN_SUCCESS: 'LOGIN_OK',
      LOGIN_FAILED: 'LOGIN_KO',

      USER_CREATE: 'USER+',
      USER_UPDATE: 'USER_UPD',
      USER_DELETE: 'USER-',

      DEPT_CREATE: 'DEP+',
      DEPT_UPDATE: 'DEP_UPD',
      DEPT_DELETE: 'DEP-',

      TRUSTED_IP_CREATE: 'IP+',
      TRUSTED_IP_UPDATE: 'IP_UPD',
      TRUSTED_IP_DELETE: 'IP-',
    };

    if (map[action]) return map[action];

    if (action.length > 12) {
      return action.slice(0, 11) + '…';
    }
    return action;
  };

  const isCriticalAction = (log) => {
    const a = log.action || '';
    return (
      a.includes('DELETE') ||
      a.includes('LOGIN_FAILED') ||
      a.includes('BLOCK') ||
      a.includes('UNBLOCK')
    );
  };

  const isSecurityAction = (log) => {
    const a = log.action || '';
    const p = log.path || '';
    return (
      a.includes('LOGIN_') ||
      a.includes('SECURITY') ||
      p.includes('/security') ||
      p.includes('/trusted-ips')
    );
  };

  const getDetailBorderColor = (log) => {
    if (isCriticalAction(log)) return 'rgba(248,113,113,0.85)'; // rojo
    if (isSecurityAction(log)) return 'rgba(56,189,248,0.85)'; // azul cian
    return 'rgba(148,163,184,0.7)'; // gris neutro
  };

  // ============================
  //   CARGA DE LOGS
  // ============================
  const fetchLogs = async (searchText = '') => {
    setLoading(true);
    setError('');

    try {
      const res = await api.get('/api/security/audit-logs/', {
        params: searchText ? { search: searchText } : {},
      });
      setLogs(res.data || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error cargando auditoría', err);
      setError('No se pudo cargar el historial de auditoría.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(appliedSearch);
  }, [appliedSearch]);

  // ============================
  //   MANEJO DE FILTRO
  // ============================
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const handleClear = () => {
    setSearch('');
    setAppliedSearch('');
  };

  const handleReload = () => {
    fetchLogs(appliedSearch);
  };

  // ============================
  //   DERIVADOS (métricas y filtros)
  // ============================
  const totalLogs = logs.length;
  const criticalLogs = logs.filter(isCriticalAction);
  const securityLogs = logs.filter(isSecurityAction);

  let visibleLogs = logs;
  if (severityFilter === 'CRITICAL') {
    visibleLogs = criticalLogs;
  } else if (severityFilter === 'SECURITY') {
    visibleLogs = securityLogs;
  }

  // ============================
  //   RENDER
  // ============================
  return (
    <div className="dashboard">
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <h1 style={{ marginBottom: '0.25rem' }}>Auditoría de acciones</h1>
        <p
          style={{
            marginBottom: '1.5rem',
            fontSize: '0.9rem',
            opacity: 0.85,
            maxWidth: '900px',
          }}
        >
          Registro global de operaciones realizadas en el sistema: creación y
          modificación de usuarios, cambios en departamentos, inicios de sesión,
          gestión de IPs confiables, etc. Usa los filtros y el buscador para
          localizar acciones críticas o revisar el detalle de cada operación.
        </p>

        {error && <p className="alert alert-danger">{error}</p>}

        {/* ===== BLOQUE FILTROS + RESUMEN ===== */}
        <Card
          title="Panel de auditoría"
          subtitle="Refina la búsqueda y revisa el estado general de la actividad reciente."
          icon={<FiFilter size={18} />}
          style={{
            marginBottom: '1.8rem',
            boxShadow: '0 26px 80px rgba(15,23,42,0.9)',
            border: '1px solid rgba(148,163,184,0.35)',
            background:
              'radial-gradient(circle at top left, #020617 0, #020617 52%, #020617 100%)',
          }}
        >
          {/* Fila: buscador + botones en grid, todo alineado */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              marginBottom: '1rem',
              width: '100%',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 2.4fr) auto auto auto',
                columnGap: '0.75rem',
                rowGap: '0.6rem',
                alignItems: 'stretch',
              }}
            >
              {/* BUSCADOR PRINCIPAL EN PÍLDORA CON FONDO PROPIO */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background:
                    'linear-gradient(120deg, rgba(37,99,235,0.95), rgba(30,64,175,0.95))',
                  padding: '1px',
                  boxShadow: '0 18px 45px rgba(15,23,42,0.9)',
                  display: 'flex',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    width: '100%',
                    borderRadius: '999px',
                    background:
                      'radial-gradient(circle at top left, #020617, #020617)',
                    paddingInline: '0.65rem',
                    minHeight: '40px',
                  }}
                >
                  <FiSearch
                    size={16}
                    style={{
                      opacity: 0.7,
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Buscar por usuario, acción, descripción o ruta"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                      flex: 1,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      color: '#f9fafb',
                      fontSize: '0.9rem',
                      padding: '0.35rem 0.25rem',
                    }}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                fullWidth={false}
                leftIcon={<FiSearch />}
                style={{
                  width: '100%',
                  minWidth: '110px',
                  justifyContent: 'center',
                }}
              >
                Buscar
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onClick={handleClear}
                leftIcon={<FiAlertCircle />}
                style={{
                  width: '100%',
                  minWidth: '110px',
                  justifyContent: 'center',
                }}
              >
                Limpiar
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onClick={handleReload}
                disabled={loading}
                leftIcon={<FiRefreshCw />}
                style={{
                  width: '100%',
                  minWidth: '120px',
                  justifyContent: 'center',
                }}
              >
                {loading ? 'Actualizando…' : 'Recargar'}
              </Button>
            </div>
          </form>

          {/* Métricas rápidas */}
          <div
            style={{
              marginTop: '0.3rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '0.9rem',
              fontSize: '0.84rem',
            }}
          >
            {/* Total registros */}
            <div
              onMouseEnter={() => setHoverMetric('total')}
              onMouseLeave={() => setHoverMetric(null)}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                border: '1px solid rgba(148,163,184,0.35)',
                background:
                  'radial-gradient(circle at top, rgba(15,23,42,0.95), rgba(15,23,42,0.85))',
                transform:
                  hoverMetric === 'total'
                    ? 'translateY(-2px) scale(1.01)'
                    : 'translateY(0)',
                boxShadow:
                  hoverMetric === 'total'
                    ? '0 18px 45px rgba(15,23,42,0.9)'
                    : '0 10px 26px rgba(15,23,42,0.75)',
                transition: 'transform 140ms ease, box-shadow 140ms ease',
                cursor: 'default',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 4,
                  opacity: 0.8,
                  fontSize: '0.8rem',
                }}
              >
                <FiActivity size={14} />
                <span>Total registros</span>
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                {totalLogs}
              </div>
            </div>

            {/* Acciones críticas */}
            <div
              onMouseEnter={() => setHoverMetric('critical')}
              onMouseLeave={() => setHoverMetric(null)}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                border: '1px solid rgba(248,113,113,0.55)',
                background:
                  'radial-gradient(circle at top, rgba(127,29,29,0.9), rgba(15,23,42,0.9))',
                transform:
                  hoverMetric === 'critical'
                    ? 'translateY(-2px) scale(1.01)'
                    : 'translateY(0)',
                boxShadow:
                  hoverMetric === 'critical'
                    ? '0 22px 50px rgba(127,29,29,0.8)'
                    : '0 14px 34px rgba(15,23,42,0.9)',
                transition: 'transform 140ms ease, box-shadow 140ms ease',
                cursor: 'default',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 4,
                  opacity: 0.9,
                  fontSize: '0.8rem',
                }}
              >
                <FiTrash2 size={14} />
                <span>Acciones críticas</span>
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                {criticalLogs.length}
              </div>
            </div>

            {/* Eventos de seguridad */}
            <div
              onMouseEnter={() => setHoverMetric('security')}
              onMouseLeave={() => setHoverMetric(null)}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '0.9rem',
                border: '1px solid rgba(56,189,248,0.6)',
                background:
                  'radial-gradient(circle at top, rgba(8,47,73,0.9), rgba(15,23,42,0.9))',
                transform:
                  hoverMetric === 'security'
                    ? 'translateY(-2px) scale(1.01)'
                    : 'translateY(0)',
                boxShadow:
                  hoverMetric === 'security'
                    ? '0 22px 50px rgba(8,47,73,0.9)'
                    : '0 14px 34px rgba(15,23,42,0.9)',
                transition: 'transform 140ms ease, box-shadow 140ms ease',
                cursor: 'default',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 4,
                  opacity: 0.9,
                  fontSize: '0.8rem',
                }}
              >
                <FiLock size={14} />
                <span>Eventos de seguridad / login</span>
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                {securityLogs.length}
              </div>
            </div>

            {/* Última actualización */}
            {lastUpdated && (
              <div
                onMouseEnter={() => setHoverMetric('updated')}
                onMouseLeave={() => setHoverMetric(null)}
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: '0.9rem',
                  border: '1px solid rgba(148,163,184,0.35)',
                  background:
                    'radial-gradient(circle at top, rgba(15,23,42,0.95), rgba(15,23,42,0.85))',
                  transform:
                    hoverMetric === 'updated'
                      ? 'translateY(-2px) scale(1.01)'
                      : 'translateY(0)',
                  boxShadow:
                    hoverMetric === 'updated'
                      ? '0 18px 45px rgba(15,23,42,0.9)'
                      : '0 10px 26px rgba(15,23,42,0.75)',
                  transition: 'transform 140ms ease, box-shadow 140ms ease',
                  cursor: 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 4,
                    opacity: 0.8,
                    fontSize: '0.8rem',
                  }}
                >
                  <FiRefreshCw size={14} />
                  <span>Última actualización</span>
                </div>
                <div style={{ fontSize: '0.9rem' }}>
                  {formatDateTime(lastUpdated)}
                </div>
              </div>
            )}
          </div>

          {/* Badges de filtro activo */}
          <div
            style={{
              marginTop: '0.8rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.6rem',
              fontSize: '0.8rem',
            }}
          >
            {appliedSearch && (
              <Badge variant="neutral">
                Filtro de texto: &quot;{appliedSearch}&quot;
              </Badge>
            )}
          </div>
        </Card>

        {/* ===== TABLA PRINCIPAL DE AUDITORÍA ===== */}
        <Card
          title="Registro de auditoría"
          subtitle="Detalle cronológico de las acciones realizadas en la aplicación."
          icon={<FiShield size={18} />}
        >
          {/* Pestañas de severidad */}
          <div
            style={{
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 0,
                borderRadius: '999px',
                border: '1px solid rgba(75,85,99,0.9)',
                overflow: 'hidden',
                maxWidth: '600px',
                width: '100%',
              }}
            >
              {[
                {
                  id: 'ALL',
                  label: `Todos (${totalLogs})`,
                },
                {
                  id: 'CRITICAL',
                  label: `Críticos (${criticalLogs.length})`,
                },
                {
                  id: 'SECURITY',
                  label: `Seguridad / login (${securityLogs.length})`,
                },
              ].map((tab, index, arr) => {
                const active = severityFilter === tab.id;
                const isLast = index === arr.length - 1;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSeverityFilter(tab.id)}
                    style={{
                      flex: 1,
                      border: 'none',
                      outline: 'none',
                      cursor: 'pointer',
                      padding: '0.6rem 0.9rem',
                      fontSize: '0.82rem',
                      fontWeight: 500,
                      background: active
                        ? 'linear-gradient(120deg, #1d4ed8, #2563eb)'
                        : 'transparent',
                      color: active ? '#f9fafb' : '#e5e7eb',
                      transition:
                        'background 140ms ease, color 140ms ease, transform 70ms ease',
                      borderRight: isLast
                        ? 'none'
                        : '1px solid rgba(55,65,81,0.95)',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading && (
            <p style={{ padding: '0.5rem 0', fontSize: '0.9rem' }}>
              Cargando registro de auditoría...
            </p>
          )}

          {!loading && visibleLogs.length === 0 && !error && (
            <div style={{ paddingTop: '0.25rem', fontSize: '0.9rem' }}>
              No hay acciones registradas que coincidan con los filtros
              actuales.
            </div>
          )}

          {!loading && visibleLogs.length > 0 && (
            <div className="table-wrapper" style={{ marginTop: '0.75rem' }}>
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
                    <th style={{ width: '14%', textAlign: 'left' }}>
                      Fecha / hora
                    </th>
                    <th style={{ width: '10%', textAlign: 'left' }}>Usuario</th>
                    <th style={{ width: '10%', textAlign: 'left' }}>Acción</th>
                    <th style={{ width: '26%', textAlign: 'left' }}>
                      Descripción
                    </th>
                    <th style={{ width: '8%', textAlign: 'left' }}>IP</th>
                    <th style={{ width: '14%', textAlign: 'left' }}>Ruta</th>
                    <th style={{ width: '6%', textAlign: 'left' }}>Método</th>
                    <th style={{ width: '7%', textAlign: 'left' }}>
                      Dispositivo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLogs.map((log) => {
                    // Compatibilidad con ambos formatos:
                    // { username: "..." } o { user: { username: "..." } }
                    const username =
                      log.username ||
                      (log.user && log.user.username) ||
                      'Sistema';
                    const created = formatDateTime(log.created_at);
                    const ua = log.user_agent || '-';
                    const isExpanded = expandedId === log.id;

                    return (
                      <React.Fragment key={log.id}>
                        <tr>
                          <td
                            style={{
                              paddingRight: '0.25rem',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? null : log.id)
                              }
                              style={{
                                width: 28,
                                height: 28,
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
                                  'transform 140ms ease, background 140ms ease, box-shadow 140ms ease',
                                boxShadow: isExpanded
                                  ? '0 10px 25px rgba(15,23,42,0.9)'
                                  : 'none',
                              }}
                            >
                              <FiChevronRight size={14} />
                            </button>
                          </td>
                          <td>{created}</td>
                          <td>{username}</td>
                          <td
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            <Badge
                              variant={getActionVariant(log.action)}
                              title={log.action}
                            >
                              {getActionLabel(log.action)}
                            </Badge>
                          </td>
                          <td
                            title={log.description || ''}
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              fontSize: '0.85rem',
                            }}
                          >
                            {log.description || '-'}
                          </td>
                          <td
                            style={{
                              whiteSpace: 'nowrap',
                              fontSize: '0.85rem',
                            }}
                          >
                            {log.ip_address || '-'}
                          </td>
                          <td
                            title={log.path || ''}
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              fontSize: '0.85rem',
                            }}
                          >
                            {log.path || '-'}
                          </td>
                          <td
                            style={{
                              whiteSpace: 'nowrap',
                              fontSize: '0.85rem',
                            }}
                          >
                            {log.method || '-'}
                          </td>
                          <td
                            title={ua}
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              fontSize: '0.8rem',
                            }}
                          >
                            {ua}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr>
                            <td colSpan={9} style={{ paddingTop: 0 }}>
                              <div
                                style={{
                                  marginTop: '0.45rem',
                                  marginBottom: '0.75rem',
                                  padding: '0.95rem 1.2rem',
                                  borderRadius: '1rem',
                                  border: `1px solid ${getDetailBorderColor(
                                    log
                                  )}`,
                                  background:
                                    'radial-gradient(circle at top left, rgba(15,23,42,0.98), rgba(15,23,42,0.96))',
                                  display: 'grid',
                                  gridTemplateColumns:
                                    'minmax(0, 1.4fr) minmax(0, 1fr)',
                                  columnGap: '1.6rem',
                                  rowGap: '0.9rem',
                                  fontSize: '0.85rem',
                                  boxShadow:
                                    '0 22px 60px rgba(15,23,42,0.95)',
                                }}
                              >
                                {/* Columna izquierda: detalle principal */}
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
                                      opacity: 0.75,
                                    }}
                                  >
                                    <FiInfo size={13} />
                                    <span>Detalle de evento</span>
                                  </div>

                                  <div
                                    style={{
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      alignItems: 'center',
                                      gap: '0.5rem',
                                      marginBottom: '0.5rem',
                                    }}
                                  >
                                    <Badge
                                      variant={getActionVariant(log.action)}
                                      title={log.action}
                                    >
                                      {getActionLabel(log.action)}
                                    </Badge>
                                    <span
                                      style={{
                                        fontSize: '0.8rem',
                                        opacity: 0.9,
                                      }}
                                    >
                                      {username}
                                    </span>
                                    <span
                                      style={{
                                        fontSize: '0.8rem',
                                        opacity: 0.6,
                                      }}
                                    >
                                      • {created}
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.45rem',
                                      lineHeight: 1.45,
                                    }}
                                  >
                                    <strong>Descripción: </strong>
                                    {log.description || 'Sin descripción.'}
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.3rem',
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: '0.75rem',
                                    }}
                                  >
                                    <span>
                                      <strong>Ruta: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {log.path || '-'}
                                      </span>
                                    </span>
                                    <span>
                                      <strong>Método: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {log.method || '-'}
                                      </span>
                                    </span>
                                  </div>

                                  {/* NUEVO: datos extra de la auditoría (JSON) */}
                                  {log.extra && (
                                    <div
                                      style={{
                                        marginBottom: '0.35rem',
                                        lineHeight: 1.4,
                                      }}
                                    >
                                      <strong>Datos adicionales: </strong>
                                      <span
                                        style={{
                                          opacity: 0.9,
                                          fontSize: '0.8rem',
                                          whiteSpace: 'pre-wrap',
                                          wordBreak: 'break-word',
                                        }}
                                      >
                                        {typeof log.extra === 'string'
                                          ? log.extra
                                          : JSON.stringify(
                                              log.extra,
                                              null,
                                              2
                                            )}
                                      </span>
                                    </div>
                                  )}

                                  <div>
                                    <strong>User agent: </strong>
                                    <span
                                      style={{
                                        opacity: 0.9,
                                        wordBreak: 'break-word',
                                      }}
                                    >
                                      {ua}
                                    </span>
                                  </div>
                                </div>

                                {/* Columna derecha: auditoría / contexto */}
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
                                      opacity: 0.75,
                                    }}
                                  >
                                    <FiShield size={13} />
                                    <span>Auditoría / contexto</span>
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.25rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <FiMapPin size={13} />
                                    <span>
                                      <strong>IP origen: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {log.ip_address || '-'}
                                      </span>
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.25rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <FiGlobe size={13} />
                                    <span>
                                      <strong>Usuario: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {username}
                                      </span>
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.25rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <FiInfo size={13} />
                                    <span>
                                      <strong>Acción completa: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {log.action || '-'}
                                      </span>
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      marginBottom: '0.3rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <FiClock size={13} />
                                    <span>
                                      <strong>Fecha / hora: </strong>
                                      <span style={{ opacity: 0.9 }}>
                                        {created}
                                      </span>
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      marginTop: '0.4rem',
                                      display: 'flex',
                                      alignItems: 'flex-start',
                                      gap: 6,
                                    }}
                                  >
                                    <FiSmartphone size={13} />
                                    <span>
                                      <strong>Dispositivo: </strong>
                                      <span
                                        style={{
                                          opacity: 0.9,
                                          wordBreak: 'break-word',
                                        }}
                                      >
                                        {ua}
                                      </span>
                                    </span>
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
      </div>
    </div>
  );
}

export default AuditLogsPage;
