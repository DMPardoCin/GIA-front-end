// Servicios: una función por cada operación, agrupadas por recurso.
// Las páginas llaman a estas funciones y nunca usan fetch directamente.
//
// - Modo de prueba (VITE_USE_MOCK=true): contract.js, el contrato de docs/API.md
//   que responde el backend simulado.
// - Backend real (VITE_USE_MOCK=false): backend.js, que traduce cada llamada a las
//   rutas y JSON de GIA-back-end (Spring Boot).

import { USE_MOCK } from '../api/client.js';
import * as contract from './contract.js';
import * as backend from './backend.js';

const impl = USE_MOCK ? contract : backend;

export const {
  authService,
  materialesService,
  herramientasService,
  modelosService,
  cajasService,
  empleadosService,
  prestamosService,
  clientesService,
  ventasService,
  proveedoresService,
  solicitudesService,
  comprasService,
} = impl;
