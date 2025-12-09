// src/pages/MyVPNProfilePage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiShield,
  FiKey,
  FiClock,
  FiDownload,
  FiRefreshCcw,
  FiFileText,
  FiAlertCircle,
  FiArrowLeft,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';

function MyVPNProfilePage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [vpnProfile, setVpnProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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

  const loadData = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      // Cargamos usuario y perfil VPN en paralelo
      const [userRes, profileRes] = await Promise.allSettled([
        api.get('/api/auth/me/'),
        api.get('/api/vpn/my-vpn-profile/'),
      ]);

      if (userRes.status === 'fulfilled') {
        setUser(userRes.value.data);
      } else {
        setUser(null);
      }

      if (profileRes.status === 'fulfilled') {
        setVpnProfile(profileRes.value.data);
      } else if (
        profileRes.status === 'rejected' &&
        profileRes.reason &&
        profileRes.reason.response &&
        profileRes.reason.response.status === 404
      ) {
        // 404 → el usuario todavía no tiene perfil VPN
        setVpnProfile(null);
      } else if (profileRes.status === 'rejected') {
        console.error('Error cargando perfil VPN', profileRes.reason);
        setError('No se pudo cargar la información de tu perfil VPN.');
      }
    } catch (err) {
      console.error('Error general cargando datos VPN', err);
      setError('No se pudieron cargar los datos necesarios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const hasProfile = !!vpnProfile;

  // ==============================
  // Handlers
  // ==============================
  const handleGenerateProfile = async () => {
    setGenerating(true);
    setError('');
    setMessage('');

    try {
      const res = await api.post('/api/vpn/my-vpn-profile/');
      setVpnProfile(res.data);
      setMessage('Perfil VPN generado/actualizado correctamente.');
    } catch (err) {
      console.error('Error generando perfil VPN', err);
      const status = err?.response?.status;

      if (status === 403) {
        setError(
          'No tienes permisos para generar un perfil VPN. Contacta con el administrador.'
        );
      } else if (status === 400) {
        setError(
          'La solicitud para generar el perfil VPN no es válida. Revisa tu configuración o contacta con soporte.'
        );
      } else {
        setError(
          'No se pudo generar el perfil VPN. Inténtalo de nuevo más tarde o contacta con el administrador.'
        );
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadConfig = async () => {
    setDownloading(true);
    setError('');
    setMessage('');

    try {
      const res = await api.get('/api/vpn/my-vpn-profile/download/', {
        responseType: 'blob',
      });

      // Intentar obtener el nombre de archivo del header Content-Disposition
      let filename = 'vpn-profile.conf';
      const disposition =
        res.headers['content-disposition'] ||
        res.headers['Content-Disposition'];

      if (disposition) {
        const match = /filename="?([^"]+)"?/i.exec(disposition);
        if (match && match[1]) {
          filename = match[1];
        }
      } else if (user && user.username) {
        filename = `vpn_${user.username}.conf`;
      }

      const blob = new Blob([res.data], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setMessage('Fichero de configuración VPN descargado correctamente.');
    } catch (err) {
      console.error('Error descargando configuración VPN', err);
      const status = err?.response?.status;

      if (status === 404) {
        setError(
          'No se ha encontrado un perfil VPN para tu usuario. Genera primero el perfil antes de descargarlo.'
        );
      } else if (status === 403) {
        setError(
          'No tienes permisos para descargar el fichero de configuración VPN.'
        );
      } else {
        setError(
          'No se pudo descargar el fichero de configuración VPN. Inténtalo de nuevo más tarde.'
        );
      }
    } finally {
      setDownloading(false);
    }
  };

  // ==============================
  // Render
  // ==============================
  if (loading) {
    return (
      <div className="dashboard">
        <p className="loading">Cargando información de tu perfil VPN...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dashboard">
        <p className="alert alert-danger">
          No se pudieron cargar los datos del usuario. Vuelve a iniciar sesión.
        </p>
      </div>
    );
  }

  const hasDepartment = !!user.department;

  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem' }}>Mi acceso VPN</h1>
      <p
        style={{
          marginBottom: '1.1rem',
          opacity: 0.9,
          fontSize: '0.9rem',
          maxWidth: '840px',
        }}
      >
        Desde esta sección puedes gestionar tu{' '}
        <strong>perfil de acceso VPN corporativa</strong>: generar tu perfil si
        aún no existe y descargar el fichero de configuración para tu cliente
        <strong> WireGuard</strong> (aplicación oficial WireGuard u otro
        software compatible con este formato).
      </p>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      {/* ===================== RESUMEN PERFIL VPN ===================== */}
      <Card
        title="Resumen de tu perfil VPN"
        subtitle="Estado actual de tu acceso VPN en el sistema."
        icon={<FiShield size={22} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top left, #0f172a 0, #111827 52%, #020617 100%)',
          border: '1px solid rgba(148,163,184,0.25)',
        }}
      >
        {!hasDepartment ? (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            Actualmente no tienes un departamento asignado, por lo que{' '}
            <strong>no es posible generar un perfil VPN</strong>. Contacta con
            el administrador para que configure tu departamento y permisos.
          </p>
        ) : (
          <>
            {!hasProfile ? (
              <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                Todavía <strong>no tienes un perfil VPN generado</strong>. Puedes
                crearlo utilizando el botón{' '}
                <strong>“Generar/actualizar perfil VPN”</strong> que aparece
                más abajo.
              </p>
            ) : (
              <div
                className="summary-grid"
                style={{ marginTop: 0, gap: '1.1rem' }}
              >
                {/* Identificador */}
                <div
                  className="summary-item"
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: '0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(30,64,175,0.95), rgba(56,189,248,0.9))',
                    border: '1px solid rgba(96,165,250,0.95)',
                    boxShadow: '0 12px 32px rgba(37,99,235,0.55)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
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
                        width: 22,
                        height: 22,
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(15,23,42,0.55)',
                      }}
                    >
                      <FiKey size={13} />
                    </span>
                    <span style={{ fontWeight: 500 }}>
                      Identificador (Common Name)
                    </span>
                  </div>
                  <strong style={{ fontSize: '1rem' }}>
                    {vpnProfile.common_name || 'N/D'}
                  </strong>
                </div>

                {/* Estado del perfil */}
                <div
                  className="summary-item"
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: '0.9rem',
                    background: vpnProfile.is_active
                      ? 'linear-gradient(135deg, rgba(22,101,52,0.9), rgba(34,197,94,0.9))'
                      : 'linear-gradient(135deg, rgba(127,29,29,0.9), rgba(248,113,113,0.9))',
                    border: vpnProfile.is_active
                      ? '1px solid rgba(34,197,94,0.95)'
                      : '1px solid rgba(248,113,113,0.95)',
                    boxShadow: vpnProfile.is_active
                      ? '0 12px 32px rgba(34,197,94,0.5)'
                      : '0 12px 32px rgba(248,113,113,0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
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
                        width: 22,
                        height: 22,
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(15,23,42,0.55)',
                      }}
                    >
                      <FiFileText size={13} />
                    </span>
                    <span style={{ fontWeight: 500 }}>Estado del perfil</span>
                  </div>
                  <strong style={{ fontSize: '1rem' }}>
                    {vpnProfile.is_active ? 'Activo' : 'Inactivo'}
                  </strong>
                </div>

                {/* Fechas */}
                <div
                  className="summary-item"
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: '0.9rem',
                    background:
                      'linear-gradient(135deg, rgba(15,23,42,0.97), rgba(30,64,175,0.7))',
                    border: '1px solid rgba(148,163,184,0.55)',
                    boxShadow: '0 12px 32px rgba(15,23,42,0.8)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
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
                      <FiClock size={13} />
                    </span>
                    <span style={{ fontWeight: 500 }}>
                      Creado / última actualización
                    </span>
                  </div>
                  <div style={{ fontSize: '0.88rem', opacity: 0.95 }}>
                    <div>
                      Creado:{' '}
                      <strong>{formatDateTime(vpnProfile.created_at)}</strong>
                    </div>
                    <div>
                      Actualizado:{' '}
                      <strong>{formatDateTime(vpnProfile.updated_at)}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* ===================== ACCIONES PERFIL VPN ===================== */}
      <Card
        title="Acciones sobre tu perfil VPN"
        subtitle="Genera/actualiza tu perfil y descarga el fichero de configuración."
        icon={<FiKey size={20} />}
        style={{
          marginBottom: '1.6rem',
          background:
            'radial-gradient(circle at top, rgba(30,64,175,0.9), rgba(15,23,42,0.96))',
          border: '1px solid rgba(59,130,246,0.75)',
        }}
      >
        {!hasDepartment ? (
          <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            No puedes gestionar un perfil VPN sin un departamento asignado. Por
            favor, contacta con el administrador para que configure tu
            departamento.
          </p>
        ) : (
          <>
            <p
              style={{
                fontSize: '0.9rem',
                opacity: 0.9,
                marginBottom: '0.9rem',
                maxWidth: '780px',
              }}
            >
              Al generar el perfil se registrará en el sistema un{' '}
              <strong>identificador único</strong> para tu usuario y se
              construirá el fichero de configuración (.conf) con los parámetros
              de la VPN corporativa. Si ya tienes un perfil, la acción lo
              <strong> actualizará</strong> según la configuración actual.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.8rem',
              }}
            >
              <Button
                type="button"
                variant="primary"
                leftIcon={<FiRefreshCcw />}
                onClick={handleGenerateProfile}
                disabled={generating}
              >
                {generating
                  ? 'Generando perfil VPN...'
                  : 'Generar/actualizar perfil VPN'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                leftIcon={<FiDownload />}
                onClick={handleDownloadConfig}
                disabled={downloading || !hasProfile}
              >
                {downloading
                  ? 'Descargando configuración...'
                  : 'Descargar configuración (.conf)'}
              </Button>
            </div>

            {!hasProfile && hasDepartment && (
              <p
                style={{
                  fontSize: '0.85rem',
                  opacity: 0.85,
                  marginTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <FiAlertCircle size={14} />
                <span>
                  Debes generar primero tu perfil VPN antes de poder descargar el
                  fichero de configuración.
                </span>
              </p>
            )}
          </>
        )}
      </Card>

      {/* ===================== NAVEGACIÓN ===================== */}
      <Button
        type="button"
        variant="secondary"
        leftIcon={<FiArrowLeft />}
        onClick={() => navigate('/my-department')}
      >
        Volver a "Mi departamento"
      </Button>
    </div>
  );
}

export default MyVPNProfilePage;
