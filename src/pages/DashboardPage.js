// src/pages/DashboardPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiShield,
  FiActivity,
  FiWifi,
  FiUser,
  FiDownload,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

function DashboardPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [vpnStatus, setVpnStatus] = useState('Desconectada');

  const [securitySummary, setSecuritySummary] = useState({
    lastIp: null,
    lastAccess: null,
    hasSuspicious: false,
    suspiciousCount24h: 0,
    trustedCount: 0,
  });

  // Resumen global para admins/superadmins
  const [adminSummary, setAdminSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ===== Helpers de rol =====
  const getRoleLabel = (roleCode) => {
    switch (roleCode) {
      case 'SUPERADMIN':
        return 'Superadministrador';
      case 'DEPT_ADMIN':
        return 'Administrador de departamento';
      case 'EMPLOYEE':
      default:
        return 'Empleado';
    }
  };

  const isSuperAdmin = (u) => u && u.role === 'SUPERADMIN';
  const isDeptAdmin = (u) => u && u.role === 'DEPT_ADMIN';
  const isAdmin = (u) => isSuperAdmin(u) || isDeptAdmin(u);

  const formatDateTime = (value) => {
    if (!value) return 'N/D';
    try {
      return new Date(value).toLocaleString();
    } catch {
      return String(value);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');

        // 1) Datos del usuario
        const userRes = await api.get('/api/auth/me/');
        const me = userRes.data;
        setUser(me);

        // 2) Resumen de seguridad personal / para alertas
        try {
          const summaryRes = await api.get('/api/security/summary/');
          const s = summaryRes.data || {};

          setSecuritySummary({
            lastIp: s.last_ip || null,
            lastAccess: s.last_access || null,
            hasSuspicious: !!s.has_recent_suspicious,
            suspiciousCount24h: s.suspicious_accesses_last_24h || 0,
            trustedCount: s.total_trusted_ips || 0,
          });
        } catch (e) {
          console.warn('No se pudo cargar el resumen de seguridad', e);
        }

        // 3) Si es admin/superadmin, cargar resumen global
        if (isAdmin(me)) {
          try {
            const adminRes = await api.get('/api/security/admin-summary/');
            setAdminSummary(adminRes.data || null);
          } catch (e) {
            console.warn('No se pudo cargar el resumen global de seguridad', e);
          }
        }
      } catch (err) {
        console.error(err);
        setError('No se pudieron cargar los datos del dashboard.');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  const toggleVpn = () => {
    // Simulación futura: el backend nos dará el estado real
    setVpnStatus((prev) =>
      prev === 'Conectada' ? 'Desconectada' : 'Conectada'
    );
  };

  const goTo = (path) => navigate(path);

  if (!user) {
    return <p style={{ padding: '2rem' }}>Cargando datos...</p>;
  }

  const roleLabel = getRoleLabel(user.role);
  const departmentName = user.department ? user.department.name : 'Sin asignar';
  const departmentCode = user.department ? user.department.code : null;
  const vpnBadgeVariant = vpnStatus === 'Conectada' ? 'success' : 'danger';

  // Texto dinámico de la alerta para admins
  const renderSecurityAlertText = () => {
    // Si tenemos resumen admin, usamos el contador global; si no, contador local
    const globalCount =
      adminSummary?.suspicious_accesses_last_24h ??
      securitySummary.suspiciousCount24h;

    if (isSuperAdmin(user)) {
      return (
        <>
          <strong>Alerta de seguridad global:</strong> se han detectado{' '}
          <strong>{globalCount}</strong> acceso(s) sospechoso(s) en las últimas
          24 horas en la organización. Revisa el{' '}
          <span style={{ fontWeight: 600 }}>Historial de accesos</span> y la{' '}
          <span style={{ fontWeight: 600 }}>auditoría</span> en la sección{' '}
          <span style={{ fontWeight: 600 }}>Seguridad</span>.
        </>
      );
    }

    // Administrador de departamento
    return (
      <>
        <strong>Alerta de seguridad del departamento:</strong> se han detectado{' '}
        <strong>{globalCount}</strong> acceso(s) sospechoso(s) en las últimas 24
        horas. Revisa el{' '}
        <span style={{ fontWeight: 600 }}>Historial de accesos</span> en la
        sección <span style={{ fontWeight: 600 }}>Seguridad</span>.
      </>
    );
  };

  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem', fontSize: '1.7rem' }}>Panel VPN</h1>
      <p
        style={{
          opacity: 0.85,
          marginBottom: '1.25rem',
          fontSize: '0.9rem',
          maxWidth: '820px',
        }}
      >
        Bienvenido, <strong>{user.first_name || user.username}</strong>. Aquí
        tienes una visión global del estado de tu cuenta y de la seguridad de la
        organización.
      </p>

      {error && <p className="alert alert-danger">{error}</p>}
      {loading && <div className="loading">Cargando datos...</div>}

      {/* ===== HERO / PANEL GENERAL ===== */}
      <Card
        style={{
          marginBottom: '1.75rem',
          background:
            'radial-gradient(circle at top left, #0f172a 0, #111827 52%, #020617 100%)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1.5rem',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {/* Bloque usuario */}
          <div style={{ minWidth: 220, flex: 1 }}>
            <p
              style={{
                fontSize: '0.8rem',
                opacity: 0.85,
                marginBottom: '0.25rem',
              }}
            >
              Sesión actual
            </p>
            <h2
              style={{
                margin: 0,
                fontSize: '1.25rem',
                fontWeight: 600,
              }}
            >
              {user.first_name || user.username}
            </h2>
            <p
              style={{
                marginTop: '0.4rem',
                fontSize: '0.85rem',
                opacity: 0.9,
              }}
            >
              {roleLabel}{' '}
              {departmentCode && (
                <span style={{ opacity: 0.8 }}>
                  · {departmentName} ({departmentCode})
                </span>
              )}
              {!departmentCode && (
                <span style={{ opacity: 0.8 }}>
                  · Sin departamento asignado
                </span>
              )}
            </p>
            <p
              style={{
                marginTop: '0.4rem',
                fontSize: '0.8rem',
                opacity: 0.9,
              }}
            >
              Último acceso:{' '}
              <strong>{formatDateTime(user.last_login)}</strong>
            </p>
          </div>

          {/* Bloque VPN */}
          <div
            style={{
              minWidth: 230,
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
            }}
          >
            <p
              style={{
                fontSize: '0.8rem',
                opacity: 0.85,
                marginBottom: 0,
              }}
            >
              Estado de la VPN
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              <Badge variant={vpnBadgeVariant}>
                <FiWifi style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {vpnStatus}
              </Badge>
            </div>

            {/* Botón de conectar/desconectar SOLO superadministrador */}
            {isSuperAdmin(user) && (
              <Button
                variant={vpnStatus === 'Conectada' ? 'secondary' : 'primary'}
                onClick={toggleVpn}
                leftIcon={<FiWifi />}
              >
                {vpnStatus === 'Conectada'
                  ? 'Desconectar VPN'
                  : 'Conectar VPN'}
              </Button>
            )}

            {!isSuperAdmin(user) && (
              <p
                style={{
                  fontSize: '0.78rem',
                  opacity: 0.7,
                  marginTop: '0.25rem',
                }}
              >
                La conexión VPN se gestiona desde el área de administración.
              </p>
            )}

            <p
              style={{
                fontSize: '0.8rem',
                opacity: 0.85,
              }}
            >
              Última IP registrada:{' '}
              <strong>{securitySummary.lastIp || 'N/D'}</strong>
            </p>
          </div>

          {/* Bloque mini-métricas */}
          <div
            style={{
              minWidth: 210,
              flex: 1,
            }}
          >
            <p
              style={{
                fontSize: '0.8rem',
                opacity: 0.85,
                marginBottom: '0.35rem',
              }}
            >
              Seguridad rápida (24h)
            </p>
            <div className="summary-grid" style={{ marginTop: 0 }}>
              {/* Accesos sospechosos SOLO visibles para admins */}
              {isAdmin(user) && (
                <div
                  className="summary-item"
                  style={{
                    borderRadius: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(127,29,29,0.9), rgba(248,113,113,0.9))',
                    border: '1px solid rgba(248,113,113,0.9)',
                    boxShadow: '0 12px 30px rgba(248,113,113,0.45)',
                  }}
                >
                  <small>Accesos sospechosos (tú)</small>
                  <strong>{securitySummary.suspiciousCount24h}</strong>
                </div>
              )}

              <div
                className="summary-item"
                style={{
                  borderRadius: '0.85rem',
                  padding: '0.75rem 0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(22,101,52,0.9), rgba(34,197,94,0.9))',
                  border: '1px solid rgba(34,197,94,0.9)',
                  boxShadow: '0 12px 30px rgba(34,197,94,0.45)',
                }}
              >
                <small>IPs confiables (tú)</small>
                <strong>{securitySummary.trustedCount}</strong>
              </div>

              {isAdmin(user) && (
                <div
                  className="summary-item"
                  style={{
                    borderRadius: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(88,28,135,0.9), rgba(129,140,248,0.9))',
                    border: '1px solid rgba(129,140,248,0.9)',
                    boxShadow: '0 12px 30px rgba(129,140,248,0.45)',
                  }}
                >
                  <small>Accesos sospechosos (global)</small>
                  <strong>
                    {adminSummary?.suspicious_accesses_last_24h ?? 'N/D'}
                  </strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Aviso fuerte SOLO para admins/superadmins */}
      {isAdmin(user) && securitySummary.hasSuspicious && (
        <div className="alert alert-danger">{renderSecurityAlertText()}</div>
      )}

      {/* ===== ACCESOS RÁPIDOS ===== */}
      <Card
        title="Accesos rápidos"
        subtitle="Enlaces directos a las secciones de uso más frecuente."
        icon={<FiActivity size={18} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top, rgba(30,64,175,0.98), rgba(15,23,42,0.96))',
          border: '1px solid rgba(59,130,246,0.75)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '0.9rem',
          }}
        >
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => goTo('/security/logs')}
            leftIcon={<FiShield />}
          >
            Historial de accesos
          </Button>

          {isAdmin(user) && (
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => goTo('/security/audit')}
              leftIcon={<FiActivity />}
            >
              Auditoría de acciones
            </Button>
          )}

          {isAdmin(user) && (
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => goTo('/security/trusted-ips')}
              leftIcon={<FiShield />}
            >
              IPs confiables
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => goTo('/my-department')}
            leftIcon={<FiUser />}
          >
            Mi departamento
          </Button>
        </div>
      </Card>

      {/* ===== BLOQUE SEGURIDAD (2 COLUMNAS) ===== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            isAdmin(user) && adminSummary
              ? 'minmax(0, 1.4fr) minmax(0, 1.6fr)'
              : 'minmax(0, 1fr)',
          gap: '1.5rem',
          marginTop: '0.75rem',
        }}
      >
        <Card
          title="Resumen de seguridad"
          subtitle="Información básica sobre tus últimos accesos."
          icon={<FiShield size={18} />}
          style={{
            background:
              'radial-gradient(circle at top, rgba(49,46,129,0.95), rgba(15,23,42,0.96))',
            border: '1px solid rgba(129,140,248,0.7)',
          }}
        >
          {securitySummary.lastAccess ? (
            <>
              <div className="summary-grid">
                <div
                  className="summary-item"
                  style={{
                    borderRadius: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(37,99,235,0.9), rgba(59,130,246,0.9))',
                    border: '1px solid rgba(59,130,246,0.95)',
                    boxShadow: '0 12px 30px rgba(59,130,246,0.45)',
                  }}
                >
                  <small>Último acceso registrado</small>
                  <strong>{formatDateTime(securitySummary.lastAccess)}</strong>
                </div>

                <div
                  className="summary-item"
                  style={{
                    borderRadius: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(15,23,42,0.95), rgba(30,64,175,0.9))',
                    border: '1px solid rgba(148,163,184,0.6)',
                    boxShadow: '0 12px 30px rgba(15,23,42,0.55)',
                  }}
                >
                  <small>Última IP usada</small>
                  <strong>{securitySummary.lastIp || 'N/D'}</strong>
                </div>

                {/* Accesos sospechosos SOLO admins */}
                {isAdmin(user) && (
                  <div
                    className="summary-item"
                    style={{
                      borderRadius: '0.85rem',
                      padding: '0.75rem 0.9rem',
                      background:
                        'linear-gradient(135deg, rgba(127,29,29,0.9), rgba(248,113,113,0.9))',
                      border: '1px solid rgba(248,113,113,0.95)',
                      boxShadow: '0 12px 30px rgba(248,113,113,0.45)',
                    }}
                  >
                    <small>Accesos sospechosos (últimas 24h)</small>
                    <strong>{securitySummary.suspiciousCount24h}</strong>
                  </div>
                )}

                <div
                  className="summary-item"
                  style={{
                    borderRadius: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(22,101,52,0.9), rgba(34,197,94,0.9))',
                    border: '1px solid rgba(34,197,94,0.9)',
                    boxShadow: '0 12px 30px rgba(34,197,94,0.45)',
                  }}
                >
                  <small>IPs confiables registradas</small>
                  <strong>{securitySummary.trustedCount}</strong>
                </div>
              </div>
              <p style={{ marginTop: '0.6rem', fontSize: '0.85rem' }}>
                Puedes ver el detalle en la sección{' '}
                <strong>Seguridad &gt; Historial de accesos</strong>.
              </p>
            </>
          ) : (
            <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              No hay registros de seguridad todavía.
            </p>
          )}
        </Card>

        {isAdmin(user) && adminSummary && (
          <Card
            title="Visión global de seguridad (administración)"
            subtitle="Solo visible para administradores y superadministradores."
            icon={<FiActivity size={18} />}
            style={{
              background:
                'radial-gradient(circle at top, rgba(8,47,73,0.98), rgba(15,23,42,0.96))',
              border: '1px solid rgba(56,189,248,0.75)',
            }}
          >
            <div
              className="summary-grid"
              style={{ marginTop: '0.75rem' }}
            >
              <div
                className="summary-item"
                style={{
                  borderRadius: '0.85rem',
                  padding: '0.75rem 0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(59,130,246,0.9), rgba(147,197,253,0.9))',
                  border: '1px solid rgba(147,197,253,0.95)',
                  boxShadow: '0 12px 30px rgba(59,130,246,0.45)',
                }}
              >
                <small>Usuarios totales</small>
                <strong>{adminSummary.total_users}</strong>
              </div>
              <div
                className="summary-item"
                style={{
                  borderRadius: '0.85rem',
                  padding: '0.75rem 0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(8,47,73,0.95), rgba(56,189,248,0.9))',
                  border: '1px solid rgba(56,189,248,0.95)',
                  boxShadow: '0 12px 30px rgba(56,189,248,0.45)',
                }}
              >
                <small>Departamentos</small>
                <strong>{adminSummary.total_departments}</strong>
              </div>
              <div
                className="summary-item"
                style={{
                  borderRadius: '0.85rem',
                  padding: '0.75rem 0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(21,128,61,0.95), rgba(74,222,128,0.9))',
                  border: '1px solid rgba(74,222,128,0.95)',
                  boxShadow: '0 12px 30px rgba(34,197,94,0.45)',
                }}
              >
                <small>IPs confiables registradas</small>
                <strong>{adminSummary.total_trusted_ips}</strong>
              </div>
              <div
                className="summary-item"
                style={{
                  borderRadius: '0.85rem',
                  padding: '0.75rem 0.9rem',
                  background:
                    'linear-gradient(135deg, rgba(185,28,28,0.95), rgba(248,113,113,0.9))',
                  border: '1px solid rgba(248,113,113,0.95)',
                  boxShadow: '0 12px 30px rgba(248,113,113,0.45)',
                }}
              >
                <small>Accesos sospechosos (24h, global)</small>
                <strong>
                  {adminSummary.suspicious_accesses_last_24h || 0}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1rem',
                marginTop: '1.1rem',
              }}
            >
              <Card
                title="Último acceso sospechoso"
                style={{
                  background:
                    'radial-gradient(circle at top, rgba(64,18,38,0.98), rgba(15,23,42,0.96))',
                  border: '1px solid rgba(248,113,113,0.85)',
                }}
              >
                {adminSummary.last_suspicious ? (
                  <>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>Fecha / hora: </strong>
                      {formatDateTime(adminSummary.last_suspicious.timestamp)}
                    </p>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>Usuario: </strong>
                      {adminSummary.last_suspicious.username || 'N/D'}
                    </p>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>IP: </strong>
                      {adminSummary.last_suspicious.ip_address}
                    </p>
                    <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
                      <strong>Dispositivo: </strong>
                      {adminSummary.last_suspicious.user_agent || '-'}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
                    No se han registrado accesos sospechosos todavía.
                  </p>
                )}
              </Card>

              <Card
                title="Última acción en auditoría"
                style={{
                  background:
                    'radial-gradient(circle at top, rgba(30,64,175,0.98), rgba(15,23,42,0.96))',
                  border: '1px solid rgba(129,140,248,0.85)',
                }}
              >
                {adminSummary.last_audit ? (
                  <>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>Fecha / hora: </strong>
                      {formatDateTime(adminSummary.last_audit.created_at)}
                    </p>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>Usuario: </strong>
                      {adminSummary.last_audit.username || 'Sistema'}
                    </p>
                    <p style={{ fontSize: '0.85rem' }}>
                      <strong>Acción: </strong>
                      {adminSummary.last_audit.action}
                    </p>
                    <p style={{ fontSize: '0.85rem', opacity: 0.85 }}>
                      <strong>Descripción: </strong>
                      {adminSummary.last_audit.description}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
                    Todavía no hay acciones registradas en la auditoría.
                  </p>
                )}
              </Card>
            </div>
          </Card>
        )}
      </div>

      {/* ===== BLOQUE INFORMACIÓN / VPN + USUARIO ===== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.5rem',
          marginTop: '1.75rem',
        }}
      >
        <Card
          title="Estado de la VPN"
          icon={<FiWifi size={18} />}
          style={{
            background:
              'radial-gradient(circle at top, rgba(8,47,73,0.98), rgba(15,23,42,0.96))',
            border: '1px solid rgba(56,189,248,0.7)',
          }}
        >
          <p style={{ marginBottom: '1rem' }}>
            Estado actual:{' '}
            <Badge variant={vpnBadgeVariant}>{vpnStatus}</Badge>
          </p>

          {/* Botón solo visible para superadministrador */}
          {isSuperAdmin(user) ? (
            <Button
              variant={vpnStatus === 'Conectada' ? 'secondary' : 'primary'}
              onClick={toggleVpn}
              leftIcon={<FiWifi />}
            >
              {vpnStatus === 'Conectada'
                ? 'Desconectar VPN'
                : 'Conectar VPN'}
            </Button>
          ) : (
            <p style={{ fontSize: '0.82rem', opacity: 0.8 }}>
              La conexión y desconexión de la VPN se gestiona desde el área de
              administración. Si necesitas conectarte, contacta con tu
              administrador.
            </p>
          )}
        </Card>

        <Card
          title="Datos del usuario"
          icon={<FiUser size={18} />}
          style={{
            background:
              'radial-gradient(circle at top, rgba(24,24,27,0.98), rgba(15,23,42,0.96))',
            border: '1px solid rgba(148,163,184,0.6)',
          }}
        >
          <p>Usuario: {user.username}</p>
          <p>Email: {user.email || 'No especificado'}</p>
          <p>
            Nombre completo: {user.first_name} {user.last_name}
          </p>
          <p>
            Departamento:{' '}
            {departmentCode ? (
              <>
                {departmentName}{' '}
                <span style={{ opacity: 0.7 }}>({departmentCode})</span>
              </>
            ) : (
              'Sin asignar'
            )}
          </p>
          <p>Rol en la aplicación: {getRoleLabel(user.role)}</p>
        </Card>
      </div>

      {/* ===== DESCARGA CONFIGURACIÓN ===== */}
      <Card
        title="Descarga de configuración"
        icon={<FiDownload size={18} />}
        style={{
          marginTop: '1.5rem',
          background:
            'radial-gradient(circle at top, rgba(30,64,175,0.9), rgba(15,23,42,0.96))',
          border: '1px solid rgba(59,130,246,0.75)',
        }}
      >
        <p style={{ marginBottom: '0.9rem' }}>
          Aquí podrás descargar tu archivo de configuración VPN (WireGuard u
          OpenVPN) una vez que el administrador lo genere.
        </p>
        <Button variant="secondary" disabled leftIcon={<FiDownload />}>
          Descargar configuración (.conf)
        </Button>
      </Card>
    </div>
  );
}

export default DashboardPage;
