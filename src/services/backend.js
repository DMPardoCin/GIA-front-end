// Adaptador al backend real (GIA-back-end, Spring Boot).
// Las páginas trabajan con la forma de datos de docs/API.md (id_cliente, cliente_nombre…).
// Aquí se traduce cada llamada a las rutas y JSON del backend (camelCase, enums en
// MAYÚSCULAS, objetos anidados) y la respuesta de vuelta a la forma que esperan las páginas.

import { api, ApiError, tokenStore } from '../api/client.js';
import {
  CARGOS, ESTADOS_CAJA, TIPOS_ARTICULO, TIPOS_HERRAMIENTA, TIPOS_MATERIAL, codeOf, labelOf,
} from '../config/catalogos.js';

const enc = encodeURIComponent;
const norm = (s) => String(s ?? '').trim().toLowerCase();

// Algunos listados del backend responden 404 cuando no hay registros. Para la interfaz es una lista vacía.
const orEmpty = (promise) => promise.catch((err) => {
  if (err instanceof ApiError && err.status === 404) return [];
  throw err;
});

// ---------- Conversión de respuestas del backend a la forma de las páginas ----------

const toEmpleado = (e, usuario) => ({
  id: e.id,
  nombre: e.nombre,
  telefono: e.telefono,
  email: e.email,
  cedula: e.cedula,
  cargo: labelOf(CARGOS, e.cargo),
  cargo_codigo: e.cargo,
  rol: e.rol ?? null,
  usuario_id: usuario?.id ?? null,
  username: usuario?.username ?? null,
  tiene_acceso: !!usuario,
});

// Usuario de la sesión: datos del empleado más el id y nombre del usuario.
const toSesion = (u) => ({
  ...toEmpleado(u.empleado || {}, u),
  rol: u.rol ?? u.empleado?.rol ?? null,
});

const toMaterial = (m) => ({
  id: m.id, nombre: m.nombre, cantidad: m.cantidad ?? 0,
  tipo: labelOf(TIPOS_MATERIAL, m.tipo), tipo_codigo: m.tipo,
});

const toCaja = (c) => ({
  serial: c.serial,
  precio: c.precio,
  estado: labelOf(ESTADOS_CAJA, c.estadoCajaFuerte),
  observaciones: c.observaciones,
  referencia: c.modelo?.referencia ?? null,
  modelo_descripcion: c.modelo?.descripcion ?? '',
  encargados: (c.empleados || []).map((e) => ({ id: e.id, nombre: e.nombre })),
});

const toPrestamo = (p) => ({
  id: p.id,
  id_empleado: p.empleado?.id ?? null,
  empleado_nombre: p.empleado?.nombre ?? '',
  id_herramienta: p.herramienta?.id ?? null,
  herramienta_nombre: p.herramienta?.nombre ?? '',
  fecha_prestamo: p.fechaPrestamo,
  fecha_devolucion: p.fechaDevolucion,
  observaciones: p.observaciones,
});

const toCliente = (c, compras = 0) => ({
  id: c.id, nombre: c.nombre, email: c.email, telefono: c.telefono, identificacion: c.identificacion, compras,
});

const toProveedor = (p, compras = 0) => ({
  id: p.id, nombre: p.nombre, email: p.email, telefono: p.telefono, nit: p.NIT ?? p.nit ?? '', compras,
});

const toVenta = (v) => {
  const cajas = (v.cajasFuertes || []).map((c) => ({ serial: c.serial, referencia: c.modelo?.referencia ?? '', precio: c.precio ?? 0 }));
  return {
    id: v.id,
    fecha: v.fecha,
    observaciones: v.observaciones,
    id_cliente: v.cliente?.id ?? null,
    cliente_nombre: v.cliente?.nombre ?? '',
    cajas,
    total: cajas.reduce((s, c) => s + Number(c.precio), 0),
  };
};

