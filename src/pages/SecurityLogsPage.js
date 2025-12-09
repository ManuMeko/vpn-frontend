// src/pages/SecurityLogsPage.js
import React, { useEffect, useState } from 'react';
import {
  FiShield,
  FiLock,
  FiRefreshCw,
  FiAlertTriangle,
  FiCheckCircle,
  FiActivity,
  FiFilter,
  FiTrash2,
  FiClock,
  FiUser,
  FiUsers,
  FiMapPin,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function SecurityLogsPage() {
  const [summary, setSummary] = useState({
    lastAccess: null,
    lastIp: null,
    suspiciousCount24h: 0,
    trustedCount: 0,
    hasSuspicious: false,
  });

  const [logs, setLogs] = useState([]);
  const [trustedIps, setTrustedIps] = useState([]);

  // Resumen global para admins
  const [adminSummary, setAdminSummary] = useState(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [errorAdmin, setErrorAdmin] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [savingIp, setSavingIp] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [lastUpdated, setLastUpdated] = useState(null);

  // filtro activo: 'all' | 'suspicious' | 'trusted'
  const [activeFilter, setActiveFilter] = useState('all');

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

  const isIpTrusted = (ip) => trustedIps.some((t) => t.ip_address === ip);

  const suspiciousTotalUser = logs.filter((l) => l.is_suspicious).length;
  const trustedInLogs = logs.filter((l) => isIpTrusted(l.ip_address)).length;

  const filteredLogs = logs.filter((log) => {
    if (activeFilter === 'suspicious') return log.is_suspicious;
    if (activeFilter === 'trusted') return isIpTrusted(log.ip_address);
    return true;
  });

  // ============================
  //   RESUMEN GLOBAL (ADMIN)
  // ============================
  const loadAdminSummary = async () => {
    try {
      setLoadingAdmin(true);
      setErrorAdmin('');

      const res = await api.get('/api/security/admin-summary/');
      setAdminSummary(res.data || null);
    } catch (err) {
      if (err.response && err.response.status === 403) {
        // Usuario sin permisos de admin: ocultamos el bloque global
        setAdminSummary(null);
        setErrorAdmin('');
      } else {
        console.error('Error cargando resumen global de seguridad', err);
        setErrorAdmin('No se pudo cargar el resumen global de seguridad.');
      }
    } finally {
      setLoadingAdmin(false);
    }
  };

  // ============================
  //   CARGA INICIAL
  // ============================
  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      setErrorAdmin('');
      setMessage('');
      setLastUpdated(null);

      const [summaryRes, logsRes, trustedRes] = await Promise.all([
        api.get('/api/security/summary/'),
        api.get('/api/security/logs/'),
        api.get('/api/security/trusted-ips/'),
      ]);

      const s = summaryRes.data || {};
      const suspiciousCount = s.suspicious_accesses_last_24h || 0;

      // Usamos el flag del backend si viene, y si no, calculamos desde el contador.
      const hasSuspiciousFlag =
        typeof s.has_recent_suspicious === 'boolean'
          ? s.has_recent_suspicious
          : suspiciousCount > 0;

      setSummary({
        lastAccess: s.last_access || null,
        lastIp: s.last_ip || null,
        suspiciousCount24h: suspiciousCount,
        trustedCount: s.total_trusted_ips || 0,
        // En el panel personal usamos el flag unificado.
        hasSuspicious: hasSuspiciousFlag,
      });

      setLogs(logsRes.data || []);
      setTrustedIps(trustedRes.data || []);

      // Intentamos cargar también el resumen global (si el usuario es admin)
      await loadAdminSummary();

      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error cargando datos de seguridad', err);
      setError('No se pudieron cargar los datos de seguridad.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ============================
  //   ACCIONES SOBRE IPs
  // ============================
  const handleMarkTrusted = async (ip) => {
    try {
      setSavingIp(ip);
      setError('');
      setMessage('');

      await api.post('/api/security/trusted-ips/', { ip_address: ip });
      await loadData();
      setMessage('IP marcada como confiable correctamente.');
    } catch (err) {
      console.error('Error marcando IP como confiable', err);
      setError('No se pudo marcar la IP como confiable.');
    } finally {
      setSavingIp(null);
    }
  };

  const handleDeleteTrusted = async (id) => {
    try {
      setDeletingId(id);
      setError('');
      setMessage('');

      await api.delete(`/api/security/trusted-ips/${id}/`);
      await loadData();
      setMessage('IP confiable eliminada correctamente.');
    } catch (err) {
      console.error('Error eliminando IP confiable', err);
      setError('No se pudo eliminar la IP confiable.');
    } finally {
      setDeletingId(null);
    }
  };

  const reloadLogsOnly = async () => {
    try {
      setLoadingLogs(true);
      setError('');
      const logsRes = await api.get('/api/security/logs/');
      setLogs(logsRes.data || []);
    } catch (err) {
      console.error('Error recargando registros de acceso', err);
      setError('No se pudieron recargar los registros de acceso.');
    } finally {
      setLoadingLogs(false);
    }
  };

  // ============================
  //   RENDER
  // ============================
  if (loading) {
    return (
      <p style={{ padding: '2rem' }}>Cargando registros de seguridad...</p>
    );
  }

  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>Seguridad y accesos</h1>
      <p style={{ marginBottom: '1.1rem', opacity: 0.82, fontSize: '0.9rem' }}>
        Revisa el historial de accesos, identifica actividad sospechosa y
        gestiona tus IPs de confianza. Si eres administrador, también verás una
        vista global del estado de seguridad de la VPN corporativa.
      </p>

      {/* Encabezado con badges y refresco */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.75rem',
          alignItems: 'center',
          marginBottom: '0.9rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Badge variant="info">
            <FiShield
              size={12}
              style={{ marginRight: 4, verticalAlign: 'middle' }}
            />
            Centro de seguridad
          </Badge>
          {summary.hasSuspicious && (
            <Badge variant="danger">
              <FiAlertTriangle
                size={12}
                style={{ marginRight: 4, verticalAlign: 'middle' }}
              />
              Actividad sospechosa reciente
            </Badge>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            gap: '0.55rem',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          {lastUpdated && (
            <span
              style={{
                fontSize: '0.78rem',
                opacity: 0.75,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <FiClock size={12} />
              Última actualización: {formatDateTime(lastUpdated)}
            </span>
          )}
          <Button
            variant="secondary"
            leftIcon={<FiRefreshCw />}
            onClick={loadData}
          >
            Refrescar seguridad
          </Button>
        </div>
      </div>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      {/* ===== RESUMEN PERSONAL (CLON VISUAL PERFIL VPN) ===== */}
      <Card
        title="Resumen de seguridad personal"
        subtitle="Estado actual de tus accesos y actividad reciente."
        icon={<FiLock size={20} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top left, #0f172a 0, #020617 55%, #020617 100%)',
          border: '1px solid rgba(148,163,184,0.28)',
        }}
      >
        {summary.lastAccess ? (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.1rem',
                marginTop: '0.1rem',
              }}
            >
              {/* Tarjeta 1: Último acceso */}
              <div
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: '0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(15,23,42,0.96), rgba(30,64,175,0.55))',
                  border: '1px solid rgba(148,163,184,0.38)',
                  boxShadow: '0 14px 34px rgba(15,23,42,0.9)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: '92px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.86rem',
                    opacity: 0.94,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(37,99,235,0.18)',
                    }}
                  >
                    <FiClock size={13} />
                  </span>
                  <span style={{ fontWeight: 500 }}>
                    Último acceso registrado
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    fontSize: '0.9rem',
                  }}
                >
                  <strong>{formatDateTime(summary.lastAccess)}</strong>
                  {summary.lastIp && (
                    <span style={{ opacity: 0.9, fontSize: '0.82rem' }}>
                      IP: <strong>{summary.lastIp}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Tarjeta 2: Estado de seguridad personal */}
              <div
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: '0.9rem',
                  background: 'rgba(15,23,42,0.97)',
                  border: summary.hasSuspicious
                    ? '1px solid rgba(248,113,113,0.8)'
                    : '1px solid rgba(34,197,94,0.8)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: '92px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.86rem',
                    opacity: 0.94,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: summary.hasSuspicious
                        ? 'rgba(248,113,113,0.18)'
                        : 'rgba(34,197,94,0.18)',
                    }}
                  >
                    {summary.hasSuspicious ? (
                      <FiAlertTriangle size={13} />
                    ) : (
                      <FiCheckCircle size={13} />
                    )}
                  </span>
                  <span style={{ fontWeight: 500 }}>
                    Estado de seguridad personal
                  </span>
                </div>
                <strong
                  style={{
                    fontSize: '0.98rem',
                    color: summary.hasSuspicious ? '#fecaca' : '#bbf7d0',
                  }}
                >
                  {summary.hasSuspicious
                    ? 'Incidencias recientes detectadas'
                    : 'Sin incidencias recientes'}
                </strong>
              </div>

              {/* Tarjeta 3: Métricas de actividad */}
              <div
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: '0.9rem',
                  background: 'rgba(15,23,42,0.97)',
                  border: '1px solid rgba(148,163,184,0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: '92px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.86rem',
                    opacity: 0.94,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(37,99,235,0.18)',
                    }}
                  >
                    <FiActivity size={13} />
                  </span>
                  <span style={{ fontWeight: 500 }}>Actividad reciente</span>
                </div>
                <div style={{ fontSize: '0.86rem', opacity: 0.95 }}>
                  <div>
                    Accesos sospechosos 24 h:{' '}
                    <strong>{summary.suspiciousCount24h}</strong>
                  </div>
                  <div>
                    IPs confiables registradas:{' '}
                    <strong>{summary.trustedCount}</strong>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            No hay registros de seguridad todavía.
          </p>
        )}
      </Card>

      {/* ===== RESUMEN GLOBAL (SOLO ADMINS) ===== */}
      {(adminSummary || loadingAdmin || errorAdmin) && (
        <Card
          title="Resumen global de seguridad"
          subtitle="Métricas clave y últimos eventos a nivel de toda la organización."
          icon={<FiShield size={18} />}
          style={{
            marginBottom: '1.8rem',
            background:
              'radial-gradient(circle at top, rgba(15,23,42,0.98), rgba(15,23,42,0.94))',
            border: '1px solid rgba(148,163,184,0.3)',
          }}
        >
          {loadingAdmin && !adminSummary && (
            <p style={{ fontSize: '0.9rem' }}>
              Cargando resumen global de seguridad...
            </p>
          )}

          {errorAdmin && (
            <p className="alert alert-danger" style={{ marginBottom: '0.8rem' }}>
              {errorAdmin}
            </p>
          )}

          {adminSummary && (
            <>
              {(() => {
                const globalTotalSuspicious =
                  adminSummary.total_suspicious_accesses ?? suspiciousTotalUser;
                const globalSuspicious24h =
                  adminSummary.suspicious_accesses_last_24h ?? 0;

                return (
                  <>
                    {/* Métricas generales */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '0.95rem',
                        fontSize: '0.84rem',
                        marginBottom: '1.1rem',
                      }}
                    >
                      {/* Usuarios totales */}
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
                          <FiUser size={14} />
                          <span>Usuarios totales</span>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                          {adminSummary.total_users}
                        </div>
                      </div>

                      {/* Departamentos */}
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
                          <FiUsers size={14} />
                          <span>Departamentos</span>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                          {adminSummary.total_departments}
                        </div>
                      </div>

                      {/* IPs confiables totales */}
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
                          <FiMapPin size={14} />
                          <span>IPs confiables totales</span>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                          {adminSummary.total_trusted_ips}
                        </div>
                      </div>

                      {/* Accesos sospechosos */}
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
                          <FiAlertTriangle size={14} />
                          <span>Accesos sospechosos</span>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                          {globalTotalSuspicious}
                        </div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            opacity: 0.85,
                            marginTop: 2,
                            textAlign: 'center',
                          }}
                        >
                          En las últimas 24 h:{' '}
                          <strong>{globalSuspicious24h}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Últimos eventos críticos */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'minmax(0, 1.2fr) minmax(0, 1.1fr)',
                        gap: '1.4rem',
                        fontSize: '0.84rem',
                      }}
                    >
                      {/* Último acceso sospechoso */}
                      <div
                        style={{
                          padding: '0.9rem 1rem',
                          borderRadius: '0.9rem',
                          border: '1px solid rgba(248,113,113,0.7)',
                          background:
                            'radial-gradient(circle at top left, rgba(15,23,42,0.98), rgba(15,23,42,0.94))',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.78rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            opacity: 0.78,
                            marginBottom: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <FiAlertTriangle size={13} />
                          <span>Último acceso sospechoso</span>
                        </div>

                        {adminSummary.last_suspicious ? (
                          <>
                            <div
                              style={{
                                marginBottom: '0.25rem',
                                fontWeight: 500,
                              }}
                            >
                              {adminSummary.last_suspicious.username ||
                                'Desconocido'}{' '}
                              ·{' '}
                              {formatDateTime(
                                adminSummary.last_suspicious.timestamp
                              )}
                            </div>
                            <div style={{ marginBottom: '0.2rem' }}>
                              <strong>IP: </strong>
                              {adminSummary.last_suspicious.ip_address ||
                                'N/D'}
                            </div>
                            <div>
                              <strong>User agent: </strong>
                              <span style={{ opacity: 0.85 }}>
                                {adminSummary.last_suspicious.user_agent ||
                                  'N/D'}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div style={{ opacity: 0.8 }}>
                            No hay registros sospechosos previos.
                          </div>
                        )}
                      </div>

                      {/* Último evento de auditoría */}
                      <div
                        style={{
                          padding: '0.9rem 1rem',
                          borderRadius: '0.9rem',
                          border: '1px solid rgba(148,163,184,0.6)',
                          background:
                            'radial-gradient(circle at top left, rgba(15,23,42,0.98), rgba(15,23,42,0.94))',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.78rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            opacity: 0.78,
                            marginBottom: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <FiActivity size={13} />
                          <span>Último evento de auditoría</span>
                        </div>

                        {adminSummary.last_audit ? (
                          <>
                            <div
                              style={{
                                marginBottom: '0.25rem',
                                fontWeight: 500,
                              }}
                            >
                              {adminSummary.last_audit.username || 'Sistema'} ·{' '}
                              {adminSummary.last_audit.action}
                            </div>
                            <div style={{ marginBottom: '0.2rem' }}>
                              <strong>Fecha / hora: </strong>
                              {formatDateTime(
                                adminSummary.last_audit.created_at
                              )}
                            </div>
                            <div>
                              <strong>Descripción: </strong>
                              <span style={{ opacity: 0.9 }}>
                                {adminSummary.last_audit.description}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div style={{ opacity: 0.8 }}>
                            No hay eventos de auditoría registrados todavía.
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </>
          )}
        </Card>
      )}

      {/* ===== GRID PRINCIPAL: LOGS + IPs ===== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2.2fr) minmax(0, 1.3fr)',
          gap: '1.6rem',
          alignItems: 'flex-start',
        }}
      >
        {/* --- REGISTROS DE ACCESO --- */}
        <Card
          title="Registros de acceso"
          subtitle="Cada fila representa un intento de inicio de sesión con su IP, dispositivo y clasificación."
          icon={<FiActivity size={18} />}
        >
          {/* Pestañas de filtro + info rápida */}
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
                flexDirection: 'column',
                gap: '0.35rem',
                fontSize: '0.78rem',
                opacity: 0.85,
              }}
            >
              <span>
                Último registro:{' '}
                {logs[0] ? formatDateTime(logs[0].timestamp) : 'N/D'}
              </span>
              <span>Total registros: {logs.length}</span>
            </div>

            <Button
              type="button"
              variant="secondary"
              onClick={reloadLogsOnly}
              disabled={loadingLogs}
              leftIcon={<FiRefreshCw />}
              style={{ width: 'auto', whiteSpace: 'nowrap' }}
            >
              {loadingLogs ? 'Actualizando…' : 'Actualizar lista'}
            </Button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.85rem',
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
                {
                  id: 'all',
                  label: 'Todos',
                  count: logs.length,
                },
                {
                  id: 'suspicious',
                  label: 'Sospechosos',
                  count: suspiciousTotalUser,
                },
                {
                  id: 'trusted',
                  label: 'Desde IP confiable',
                  count: trustedInLogs,
                },
              ].map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFilter(tab.id)}
                    style={{
                      border: 'none',
                      outline: 'none',
                      cursor: 'pointer',
                      padding: '0.45rem 0.95rem',
                      borderRadius: '999px',
                      fontSize: '0.82rem',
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
                    {tab.id === 'all' && <FiFilter size={14} />}
                    {tab.id === 'suspicious' && <FiAlertTriangle size={14} />}
                    {tab.id === 'trusted' && <FiLock size={14} />}
                    <span>
                      {tab.label} ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <p style={{ opacity: 0.8, fontSize: '0.9rem' }}>
              No hay registros que coincidan con el filtro seleccionado.
            </p>
          ) : (
            <div className="table-wrapper">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th style={{ width: '14%' }}>Fecha</th>
                    <th style={{ width: '12%' }}>IP</th>
                    <th style={{ width: '44%' }}>Navegador / dispositivo</th>
                    <th style={{ width: '10%' }}>Sospechoso</th>
                    <th style={{ width: '20%' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => {
                    const trusted = isIpTrusted(log.ip_address);

                    return (
                      <tr
                        key={log.id}
                        className={log.is_suspicious ? 'row-suspicious' : ''}
                      >
                        <td>{formatDateTime(log.timestamp)}</td>
                        <td>{log.ip_address}</td>
                        <td
                          title={log.user_agent}
                          style={{
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            lineHeight: 1.4,
                          }}
                        >
                          {log.user_agent ? log.user_agent : 'N/D'}
                        </td>
                        <td>
                          {log.is_suspicious ? (
                            <span className="badge badge-danger">Sí</span>
                          ) : (
                            <span className="badge badge-ok">No</span>
                          )}
                        </td>
                        <td>
                          {trusted ? (
                            <span className="badge badge-ok">
                              <FiCheckCircle
                                size={12}
                                style={{
                                  marginRight: 4,
                                  verticalAlign: 'middle',
                                }}
                              />
                              IP confiable
                            </span>
                          ) : log.is_suspicious ? (
                            <button
                              className="btn-inline"
                              disabled={savingIp === log.ip_address}
                              onClick={() => handleMarkTrusted(log.ip_address)}
                            >
                              {savingIp === log.ip_address
                                ? 'Guardando...'
                                : 'Marcar como confiable'}
                            </button>
                          ) : (
                            <span
                              style={{ fontSize: '0.8rem', opacity: 0.6 }}
                            >
                              Sin acciones
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* --- IPs CONFIABLES --- */}
        <Card
          title="IPs confiables"
          subtitle="Desde estas direcciones IP los accesos no se considerarán sospechosos."
          icon={<FiLock size={18} />}
        >
          {trustedIps.length === 0 ? (
            <p style={{ marginTop: '0.6rem', fontSize: '0.9rem' }}>
              Todavía no has marcado ninguna IP como confiable. Puedes hacerlo
              desde el botón <strong>"Marcar como confiable"</strong> en el
              historial de accesos o desde la sección dedicada de IPs
              confiables.
            </p>
          ) : (
            <ul
              className="trusted-list"
              style={{ marginTop: '0.75rem', listStyle: 'none', padding: 0 }}
            >
              {trustedIps.map((tip) => (
                <li
                  key={tip.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '0.75rem',
                    background:
                      'linear-gradient(135deg, rgba(15,23,42,0.95), rgba(15,23,42,0.75))',
                    border: '1px solid rgba(55,65,81,0.85)',
                    marginBottom: '0.5rem',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 2,
                      }}
                    >
                      <FiCheckCircle size={14} style={{ color: '#22c55e' }} />
                      <strong>{tip.ip_address}</strong>
                    </div>
                    <small style={{ opacity: 0.7 }}>
                      Añadida el {formatDateTime(tip.created_at)}
                    </small>
                  </div>
                  <button
                    className="btn-danger"
                    onClick={() => handleDeleteTrusted(tip.id)}
                    disabled={deletingId === tip.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      paddingInline: '0.75rem',
                    }}
                  >
                    <FiTrash2 size={13} />
                    {deletingId === tip.id ? 'Eliminando...' : 'Eliminar'}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {trustedIps.length > 0 && (
            <p
              style={{
                marginTop: '0.9rem',
                fontSize: '0.8rem',
                opacity: 0.8,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Badge variant="info">Consejo</Badge>
              Añade como confiables solo redes que controles (casa, oficina,
              VPN corporativa). Evita marcar conexiones públicas o
              desconocidas.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

export default SecurityLogsPage;
