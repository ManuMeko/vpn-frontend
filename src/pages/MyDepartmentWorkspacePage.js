// src/pages/MyDepartmentWorkspacePage.js
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiLayers,
  FiCheckCircle,
  FiClock,
  FiTrash2,
  FiUpload,
  FiFileText,
  FiHash,
  FiDownload,
} from 'react-icons/fi';

import api from '../api';
import Card from '../components/Card';
import Button from '../components/Button';

const fieldLabelRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: '0.98rem',
};

const fieldLabelPillStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 22,
  height: 22,
  borderRadius: '999px',
  background: 'rgba(37,99,235,0.18)',
};

const fieldLabelTextStyle = {
  opacity: 0.92,
  fontWeight: 500,
};

function MyDepartmentWorkspacePage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [department, setDepartment] = useState(null);

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);

  const [files, setFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(true);

  const [fileToUpload, setFileToUpload] = useState(null);
  const [fileDescription, setFileDescription] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  const formatDateTime = (val) => {
    if (!val) return 'N/D';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  // ============================
  // Carga de datos
  // ============================
  const loadUserAndDepartment = async () => {
    try {
      setError('');
      const res = await api.get('/api/auth/me/');
      setUser(res.data);
      setDepartment(res.data.department || null);
    } catch (err) {
      console.error('Error cargando usuario/departamento', err);
      setError('No se pudieron cargar los datos de tu departamento.');
    }
  };

  const loadTasks = async () => {
    try {
      setLoadingTasks(true);
      const res = await api.get('/api/vpn/my-tasks/');
      setTasks(res.data || []);
    } catch (err) {
      console.error('Error cargando tareas', err);
      setError('No se pudieron cargar las tareas del departamento.');
    } finally {
      setLoadingTasks(false);
    }
  };

  const loadFiles = async () => {
    try {
      setLoadingFiles(true);
      const res = await api.get('/api/vpn/my-files/');
      setFiles(res.data || []);
    } catch (err) {
      console.error('Error cargando ficheros', err);
      setError('No se pudieron cargar los ficheros del departamento.');
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      await loadUserAndDepartment();
      await Promise.all([loadTasks(), loadFiles()]);
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================
  // Handlers ficheros
  // ============================
  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFileToUpload(file);
  };

  const handleClearSelectedFile = () => {
    setFileToUpload(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadFile = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!fileToUpload) {
      setError('Debes seleccionar un fichero antes de subirlo.');
      return;
    }

    setUploadingFile(true);

    try {
      const formData = new FormData();
      formData.append('file', fileToUpload);
      if (fileDescription) {
        formData.append('description', fileDescription);
      }

      await api.post('/api/vpn/my-files/', formData);

      setMessage('Fichero subido correctamente al repositorio.');
      setFileToUpload(null);
      setFileDescription('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadFiles();
    } catch (err) {
      console.error('Error subiendo fichero', err);
      setError(
        'No se pudo subir el fichero. Revisa el tamaño/permiso o inténtalo de nuevo.'
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (file) => {
    const ok = window.confirm(
      `¿Seguro que quieres eliminar el fichero '${file.original_name}'? Esta acción no se puede deshacer.`
    );
    if (!ok) return;

    try {
      await api.delete(`/api/vpn/my-files/${file.id}/`);
      setMessage(`Fichero '${file.original_name}' eliminado correctamente.`);
      await loadFiles();
    } catch (err) {
      console.error('Error eliminando fichero', err);
      setError('No se pudo eliminar el fichero. Revisa tus permisos.');
    }
  };

  const hasDepartment = !!department;

  // ============================
  // Render
  // ============================
  return (
    <div className="dashboard">
      <h1 style={{ marginBottom: '0.25rem', fontSize: '1.7rem' }}>
        Espacio de trabajo del departamento
      </h1>
      <p
        style={{
          marginBottom: '1.1rem',
          opacity: 0.9,
          fontSize: '0.95rem',
          maxWidth: '820px',
        }}
      >
        Gestiona aquí las <strong>tareas internas</strong> de tu departamento y
        accede al <strong>repositorio de documentos</strong> asociado. Es tu
        zona de trabajo para todo lo relacionado con la VPN corporativa.
      </p>

      {message && <p className="alert alert-ok">{message}</p>}
      {error && <p className="alert alert-danger">{error}</p>}

      {/* ====================== RESUMEN ESPACIO DE TRABAJO ====================== */}
      <Card
        title="Resumen del espacio de trabajo"
        subtitle="Información rápida de tu departamento y estado general."
        icon={<FiLayers size={22} />}
        style={{ marginBottom: '1.6rem' }}
      >
        {hasDepartment ? (
          <div
            className="summary-grid"
            style={{
              marginTop: 0,
              fontSize: '0.95rem',
              gap: '1.1rem',
            }}
          >
            {/* Departamento */}
            <div
              className="summary-item"
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '0.85rem',
                background:
                  'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,64,175,0.65))',
                boxShadow: '0 14px 40px rgba(15,23,42,0.95)',
                border: '1px solid rgba(148,163,184,0.36)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 6,
              }}
            >
              <div
                style={{
                  ...fieldLabelRowStyle,
                  justifyContent: 'center',
                }}
              >
                <span style={fieldLabelPillStyle}>
                  <FiLayers size={13} />
                </span>
                <span style={fieldLabelTextStyle}>Departamento</span>
              </div>
              <strong style={{ fontSize: '1rem' }}>{department.name}</strong>
            </div>

            {/* Código */}
            <div
              className="summary-item"
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '0.85rem',
                background: 'rgba(15,23,42,0.97)',
                border: '1px solid rgba(148,163,184,0.32)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 6,
                boxShadow: '0 12px 30px rgba(15,23,42,0.85)',
              }}
            >
              <div
                style={{
                  ...fieldLabelRowStyle,
                  justifyContent: 'center',
                }}
              >
                <span style={fieldLabelPillStyle}>
                  <FiHash size={13} />
                </span>
                <span style={fieldLabelTextStyle}>Código</span>
              </div>
              <strong style={{ fontSize: '1rem' }}>{department.code}</strong>
            </div>

            {/* Nº tareas */}
            <div
              className="summary-item"
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '0.85rem',
                background: 'rgba(15,23,42,0.97)',
                border: '1px solid rgba(56,189,248,0.32)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 6,
                boxShadow: '0 12px 30px rgba(8,47,73,0.7)',
              }}
            >
              <div
                style={{
                  ...fieldLabelRowStyle,
                  justifyContent: 'center',
                }}
              >
                <span style={fieldLabelPillStyle}>
                  <FiCheckCircle size={13} />
                </span>
                <span style={fieldLabelTextStyle}>N.º tareas</span>
              </div>
              <strong style={{ fontSize: '1rem' }}>{tasks.length}</strong>
            </div>

            {/* Nº documentos */}
            <div
              className="summary-item"
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '0.85rem',
                background: 'rgba(15,23,42,0.97)',
                border: '1px solid rgba(129,140,248,0.42)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 6,
                boxShadow: '0 12px 32px rgba(30,64,175,0.85)',
              }}
            >
              <div
                style={{
                  ...fieldLabelRowStyle,
                  justifyContent: 'center',
                }}
              >
                <span style={fieldLabelPillStyle}>
                  <FiFileText size={13} />
                </span>
                <span style={fieldLabelTextStyle}>N.º documentos</span>
              </div>
              <strong style={{ fontSize: '1rem' }}>{files.length}</strong>
            </div>
          </div>
        ) : (
          <p style={{ fontSize: '0.95rem', opacity: 0.9 }}>
            Actualmente no tienes ningún departamento asignado. Hasta que no se
            complete tu alta no podrás gestionar tareas ni documentos.
          </p>
        )}
      </Card>

      {/* ====================== GRID: TAREAS + DOCUMENTOS ====================== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1.9fr)',
          gap: '1.7rem',
          alignItems: 'flex-start',
        }}
      >
        {/* ------------------- BLOQUE TAREAS (solo enlace al tablero) ------------------- */}
        <Card
          title="Tareas del departamento"
          subtitle="Consulta y gestiona las tareas desde el tablero central de tareas."
          icon={<FiCheckCircle size={20} />}
        >
          {!hasDepartment ? (
            <p style={{ fontSize: '0.95rem', opacity: 0.9 }}>
              Sin departamento asignado. No puedes acceder todavía al tablero de
              tareas.
            </p>
          ) : (
            <>
              {loadingTasks ? (
                <div className="loading">Cargando resumen de tareas...</div>
              ) : (
                <p
                  style={{
                    fontSize: '0.93rem',
                    opacity: 0.9,
                    marginBottom: '0.9rem',
                  }}
                >
                  Actualmente tu departamento tiene{' '}
                  <strong>{tasks.length}</strong> tareas registradas. La
                  creación, edición y asignación de tareas se realiza en el{' '}
                  <strong>tablero central de tareas</strong>.
                </p>
              )}

              <Button
                type="button"
                variant="primary"
                leftIcon={<FiCheckCircle />}
                onClick={() => navigate('/tasks')}
                style={{ minWidth: 220, justifyContent: 'center' }}
              >
                Abrir tablero de tareas
              </Button>
            </>
          )}
        </Card>

        {/* ------------------- BLOQUE FICHEROS ------------------- */}
        <Card
          title="Repositorio de documentos"
          subtitle="Ficheros compartidos del departamento (procedimientos, listados, etc.)."
          icon={<FiFileText size={20} />}
        >
          {loadingFiles ? (
            <div className="loading">Cargando ficheros...</div>
          ) : !hasDepartment ? (
            <p style={{ fontSize: '0.95rem', opacity: 0.9 }}>
              Sin departamento asignado. No puedes acceder al repositorio
              todavía.
            </p>
          ) : files.length === 0 ? (
            <p style={{ fontSize: '0.95rem', opacity: 0.9 }}>
              No hay ficheros registrados. Sube el primero para compartirlo con
              tu departamento.
            </p>
          ) : (
            <div className="table-wrapper" style={{ marginBottom: '1.1rem' }}>
              <table className="logs-table" style={{ fontSize: '0.9rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '38%' }}>Nombre</th>
                    <th style={{ width: '22%' }}>Subido por</th>
                    <th style={{ width: '16%' }}>Fecha</th>
                    <th style={{ width: '24%', textAlign: 'right' }}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((f) => {
                    const uploader =
                      typeof f.uploaded_by_display === 'string'
                        ? f.uploaded_by_display
                        : f.uploaded_by_display &&
                          f.uploaded_by_display.username
                        ? f.uploaded_by_display.username
                        : 'N/D';

                    return (
                      <tr key={f.id}>
                        <td>
                          <div style={{ fontWeight: 500 }}>
                            {f.original_name}
                          </div>
                          {f.description && (
                            <div
                              style={{
                                fontSize: '0.84rem',
                                opacity: 0.78,
                                marginTop: 2,
                                maxWidth: '360px',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={f.description}
                            >
                              {f.description}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontSize: '0.86rem' }}>{uploader}</div>
                        </td>
                        <td>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: '0.85rem',
                            }}
                          >
                            <FiClock size={13} />
                            <span>{formatDateTime(f.created_at)}</span>
                          </div>
                        </td>
                        <td
                          style={{
                            textAlign: 'right',
                            paddingTop: '0.45rem',
                            paddingBottom: '0.45rem',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              gap: '0.45rem',
                            }}
                          >
                            {f.file_url && (
                              <a
                                href={f.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                                style={{
                                  width: '118px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 6,
                                  textDecoration: 'none',
                                }}
                              >
                                <FiDownload size={14} />
                                Descargar
                              </a>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              leftIcon={<FiTrash2 />}
                              style={{
                                width: '118px',
                                paddingInline: '0.65rem',
                                justifyContent: 'center',
                              }}
                              onClick={() => handleDeleteFile(f)}
                            >
                              Eliminar
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Formulario subida fichero */}
          {hasDepartment && (
            <div
              style={{
                marginTop: '1.1rem',
                paddingTop: '0.85rem',
                borderTop: '1px dashed #1f2937',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  marginBottom: '0.7rem',
                  fontSize: '1.02rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <FiUpload size={18} />
                Subir nuevo documento
              </h3>

              <form
                className="auth-form"
                onSubmit={handleUploadFile}
                style={{ maxWidth: '430px', paddingRight: '0.45rem' }}
              >
                <label>
                  <div style={{ ...fieldLabelRowStyle, marginBottom: 4 }}>
                    <span style={fieldLabelPillStyle}>
                      <FiFileText size={13} />
                    </span>
                    <span style={fieldLabelTextStyle}>Descripción</span>
                  </div>
                  <input
                    type="text"
                    value={fileDescription}
                    onChange={(e) => setFileDescription(e.target.value)}
                    placeholder="Descripción breve del fichero (opcional)"
                  />
                </label>

                <label>
                  <div style={{ ...fieldLabelRowStyle, marginBottom: 4 }}>
                    <span style={fieldLabelPillStyle}>
                      <FiUpload size={13} />
                    </span>
                    <span style={fieldLabelTextStyle}>Fichero</span>
                  </div>
                  <div className="file-input-row">
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileChange}
                      className="file-input-hidden"
                      style={{ display: 'none' }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      leftIcon={<FiUpload />}
                      onClick={() =>
                        fileInputRef.current && fileInputRef.current.click()
                      }
                    >
                      Seleccionar archivo
                    </Button>
                    <span
                      className="file-input-filename"
                      style={{ fontSize: '0.9rem', opacity: 0.9 }}
                    >
                      {fileToUpload
                        ? fileToUpload.name
                        : 'Ningún archivo seleccionado'}
                    </span>
                    {fileToUpload && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        leftIcon={<FiTrash2 />}
                        onClick={handleClearSelectedFile}
                      >
                        Quitar archivo
                      </Button>
                    )}
                  </div>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  leftIcon={<FiUpload />}
                  disabled={uploadingFile}
                >
                  {uploadingFile ? 'Subiendo fichero...' : 'Subir fichero'}
                </Button>
              </form>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default MyDepartmentWorkspacePage;