const toCompra = (c) => ({
  id: c.id,
  fecha: c.fecha,
  observaciones: c.observaciones,
  id_solicitud_compra: c.solicitudes?.[0]?.id ?? null,
  proveedor: c.proveedor?.id ?? null,
  proveedor_nombre: c.proveedor?.nombre ?? '',
  detalles: (c.detalles || []).map((d, i) => ({
    id: `${c.id}-${i}`, nombre: d.nombreArticulo, cantidad: d.cantidad, precio: d.precio, tipo: labelOf(TIPOS_ARTICULO, d.tipo),
  })),
});

const toSolicitud = (s, idCompra) => ({
  id: s.id,
  fecha: s.fecha,
  estado: s.estado,
  // null mientras está pendiente; si el backend la marca comprada pero no se encuentra la compra, se muestra "—".
  id_compra: idCompra ?? (s.estado === 'COMPRADA' ? '—' : null),
  detalles: (s.detalles || []).map((d, i) => ({
    id: `${s.id}-${i}`, nombre_articulo: d.nombreArticulo, cantidad: d.cantidad, tipo: labelOf(TIPOS_ARTICULO, d.tipo),
  })),
});

// ---------- Inicio de sesión ----------
// El backend no emite token: el login devuelve el usuario. Se guarda su id como "token"
// de sesión para recuperar los datos al recargar (GET /usuario/{id}).

async function usuarioActual() {
  const id = tokenStore.get();
  if (!id || !/^\d+$/.test(id)) throw new ApiError(401, 'Inicia sesión de nuevo.');
  return api.get(`/usuario/${enc(id)}`);
}

export const authService = {
  async login(username, password) {
    const u = await api.post('/usuario/login', { username, password });
    if (!u.rol) throw new ApiError(401, 'Tu usuario no tiene un rol asignado. Habla con el administrador.');
    return { token: String(u.id), usuario: toSesion(u) };
  },

  async me() {
    return toSesion(await usuarioActual());
  },

  // "Actualizar información usuario": datos personales en /empleado y contraseña en /usuario.
  async updateMe(data) {
    const u = await usuarioActual();
    if (data.password_nueva) {
      // El backend no pide la contraseña actual al cambiarla; se verifica aquí con el login.
      try {
        await api.post('/usuario/login', { username: u.username, password: data.password_actual });
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          throw new ApiError(400, 'La contraseña actual no es correcta.', { password_actual: 'No coincide.' });
        }
        throw err;
      }
    }
    await api.put(`/empleado/${u.empleado.id}`, { nombre: data.nombre, email: data.email, telefono: data.telefono });
    if (data.password_nueva) await api.put(`/usuario/${u.id}`, { password: data.password_nueva });
    return toSesion(await api.get(`/usuario/${u.id}`));
  },
};

// ---------- Inventario ----------

export const materialesService = {
  list: async () => (await api.get('/material/buscar')).map(toMaterial),
};

export const herramientasService = {
  // prestadas = préstamos sin fecha de devolución de cada herramienta.
  list: async () => {
    const [herramientas, prestamos] = await Promise.all([api.get('/herramienta/buscar'), api.get('/prestamo_herramienta/buscar')]);
    return herramientas.map((h) => {
      const prestadas = prestamos.filter((p) => p.herramienta?.id === h.id && !p.fechaDevolucion).length;
      const cantidad = h.cantidad ?? 0;
      return {
        id: h.id, nombre: h.nombre, cantidad, tipo: labelOf(TIPOS_HERRAMIENTA, h.tipo), tipo_codigo: h.tipo,
        prestadas, disponibles: cantidad - prestadas,
      };
    });
  },
};

// ---------- Modelos de cajas fuertes y su receta ----------
// En el backend el modelo y su receta (lista_material, lista_herramienta) son recursos separados.

async function recetaDe(referencia) {
  const [mats, hers] = await Promise.all([
    orEmpty(api.get(`/lista_material/modelo/${enc(referencia)}`)),
    orEmpty(api.get(`/lista_herramienta/modelo/${enc(referencia)}`)),
  ]);
  return { mats, hers };
}

