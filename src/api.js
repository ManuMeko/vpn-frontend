// src/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 15000, // evita cuelgues por respuestas lentas
});

/* ================================================================
   INJECT ACCESS TOKEN EN TODAS LAS PETICIONES
================================================================ */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');

    // Aseguramos objeto headers
    config.headers = config.headers || {};

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Detectar si el cuerpo es FormData (subida de ficheros)
    const isFormData =
      typeof FormData !== 'undefined' && config.data instanceof FormData;

    if (isFormData) {
      // IMPORTANTÍSIMO: no forzar application/json para FormData
      // y eliminar cualquier valor previo para que el navegador
      // añada automáticamente multipart/form-data con boundary.
      delete config.headers['Content-Type'];
      delete config.headers['content-type'];
    } else {
      // Para el resto de peticiones (JSON) sí fijamos application/json
      if (
        !config.headers['Content-Type'] &&
        !config.headers['content-type']
      ) {
        config.headers['Content-Type'] = 'application/json';
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* ================================================================
   REFRESH TOKEN AUTOMÁTICO (si el backend lo permite)
================================================================ */
let isRefreshing = false;
let refreshSubscribers = [];

function onRefreshed(newToken) {
  refreshSubscribers.forEach((callback) => callback(newToken));
  refreshSubscribers = [];
}

function addRefreshSubscriber(callback) {
  refreshSubscribers.push(callback);
}

/* ================================================================
   INTERCEPTOR RESPUESTAS — AUTO REFRESH Y GESTIÓN DE 401/403
================================================================ */
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // Si es 401 por expiración de token y no estamos refrescando
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        // No hay refresh → limpiar y redirigir a login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      // Evitar múltiples llamadas simultáneas de refresh
      if (isRefreshing) {
        return new Promise((resolve) => {
          addRefreshSubscriber((newToken) => {
            originalRequest.headers =
              originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(originalRequest));
          });
        });
      }

      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          'http://127.0.0.1:8000/api/auth/login/refresh/',
          { refresh: refreshToken }
        );

        const newAccessToken = refreshResponse.data.access;

        // Guardamos el nuevo access token
        localStorage.setItem('accessToken', newAccessToken);

        api.defaults.headers = api.defaults.headers || {};
        api.defaults.headers.Authorization = `Bearer ${newAccessToken}`;

        isRefreshing = false;
        onRefreshed(newAccessToken);

        // Reintentamos petición original
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        // Refresh falló → cerrar sesión
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

/* ================================================================
   API TAREAS
   (se apoyan en los endpoints /api/tasks/ del backend Django)
================================================================ */

// Lista de tareas con filtros opcionales
export async function fetchTasks(params = {}) {
  const response = await api.get('/api/tasks/', { params });
  return response.data;
}

// Detalle de una tarea
export async function fetchTaskDetail(taskId) {
  const response = await api.get(`/api/tasks/${taskId}/`);
  return response.data;
}

// Crear nueva tarea
export async function createTask(payload) {
  const response = await api.post('/api/tasks/', payload);
  return response.data;
}

// Actualizar tarea
export async function updateTask(taskId, payload) {
  const response = await api.patch(`/api/tasks/${taskId}/`, payload);
  return response.data;
}

// Eliminar tarea
export async function deleteTask(taskId) {
  const response = await api.delete(`/api/tasks/${taskId}/`);
  return response.data;
}

/* ================================================================
   API AUXILIAR – CATÁLOGOS (DEPARTAMENTOS / USUARIOS)
================================================================ */

// Lista de departamentos (para asignar tareas)
export async function fetchDepartments() {
  const response = await api.get('/api/vpn/departments/');
  return response.data;
}

// Lista de usuarios (para asignar tareas)
export async function fetchUsers() {
  const response = await api.get('/api/auth/users/');
  return response.data;
}

export default api;
