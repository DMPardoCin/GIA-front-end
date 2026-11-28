// Servicios: una función por cada endpoint del backend, agrupadas por recurso.
// Las páginas llaman a estas funciones y nunca usan fetch directamente.
// Si el backend cambia una ruta, solo hay que ajustarla aquí.

import { api } from '../api/client.js';

const enc = encodeURIComponent;

// Inicio de sesión y datos del usuario actual.
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.put('/auth/me', data),
};

// Inventario: materiales y herramientas (solo consulta).
export const materialesService = {
  list: () => api.get('/materiales'),
};

export const herramientasService = {
  list: () => api.get('/herramientas'),
};

// Modelos de cajas fuertes y su receta.
export const modelosService = {
  list: () => api.get('/modelos'),
  create: (data) => api.post('/modelos', data),
  update: (referencia, data) => api.put(`/modelos/${enc(referencia)}`, data),
};

// Cajas fuertes fabricadas. list acepta filtros como { estado: 'Disponible' }.
export const cajasService = {
  list: (filtros) => api.get('/cajas-fuertes', filtros),
  create: (data) => api.post('/cajas-fuertes', data),
  update: (serial, data) => api.put(`/cajas-fuertes/${enc(serial)}`, data),
};

// Empleados de la empresa.
export const empleadosService = {
  list: () => api.get('/empleados'),
  create: (data) => api.post('/empleados', data),
  update: (id, data) => api.put(`/empleados/${id}`, data),
  remove: (id) => api.del(`/empleados/${id}`),
};

// Préstamos de herramientas y su devolución.
export const prestamosService = {
  list: (estado) => api.get('/prestamos', { estado }),
  create: (data) => api.post('/prestamos', data),
  devolver: (id, data) => api.patch(`/prestamos/${id}/devolucion`, data),
};

// Clientes y ventas.
export const clientesService = {
  list: () => api.get('/clientes'),
  create: (data) => api.post('/clientes', data),
  update: (id, data) => api.put(`/clientes/${id}`, data),
};

export const ventasService = {
  list: () => api.get('/ventas'),
  create: (data) => api.post('/ventas', data),
};

// Proveedores, solicitudes de compra y compras.
export const proveedoresService = {
  list: () => api.get('/proveedores'),
  create: (data) => api.post('/proveedores', data),
  update: (id, data) => api.put(`/proveedores/${id}`, data),
};

export const solicitudesService = {
  list: () => api.get('/solicitudes-compra'),
  create: (data) => api.post('/solicitudes-compra', data),
};

export const comprasService = {
  list: () => api.get('/compras'),
  create: (data) => api.post('/compras', data),
};