function toModelo(m, { mats, hers }, cajas) {
  return {
    referencia: m.referencia,
    descripcion: m.descripcion,
    capacidad: m.capacidad, peso: m.peso, alto: m.alto, ancho: m.ancho,
    materiales: mats.map((l) => ({ id: l.id, id_material: l.material?.id, nombre: l.material?.nombre ?? '', cantidad: l.cantidad })),
    herramientas: hers.map((l) => ({ id: l.id, id_herramienta: l.herramienta?.id, nombre: l.herramienta?.nombre ?? '', cantidad: l.cantidad })),
    unidades_producidas: cajas.filter((c) => c.modelo?.referencia === m.referencia).length,
  };
}

async function obtenerModelo(referencia) {
  const [modelos, cajas] = await Promise.all([
    api.get('/modelo_caja_fuerte/buscar', { referencia }),
    api.get('/caja_fuerte/buscar', { referencia }),
  ]);
  const m = modelos.find((x) => x.referencia === referencia);
  if (!m) throw new ApiError(404, 'El modelo no existe.');
  return toModelo(m, await recetaDe(referencia), cajas);
}

const datosModelo = (data) => ({
  descripcion: data.descripcion, capacidad: data.capacidad, peso: data.peso, alto: data.alto, ancho: data.ancho,
});

async function crearReceta(referencia, data) {
  for (const m of data.materiales || []) {
    await api.post('/lista_material', { modelo: { referencia }, material: { id: m.id_material }, cantidad: m.cantidad });
  }
  for (const h of data.herramientas || []) {
    await api.post('/lista_herramienta', { modelo: { referencia }, herramienta: { id: h.id_herramienta }, cantidad: h.cantidad });
  }
}

export const modelosService = {
  list: async () => {
    const [modelos, cajas] = await Promise.all([api.get('/modelo_caja_fuerte/buscar'), api.get('/caja_fuerte/buscar')]);
    const recetas = await Promise.all(modelos.map((m) => recetaDe(m.referencia)));
    return modelos.map((m, i) => toModelo(m, recetas[i], cajas));
  },

  create: async (data) => {
    // El backend guarda con save(): si la referencia ya existe la sobrescribiría, así que se verifica antes.
    const existentes = await api.get('/modelo_caja_fuerte/buscar', { referencia: data.referencia });
    if (existentes.some((m) => norm(m.referencia) === norm(data.referencia))) {
      throw new ApiError(409, 'Ya existe un modelo con esa referencia.', { referencia: 'Referencia repetida.' });
    }
    await api.post('/modelo_caja_fuerte', { referencia: data.referencia, ...datosModelo(data) });
    await crearReceta(data.referencia, data);
    return obtenerModelo(data.referencia);
  },

  // Reemplaza la receta completa: borra las filas anteriores y crea las nuevas.
  update: async (referencia, data) => {
    await api.put(`/modelo_caja_fuerte/${enc(referencia)}`, datosModelo(data));
    const { mats, hers } = await recetaDe(referencia);
    for (const l of mats) await api.del(`/lista_material/${l.id}`);
    for (const l of hers) await api.del(`/lista_herramienta/${l.id}`);
    await crearReceta(referencia, data);
    return obtenerModelo(referencia);
  },
};

// ---------- Cajas fuertes ----------

export const cajasService = {
  list: async (filtros = {}) => (await api.get('/caja_fuerte/buscar', {
    estado: codeOf(ESTADOS_CAJA, filtros.estado),
    referencia: filtros.referencia,
  })).map(toCaja),

  // El backend genera el serial y deja la caja "En producción" (RN09).
  // Los encargados no se reciben al crear, así que se asignan después con un PUT.
  create: async (data) => {
    const creada = await api.post('/caja_fuerte', {
      precio: data.precio,
      // El backend exige observaciones al crear.
      observaciones: data.observaciones?.trim() || 'Sin observaciones',
      modelo: { referencia: data.referencia },
    });
    if (data.encargados?.length) {
      await api.put(`/caja_fuerte/${enc(creada.serial)}`, { empleados: data.encargados.map((id) => ({ id })) });
    }
    return toCaja(creada);
  },

  update: async (serial, data) => {
    const body = { precio: data.precio, observaciones: data.observaciones ?? undefined };
    if (data.estado) body.estadoCajaFuerte = codeOf(ESTADOS_CAJA, data.estado);
    if (Array.isArray(data.encargados)) body.empleados = data.encargados.map((id) => ({ id }));
    const c = await api.put(`/caja_fuerte/${enc(serial)}`, body);
    return { ...toCaja(c), serial: c.serial ?? serial };
  },
};

