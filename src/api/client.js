// Cliente HTTP: es el único archivo que se comunica con el backend.
// Arma cada petición, agrega el token de sesión y convierte los errores en mensajes claros.
// Si VITE_USE_MOCK=true, las peticiones se responden con el backend simulado (carpeta mock).

import { mockRequest } from './mock/server.js';
import { ApiError } from './errors.js';

export { ApiError };

// Dirección del backend, tomada del archivo .env.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');
// Si es true, se usa el backend simulado en lugar del real.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const TOKEN_KEY = 'gia.token';

// Guarda el token de sesión en el navegador para no perderlo al recargar.
export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return memoryToken; }
  },
  set(token) {
    memoryToken = token;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Si el navegador bloquea el almacenamiento, el token queda solo en memoria.
    }
  },
  clear() {
    memoryToken = null;
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Si el navegador bloquea el almacenamiento, no hay nada que borrar.
    }
  },
};
let memoryToken = null;

// Permite que AuthContext cierre la sesión cuando el backend responde 401.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

// Convierte un objeto de filtros en texto de consulta: { estado: 'activos' } se vuelve ?estado=activos
function buildQuery(params) {
  if (!params) return '';
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (!entries.length) return '';
  return '?' + new URLSearchParams(entries).toString();
}

// Mensajes por defecto cuando el backend no envía uno.
const DEFAULT_MESSAGES = {
  0: 'No hay conexión con el servidor. Revisa que el backend esté encendido.',
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión expiró. Inicia sesión de nuevo.',
  403: 'Tu rol no tiene permiso para esta acción.',
  404: 'El registro no existe.',
  409: 'La operación entra en conflicto con datos existentes.',
  500: 'El servidor tuvo un error. Intenta de nuevo.',
};

// Rutas de inicio de sesión: un 401 ahí significa credenciales incorrectas, no sesión expirada.
const LOGIN_PATHS = ['/auth/login', '/usuario/login'];
const isLogin = (path) => LOGIN_PATHS.includes(path);

// Función central: hace la petición y devuelve los datos o lanza un ApiError.
async function request(method, path, { body, params } = {}) {
  const token = tokenStore.get();

  // Modo de prueba: la petición no sale a la red.
  if (USE_MOCK) {
    try {
      return await mockRequest(method, path, { body, params, token });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !isLogin(path)) onUnauthorized();
      throw err;
    }
  }

  let response;
  try {
    // Petición real al backend, con el token en el encabezado Authorization.
    response = await fetch(API_URL + path + buildQuery(params), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, DEFAULT_MESSAGES[0]);
  }

  // 204 significa éxito sin contenido, por ejemplo al eliminar.
  if (response.status === 204) return null;

  const isJson = (response.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  // Cualquier código de error se convierte en un ApiError con su mensaje.
  if (!response.ok) {
    if (response.status === 401 && !isLogin(path)) onUnauthorized();
    const message = data?.message || DEFAULT_MESSAGES[response.status] || DEFAULT_MESSAGES[500];
    throw new ApiError(response.status, message, data?.errors);
  }
  return data;
}

// Atajos para cada método HTTP. Los usa services/index.js.
export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body, params) => request('PUT', path, { body, params }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
};
