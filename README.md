<p align="center">
  <img src="public/favicon.svg" width="88" alt="jotahtodo" />
</p>

<h1 align="center">jotahtodo</h1>

<p align="center">
  Tablero personal de tareas: organiza tu trabajo en columnas, mueve tarjetas con arrastrar y soltar
  y encuéntralo todo sincronizado en cualquier dispositivo.
</p>

<p align="center">
  <a href="https://1mj0t4h.github.io/jotahtodo/"><strong>Abrir jotahtodo →</strong></a>
</p>

<p align="center">
  <a href="../../actions/workflows/ci.yml"><img src="../../actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT" />
</p>

<p align="center">
  <img src="docs/screenshot.png" alt="Tablero de jotahtodo" width="900" />
</p>

## Funcionalidades

- **Inicio de sesión con Google.** Cada persona tiene su propio tablero privado.
- **Columnas personalizables.** Empieza con _Por hacer_, _En progreso_ y _Hecho_; crea, renombra, elimina y reordena columnas arrastrándolas.
- **Tareas con detalle.** Se crean y editan en un popup con título, columna, etiquetas, fecha estimada, descripción y subtareas.
- **Etiquetas de colores.** Crea, edita y elimina etiquetas con nombre y color, y aplícalas a cualquier tarea.
- **Tarjetas de colores.** Cada tarjeta puede tener un color de fondo, elegido para que el texto blanco se lea bien sobre el tema oscuro.
- **Fecha estimada.** Cada tarea puede tener una fecha estimada que se muestra en la tarjeta.
- **Subtareas.** Una lista de checks por tarea; la tarjeta muestra cuántas van completadas y el porcentaje.
- **Arrastrar y soltar** entre columnas y dentro de cada una, con mouse, pantalla táctil o teclado.
- **Sincronización en tiempo real** con Cloud Firestore.
- **Seguro por defecto.** Reglas de Firestore estrictas y probadas, sin secretos en el repositorio.
- **Responsive y accesible.** Diálogos nativos, foco visible y soporte para `prefers-reduced-motion`.

## Stack

| Capa | Tecnología |
| --- | --- |
| UI | React 19 + TypeScript |
| Build | Vite |
| Drag & drop | dnd-kit |
| Autenticación | Firebase Authentication (Google) |
| Base de datos | Cloud Firestore |
| Hosting | Firebase Hosting |
| Calidad | oxlint, Vitest, Firebase Emulator Suite, gitleaks |

## Puesta en marcha

### Requisitos

- Node.js 20.19 o superior
- Un proyecto de Firebase
- Java 25+ solo si vas a correr los emuladores o los tests de reglas

### 1. Configurar Firebase

En la [consola de Firebase](https://console.firebase.google.com/):

1. **Authentication → Método de acceso:** habilita **Google**.
2. **Firestore Database:** crea la base de datos en modo producción.
3. **Configuración del proyecto → Tus apps:** registra una **app web** y copia su configuración.
4. **Authentication → Configuración → Dominios autorizados:** deja solo los dominios donde publiques la app (y `localhost` para desarrollo).

### 2. Variables de entorno

```bash
cp .env.example .env.local
```

Completa `.env.local` con los valores de tu app web. Este archivo está en `.gitignore` y **nunca** debe subirse.

### 3. Instalar y ejecutar

```bash
npm install
npm run dev
```

Abre <http://localhost:5173>.

### Desarrollo con emuladores (opcional)

Para trabajar sin tocar datos reales, pon `VITE_USE_FIREBASE_EMULATORS=true` en `.env.local` y ejecuta:

```bash
npx firebase emulators:start --only auth,firestore --project demo-jotahtodo
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck y build de producción en `dist/` |
| `npm run lint` | Lint con oxlint |
| `npm test` | Tests unitarios |
| `npm run test:rules` | Tests de las reglas de Firestore con el emulador |
| `npm run deploy:rules` | Publica reglas e índices de Firestore |
| `npm run deploy` | Build y publicación en Firebase Hosting + Firestore |

## Despliegue

### GitHub Pages

El workflow [`pages.yml`](.github/workflows/pages.yml) publica la app en cada push a `main`.

1. **Settings → Pages → Source:** selecciona **GitHub Actions**.
2. **Settings → Secrets and variables → Actions:** crea los secretos `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` y `VITE_FIREBASE_APP_ID`.
3. **Firebase → Authentication → Configuración → Dominios autorizados:** agrega `<usuario>.github.io`.
4. Publica las reglas de Firestore con `npm run deploy:rules`.

> La config web de Firebase termina dentro del JavaScript publicado (así funciona cualquier app web de Firebase). No da acceso a los datos: eso lo controlan el login y las reglas de Firestore.

### Firebase Hosting

```bash
npx firebase login
npx firebase use --add      # elige tu proyecto; crea .firebaserc (ignorado por git)
npm run deploy
```

> Despliega las reglas (`npm run deploy:rules`) **antes** de usar la app en producción.

## Modelo de datos

```
users/{uid}                      { createdAt }
users/{uid}/columns/{columnId}   { title, position, createdAt }
users/{uid}/tasks/{taskId}       { title, description, columnId, position, labelIds, dueDate, createdAt, updatedAt }
users/{uid}/labels/{labelId}     { name, color, createdAt }
```

El orden de columnas y tareas usa posiciones numéricas: mover una tarjeta solo reescribe ese documento.

## Seguridad

- Solo el usuario autenticado puede leer y escribir dentro de `users/{uid}`. Todo lo demás se deniega.
- Las reglas validan campos permitidos, tipos, longitudes y timestamps del servidor.
- No se guarda nombre, email ni foto en Firestore.
- La configuración de Firebase vive en variables de entorno; el CI escanea cada commit con gitleaks.
- Cabeceras CSP, HSTS y anti-clickjacking en Firebase Hosting.

Recomendado en producción:

- Restringir la API key por **referentes HTTP** en Google Cloud Console → APIs y servicios → Credenciales.
- Activar **App Check** con reCAPTCHA Enterprise.

Más detalles en [SECURITY.md](SECURITY.md).

## Estructura

```
src/
  auth/         Contexto y proveedor de autenticación
  board/        Tipos, acceso a Firestore, orden y hook del tablero
  components/   Componentes de la interfaz
  lib/          Inicialización de Firebase
tests/          Tests de reglas de Firestore
firestore.rules Reglas de seguridad
firebase.json   Hosting, cabeceras y emuladores
```

## Licencia

[MIT](LICENSE)