// ---------- Empleados y su acceso ----------
// En el backend el empleado (con su rol) y el usuario de acceso (username + contraseña) son tablas distintas.

const datosEmpleado = (data) => ({
  nombre: data.nombre, email: data.email, telefono: data.telefono, cedula: data.cedula,
  cargo: codeOf(CARGOS, data.cargo), rol: data.rol || undefined,
});

async function usuarioDeEmpleado(idEmpleado) {
  const usuarios = await api.get('/usuario');
  return usuarios.find((u) => u.empleado?.id === idEmpleado) ?? null;
}

export const empleadosService = {
  list: async () => {
    const [empleados, usuarios] = await Promise.all([api.get('/empleado/buscar'), api.get('/usuario')]);
    const porEmpleado = new Map(usuarios.map((u) => [u.empleado?.id, u]));
    return empleados.map((e) => toEmpleado(e, porEmpleado.get(e.id)));
  },

  create: async (data) => {
    const e = await api.post('/empleado', datosEmpleado(data));
    if (!data.acceso) return toEmpleado(e);
    try {
      const u = await api.post('/usuario', { username: data.username, password: data.password, empleado: { id: e.id } });
      return toEmpleado(e, u);
    } catch (err) {
      // Si no se pudo crear el usuario, se deshace el empleado para no dejarlo a medias.
      await api.del(`/empleado/${e.id}`).catch(() => {});
      throw err;
    }
  },

  update: async (id, data) => {
    const e = await api.put(`/empleado/${id}`, datosEmpleado(data));
    if (data.acceso === undefined) return toEmpleado(e); // quien llama no gestiona el acceso (RN02)
    let u = await usuarioDeEmpleado(id);
    if (data.acceso && !u) {
      u = await api.post('/usuario', { username: data.username, password: data.password, empleado: { id } });
    } else if (data.acceso && u) {
      const cambios = {};
      if (data.username && data.username !== u.username) cambios.username = data.username;
      if (data.password) cambios.password = data.password;
      if (Object.keys(cambios).length) u = await api.put(`/usuario/${u.id}`, cambios);
    } else if (!data.acceso && u) {
      await api.del(`/usuario/${u.id}`);
      u = null;
    }
    return toEmpleado(e, u);
  },

  remove: (id) => api.del(`/empleado/${id}`),
};

// ---------- Préstamos de herramientas ----------

export const prestamosService = {
  list: async (estado) => {
    const prestamos = (await api.get('/prestamo_herramienta/buscar')).map(toPrestamo);
    if (estado === 'activos') return prestamos.filter((p) => !p.fecha_devolucion);
    if (estado === 'devueltos') return prestamos.filter((p) => p.fecha_devolucion);
    return prestamos;
  },

  create: async (data) => toPrestamo(await api.post('/prestamo_herramienta', {
    fechaPrestamo: data.fecha_prestamo,
    observaciones: data.observaciones,
    empleado: { id: data.id_empleado },
    herramienta: { id: data.id_herramienta },
  })),

  // La devolución recibe la fecha por query; las observaciones se guardan aparte con un PUT.
  devolver: async (id, data) => {
    let p = await api.put(`/prestamo_herramienta/${id}/devolucion`, undefined, { fecha: data.fecha_devolucion });
    if (data.observaciones && data.observaciones !== p.observaciones) {
      p = await api.put(`/prestamo_herramienta/${id}`, { observaciones: data.observaciones });
    }
    return toPrestamo(p);
  },
};

// ---------- Clientes y ventas ----------

const datosContacto = (data) => ({ nombre: data.nombre, email: data.email, telefono: data.telefono });

