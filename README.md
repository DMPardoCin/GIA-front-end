# GIA · Frontend

Interfaz web de **GIA, Gestor de Inventario de Almacén**, para la empresa fabricante de cajas fuertes.

- **Proyecto:** Bases de Datos, Universidad Distrital.
- **Tecnologías:** React 18 + Vite, con React Router e íconos de Lucide. No usa librerías de UI: los componentes y estilos son propios (`src/components/ui`, `src/styles/global.css`).

## Requisitos

- Node.js 18 o superior (recomendado 20+).

## Cómo ejecutarlo

```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm run dev               # abre http://localhost:5173
```

Por defecto arranca en **modo de prueba** (`VITE_USE_MOCK=true`): funciona sin backend, con los datos de los INSERT del proyecto.

Cuentas de prueba (contraseña `gia123`):

| Rol | Correo |
|---|---|
| Administrador | admin@empresa.com |
| Gestor de almacén | jorge.medina@empresa.com |
| Gestor de producción | laura.gomez@empresa.com |
| Gestor de ventas | maria.fernandez@empresa.com |
| Contador | sofia.rojas@empresa.com |

Los cambios del modo de prueba se guardan mientras la pestaña esté abierta. Para volver a los datos iniciales, cierra la pestaña.

## Conectar con el backend

El front se conecta con **GIA-back-end** (Spring Boot, puerto 8080).

1. Levanta el backend (`mvnw spring-boot:run` en GIA-back-end) con PostgreSQL encendido y las credenciales correctas en su `application.properties`.
2. En `.env`:
   ```
   VITE_API_URL=http://localhost:8080
   VITE_USE_MOCK=false
   ```
   Las rutas del backend no llevan el prefijo `/api`.
3. Reinicia `npm run dev`. Vite solo lee el `.env` al arrancar.
4. Inicia sesión con un **usuario** de la tabla `usuario` del backend (no con el correo). Las cuentas se crean desde Administración → Empleados → "Acceso a GIA".

No hay que tocar ninguna página. Todas las llamadas pasan por estos archivos:

| Archivo | Qué hace |
|---|---|
| `src/api/client.js` | `fetch`, manejo de errores y cierre de sesión con 401 |
| `src/services/index.js` | Elige la implementación según `VITE_USE_MOCK` |
| `src/services/backend.js` | Adaptador al backend real: traduce rutas (`/caja_fuerte`, `/venta`…), campos (camelCase, objetos anidados) y enums (`EN_FABRICACION` ↔ "En producción") |
| `src/services/contract.js` | Contrato de `docs/API.md`, que usa el modo de prueba |
| `src/config/catalogos.js` | Enums del backend (cargos, estados, tipos) y su texto en pantalla |

`src/api/mock/server.js` es un backend simulado que implementa `docs/API.md`. El backend real tiene rutas y JSON distintos; `backend.js` hace la traducción.

**Limitaciones del backend actual** (se manejan en el front o quedan pendientes):

- No emite token ni valida roles: la sesión guarda el id del usuario y la matriz de permisos solo se aplica en el menú del front.
- Al registrar una caja fuerte no descuenta los materiales del inventario (RF07). El front solo verifica que haya stock (RF12).
- Operaciones de varios pasos (modelo + receta, caja + encargados, empleado + usuario) se hacen con varias peticiones, no en una sola transacción.
- No existe el rol `CONTADOR`.

## Estructura

```
src/
├── api/
│   ├── client.js          Cliente HTTP (único punto de conexión con el backend)
│   ├── errors.js          ApiError
│   └── mock/              Backend simulado y datos de prueba
├── services/              index.js (elige), backend.js (backend real), contract.js (modo de prueba)
├── config/                roles.js (roles y menú), catalogos.js (enums del backend)
├── context/               Sesión (AuthContext) y avisos (ToastContext)
├── hooks/                 useResource (cargar listas), useForm (formularios con validación)
├── components/
│   ├── layout/            Menú lateral, barra superior, protección de rutas
│   └── ui/                Botón, campos, tabla, modal, estados vacíos y de error
├── pages/                 Una carpeta por módulo del diagrama de casos de uso
│   ├── acceso/  almacen/  produccion/  ventas/  admin/  (contabilidad reutiliza páginas en modo lectura)
├── utils/                 Formatos (pesos, fechas) y validaciones
└── styles/global.css      Estilos y paleta
docs/
├── API.md                 Contrato para el backend
└── CASOS_DE_USO.md        Qué pantalla implementa cada caso de uso
```

## Compilar para producción

```bash
npm run build      # genera dist/
npm run preview    # sirve dist/ para revisarlo
```

- **Rutas sin `#`:** el servidor que publique `dist/` debe redirigir cualquier ruta a `index.html`, porque es una SPA.
- **Hosting sin redirecciones:** usa `VITE_ROUTER_MODE=hash` y las rutas quedan con `#` (`/#/almacen/materiales`).
