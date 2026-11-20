// Configuración de Vite, la herramienta que ejecuta y compila el proyecto.
// Activa el soporte de React y usa rutas relativas para que el build
// funcione en cualquier carpeta, incluida GitHub Pages.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // base relativa para poder servir el build desde cualquier carpeta
  base: './',
  server: { port: 5173 },
});
