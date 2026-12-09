# ADR 0001: JWT de acceso corto con refresh token en cookie httpOnly

- **Estado:** aceptada
- **Fecha:** 2026-12

## Contexto

La API necesita identificar al usuario en cada petición para que cada persona solo acceda a sus
propias tareas. El cliente previsto es una SPA (React) que vive en otro origen, y además la API
podría ser consumida por otros clientes (móvil, scripts).

Opciones valoradas:

1. **Sesiones de servidor**: el servidor guarda la sesión (en memoria o en base de datos) y el
   cliente envía un identificador en una cookie.
2. **JWT de larga duración** guardado en el cliente (por ejemplo, en `localStorage`).
3. **JWT de acceso corto + refresh token en cookie `httpOnly`.**

## Decisión

Se usa la opción 3:

- **Access token**: JWT firmado, caduca a los **15 minutos**, se devuelve en el JSON y el cliente lo
  envía en `Authorization: Bearer ...`. Se guarda **solo en memoria**.
- **Refresh token**: JWT con caducidad de **7 días**, en una cookie con `httpOnly`, `sameSite=strict`
  y `secure` en producción. El JavaScript de la página no puede leerla.
- Cada token lleva un campo `type` (`access` o `refresh`) y se comprueba al verificarlo, para que
  uno no pueda usarse en lugar del otro.
- Las contraseñas se guardan con bcrypt (coste 12). El mensaje de error del login es idéntico si el
  email no existe o la contraseña falla.

## Consecuencias

**Ventajas**

- La API es *stateless*: no hay almacén de sesiones que escalar ni compartir entre instancias.
- Un XSS no puede robar el refresh token (`httpOnly`), y el access token, al durar 15 minutos y
  vivir en memoria, limita el daño si se filtra.
- `sameSite=strict` protege la renovación de sesión frente a CSRF.
- Funciona igual para una SPA y para clientes que no son un navegador.

**Inconvenientes y riesgos asumidos**

- **El refresh token no se puede revocar** antes de que caduque, porque no se guarda en base de
  datos. Si se roba, sirve hasta 7 días. Es la principal limitación de esta versión.
- Un cambio de rol no se refleja hasta que caduca el access token (como máximo 15 minutos), porque
  el rol va dentro del token.
- No hay rotación de refresh tokens ni detección de reutilización.
- Hay que gestionar la renovación en el cliente (pedir un nuevo access token al recibir un 401).

## Mejoras futuras

- Guardar un identificador de cada refresh token (hash) en base de datos para poder **revocarlo**
  en logout o cambio de contraseña.
- **Rotar** el refresh token en cada uso y detectar reutilizaciones.
- Añadir protección CSRF adicional si en el futuro se relaja `sameSite`.

## Alternativas descartadas

- **Sesiones de servidor**: válidas y más fáciles de revocar, pero exigen un almacén compartido
  para escalar y son menos cómodas para clientes que no son navegadores.
- **JWT largo en `localStorage`**: cualquier XSS podría robarlo y no se puede revocar.