export const clientesService = {
  // compras = número de ventas del cliente
  list: async () => {
    const [clientes, ventas] = await Promise.all([api.get('/cliente/buscar'), api.get('/venta/buscar')]);
    return clientes.map((c) => toCliente(c, ventas.filter((v) => v.cliente?.id === c.id).length));
  },
  create: async (data) => toCliente(await api.post('/cliente', { ...datosContacto(data), identificacion: data.identificacion })),
  update: async (id, data) => toCliente(await api.put(`/cliente/${id}`, { ...datosContacto(data), identificacion: data.identificacion })),
};

export const ventasService = {
  list: async () => (await api.get('/venta/buscar')).map(toVenta),

  // El backend identifica al cliente por su identificación, no por id.
  create: async (data) => {
    const clientes = await api.get('/cliente/buscar');
    const cliente = clientes.find((c) => c.id === Number(data.id_cliente));
    if (!cliente) throw new ApiError(404, 'El cliente no existe.');
    return toVenta(await api.post('/venta', {
      fecha: data.fecha,
      cliente: { identificacion: cliente.identificacion },
      cajasFuertes: data.seriales.map((serial) => ({ serial })),
    }));
  },
};

// ---------- Proveedores, solicitudes de compra y compras ----------

export const proveedoresService = {
  // compras = número de compras al proveedor
  list: async () => {
    const [proveedores, compras] = await Promise.all([api.get('/proveedor/buscar'), api.get('/compra/buscar')]);
    return proveedores.map((p) => toProveedor(p, compras.filter((c) => c.proveedor?.id === p.id).length));
  },
  create: async (data) => toProveedor(await api.post('/proveedor', { ...datosContacto(data), NIT: data.nit, nit: data.nit })),
  update: async (id, data) => toProveedor(await api.put(`/proveedor/${id}`, { ...datosContacto(data), NIT: data.nit, nit: data.nit })),
};

export const solicitudesService = {
  list: async () => {
    const [solicitudes, compras] = await Promise.all([api.get('/solicitud_compra'), api.get('/compra/buscar')]);
    const compraDe = new Map();
    compras.forEach((c) => (c.solicitudes || []).forEach((s) => compraDe.set(s.id, c.id)));
    return solicitudes.map((s) => toSolicitud(s, compraDe.get(s.id)));
  },

  create: async (data) => toSolicitud(await api.post('/solicitud_compra', {
    fecha: data.fecha,
    detalles: data.detalles.map((d) => ({ nombreArticulo: d.nombre_articulo, cantidad: d.cantidad, tipo: codeOf(TIPOS_ARTICULO, d.tipo) })),
  })),
};

// Después de la compra, el backend registra los artículos nuevos con tipo OTRO/OTRA.
// Si el usuario eligió una categoría, se le asigna aquí.
async function asignarCategoria(detalle) {
  const esHerramienta = detalle.tipo === 'Herramienta';
  const ruta = esHerramienta ? '/herramienta' : '/material';
  const encontrados = await api.get(`${ruta}/buscar`, { nombre: detalle.nombre });
  const item = encontrados.find((x) => norm(x.nombre) === norm(detalle.nombre));
  if (item && item.tipo !== detalle.categoria) await api.put(`${ruta}/${item.id}`, { tipo: detalle.categoria });
}

export const comprasService = {
  list: async () => (await api.get('/compra/buscar')).map(toCompra),

  create: async (data) => {
    const c = await api.post('/compra', {
      fecha: data.fecha,
      observaciones: data.observaciones,
      proveedor: { id: data.proveedor },
      solicitudes: [{ id: data.id_solicitud_compra }],
      detalles: data.detalles.map((d) => ({
        nombreArticulo: d.nombre, cantidad: d.cantidad, precio: d.precio, tipo: codeOf(TIPOS_ARTICULO, d.tipo),
      })),
    });
    // La compra ya quedó registrada: si falla la categoría, no se interrumpe.
    await Promise.all(data.detalles.filter((d) => d.categoria).map((d) => asignarCategoria(d).catch(() => {})));
    return toCompra(c);
  },
};
