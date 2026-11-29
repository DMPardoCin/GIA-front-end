// Mapa de rutas de la aplicación.
// Define qué página se muestra en cada dirección y qué rol puede entrar a cada una.
// Las rutas de cada módulo están en una constante aparte para poder comentarlas.

import { Route, Routes } from 'react-router-dom';
import { ROLES } from './config/roles.js';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';

import Login from './pages/acceso/Login.jsx';
import Inicio from './pages/acceso/Inicio.jsx';
import Perfil from './pages/acceso/Perfil.jsx';
import { NoEncontrada, SinPermiso } from './pages/acceso/Mensajes.jsx';

import InventarioPage from './pages/almacen/InventarioPage.jsx';
import Solicitudes from './pages/almacen/Solicitudes.jsx';
import Compras from './pages/almacen/Compras.jsx';
import Prestamos from './pages/almacen/Prestamos.jsx';

import CajasFuertes from './pages/produccion/CajasFuertes.jsx';
import Modelos from './pages/produccion/Modelos.jsx';

import Ventas from './pages/ventas/Ventas.jsx';
import Clientes from './pages/ventas/Clientes.jsx';

import EmpleadosPage from './pages/admin/EmpleadosPage.jsx';
import Proveedores from './pages/admin/Proveedores.jsx';

const { ADMINISTRADOR, GESTOR_ALMACEN, GESTOR_PRODUCCION, GESTOR_VENTAS, CONTADOR } = ROLES;

// Módulo de almacén: inventario, solicitudes, compras y préstamos.
// Solo entra el gestor de almacén. Los modelos se muestran en modo de solo lectura.
const rutasAlmacen = (
  <Route path="almacen" element={<ProtectedRoute roles={[GESTOR_ALMACEN]} />}>
    <Route path="materiales" element={<InventarioPage key="m" tipo="Material" />} />
    <Route path="herramientas" element={<InventarioPage key="h" tipo="Herramienta" />} />
    <Route path="modelos" element={<Modelos readOnly />} />
    <Route path="solicitudes" element={<Solicitudes />} />
    <Route path="compras" element={<Compras />} />
    <Route path="prestamos" element={<Prestamos />} />
  </Route>
);

// Módulo de producción: cajas fuertes, modelos y empleados.
// El gestor de producción puede crear, modificar y eliminar empleados.
const rutasProduccion = (
  <Route path="produccion" element={<ProtectedRoute roles={[GESTOR_PRODUCCION]} />}>
    <Route path="cajas" element={<CajasFuertes />} />
    <Route path="modelos" element={<Modelos />} />
    <Route path="empleados" element={<EmpleadosPage canCreate canEdit canDelete description="Personal de planta que participa en la fabricación de cajas fuertes." />} />
  </Route>
);

// Módulo de ventas: ventas de cajas fuertes y clientes.
const rutasVentas = (
  <Route path="ventas" element={<ProtectedRoute roles={[GESTOR_VENTAS]} />}>
    <Route path="ventas" element={<Ventas />} />
    <Route path="clientes" element={<Clientes />} />
  </Route>
);

// Módulo de administración: empleados con su rol de acceso, y proveedores.
// Solo el administrador puede asignar roles (canAssignRole).
const rutasAdmin = (
  <Route path="admin" element={<ProtectedRoute roles={[ADMINISTRADOR]} />}>
    <Route path="empleados" element={<EmpleadosPage canCreate canEdit canAssignRole description="Empleados de la empresa y el rol con el que acceden a GIA." />} />
    <Route path="proveedores" element={<Proveedores />} />
  </Route>
);

// Módulo de contabilidad: el contador solo consulta, por eso las páginas van sin permisos de edición.
const rutasContabilidad = (
  <Route path="contabilidad" element={<ProtectedRoute roles={[CONTADOR]} />}>
    <Route path="empleados" element={<EmpleadosPage description="Listado de empleados de la empresa." />} />
    <Route path="ventas" element={<Ventas readOnly />} />
    <Route path="compras" element={<Compras readOnly />} />
  </Route>
);

export default function App() {
  // /login es pública. Todo lo demás exige sesión iniciada y se muestra dentro
  // del diseño general (menú lateral y barra superior) de AppLayout.
  // La ruta "*" atrapa cualquier dirección que no exista.
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Inicio />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="sin-permiso" element={<SinPermiso />} />
        {rutasAlmacen}
        {rutasProduccion}
        {rutasVentas}
        {rutasAdmin}
        {rutasContabilidad}
        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  );
}
