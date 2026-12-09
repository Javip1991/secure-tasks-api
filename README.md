# Secure Tasks API

![CI](https://github.com/Javip1991/secure-tasks-api/actions/workflows/ci.yml/badge.svg)

API REST de tareas con autenticación JWT, roles y seguridad en capas, hecha como la haría un
equipo: validación, tests de integración, documentación OpenAPI, Docker y CI.

## Qué demuestra

- **Autenticación completa:** registro, login, refresh y logout. Access token de 15 minutos y
  refresh token en cookie `httpOnly`.
- **Autorización:** roles `USER` y `ADMIN`, y protección frente a **IDOR** (cada consulta filtra
  por propietario).
- **Seguridad en capas:** `helmet`, CORS restringido, límite de peticiones, límite de tamaño del
  cuerpo, validación con Zod y errores sin stack traces.
- **Calidad:** tests de integración con Jest y Supertest, ESLint y `npm audit` en el CI.
- **Despliegue reproducible:** Dockerfile multi-etapa con usuario no root y `docker compose`.

## Stack

Node.js (LTS), Express 5, PostgreSQL 17, Prisma, Zod, bcryptjs, jsonwebtoken, helmet, cors,
express-rate-limit, pino, Jest + Supertest, Swagger UI, Docker y GitHub Actions.

## Arquitectura

```mermaid
flowchart LR
  C[Cliente] --> M["helmet · CORS · rate limit · límite de JSON"]
  M --> A["/api/auth"]
  M --> T["requireAuth → /api/tasks"]
  M --> AD["requireAuth + requireRole ADMIN → /api/admin"]
  A --> S[Servicios]
  T --> S
  AD --> S
  S --> P[Prisma]
  P --> DB[("PostgreSQL")]
```

Cada módulo separa rutas, controlador, servicio y esquemas de validación. `app.js` (configura
Express) está separado de `server.js` (abre el puerto), lo que permite testear sin ocupar puertos.

## Arranque rápido con Docker

```bash
git clone https://github.com/Javip1991/secure-tasks-api.git
cd secure-tasks-api
cp .env.example .env
```

Genera un secreto y pégalo en `JWT_SECRET` dentro de `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Levanta la API y la base de datos (las migraciones se aplican solas):

```bash
docker compose up --build
```

- API: http://localhost:3000
- Documentación interactiva: http://localhost:3000/docs
- Salud: http://localhost:3000/health

## Desarrollo local

```bash
docker compose up -d db      # solo la base de datos (puerto 15432)
npm ci
npx prisma migrate dev
npm run dev
```

## Tests

Los tests usan una base de datos aparte (`tasks_test`) y se niegan a ejecutarse contra otra.

```bash
docker compose exec db psql -U app -d tasks -c "CREATE DATABASE tasks_test;"
DATABASE_URL="postgresql://app:app@localhost:15432/tasks_test" npx prisma migrate deploy
npm test -- --coverage
```

## Variables de entorno

| Variable       | Descripción                                        | Por defecto             |
| -------------- | -------------------------------------------------- | ----------------------- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL                    | obligatoria             |
| `JWT_SECRET`   | Secreto de firma de los JWT (mínimo 32 caracteres) | obligatoria             |
| `PORT`         | Puerto de la API                                   | `3000`                  |
| `NODE_ENV`     | `development`, `test` o `production`               | `development`           |
| `CORS_ORIGIN`  | Origen permitido para CORS                         | `http://localhost:5173` |

La configuración se valida al arrancar: si falta algo, la app no inicia.

## Endpoints

| Método | Ruta                 | Acceso      | Descripción              |
| ------ | -------------------- | ----------- | ------------------------ |
| GET    | `/health`            | Público     | Estado de la API         |
| POST   | `/api/auth/register` | Público     | Crear cuenta             |
| POST   | `/api/auth/login`    | Público     | Iniciar sesión           |
| POST   | `/api/auth/refresh`  | Cookie      | Renovar el access token  |
| POST   | `/api/auth/logout`   | Público     | Cerrar sesión            |
| GET    | `/api/tasks`         | Autenticado | Listar tareas (paginado) |
| POST   | `/api/tasks`         | Autenticado | Crear tarea              |
| PATCH  | `/api/tasks/:id`     | Autenticado | Actualizar tarea propia  |
| DELETE | `/api/tasks/:id`     | Autenticado | Borrar tarea propia      |
| GET    | `/api/admin/users`   | ADMIN       | Listar usuarios          |

El contrato completo está en [`openapi.yaml`](openapi.yaml) y en `/docs`.

## Decisiones de seguridad

- **Contraseñas:** hash con bcrypt (coste 12). El login devuelve el mismo error si el email no
  existe o la contraseña falla.
- **Tokens:** access de 15 minutos y refresh de 7 días en cookie `httpOnly`, `sameSite=strict` y
  `secure` en producción. Cada token lleva un `type` que se verifica.
- **IDOR:** las consultas de tareas filtran por propietario y devuelven `404` (no `403`) para
  tareas ajenas. El propietario se toma del token, nunca del cuerpo de la petición.
- **Errores:** formato uniforme `{ error: { code, message } }`, sin stack traces.
- **Contenedor:** imagen multi-etapa, proceso sin privilegios de root y sin `.env` dentro de la
  imagen.
- **Repositorio:** `main` protegida (PR + CI obligatorio), Dependabot y escaneo de secretos.

La decisión de autenticación está razonada en
[`docs/adr/0001-jwt-vs-sessions.md`](docs/adr/0001-jwt-vs-sessions.md).

## Capturas

|                                                   |                                                   |
| ------------------------------------------------- | ------------------------------------------------- |
| ![Swagger](docs/screenshots/00-swagger.png)       | ![Login 401](docs/screenshots/04-login-401.png)   |
| ![Swagger](docs/screenshots/01-swagger.png)       | ![Login 401](docs/screenshots/04.1-login-401.png) |
| ![Register](docs/screenshots/02-register.png)     | ![Auth](docs/screenshots/05-auth.png).            |
| ![Register](docs/screenshots/02.1-register.png)   | ![CI](docs/screenshots/06-ci-checks.png)          |
| ![Login 200](docs/screenshots/03-login-200.png)   | ![Tests](docs/screenshots/07-tests-coverage.png)  |
| ![Login 200](docs/screenshots/03.1-login-200.png) | ![Docker](docs/screenshots/08-docker.png)         |

## Limitaciones conocidas

- El refresh token no se guarda en base de datos, así que no se puede revocar antes de caducar
  (ver el ADR para las mejoras previstas: revocación y rotación).
- Un cambio de rol no se refleja hasta que caduca el access token (máximo 15 minutos).
- El límite de peticiones es en memoria, por lo que no se comparte entre varias instancias.

## Estructura

```
src/
  config/        validación de variables de entorno
  lib/           prisma, logger, AppError
  middlewares/   auth, validate, errorHandler
  modules/       auth, tasks, admin (rutas, controlador, servicio, esquemas)
  app.js         configuración de Express
  server.js      arranque del servidor
prisma/          esquema y migraciones
tests/           tests de integración
docs/adr/        decisiones de arquitectura
```
