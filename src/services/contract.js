// Servicios del contrato docs/API.md. Los usa el modo de prueba (VITE_USE_MOCK=true),
// porque el backend simulado (api/mock) implementa ese contrato.
// Para el backend real de Spring Boot se usa services/backend.js.

import { api } from '../api/client.js';
import { CARGOS, TIPOS_HERRAMIENTA, TIPOS_MATERIAL, codeOf, labelOf } from '../config/catalogos.js';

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
// El formulario envía { acceso, rol, ... }; en el contrato, un empleado sin acceso tiene rol null.
const empleadoContrato = (data) => {
  const { acceso, username, ...rest } = data;
  const body = { ...rest, cargo: labelOf(CARGOS, data.cargo) };
  if (acceso === false) body.rol = null;
  return body;
};
const empleadoVista = (e) => ({ ...e, cargo_codigo: codeOf(CARGOS, e.cargo), tiene_acceso: !!e.rol, username: e.rol ? e.email : null });

export const empleadosService = {
  list: async () => (await api.get('/empleados')).map(empleadoVista),
  create: async (data) => empleadoVista(await api.post('/empleados', empleadoContrato(data))),
  update: async (id, data) => empleadoVista(await api.put(`/empleados/${id}`, empleadoContrato(data))),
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
  // La categoría llega como código (OTRO, ELECTRICA…); el contrato guarda el texto.
  create: (data) => api.post('/compras', {
    ...data,
    detalles: data.detalles.map((d) => (d.categoria
      ? { ...d, categoria: labelOf(d.tipo === 'Herramienta' ? TIPOS_HERRAMIENTA : TIPOS_MATERIAL, d.categoria) }
      : d)),
  }),
};
