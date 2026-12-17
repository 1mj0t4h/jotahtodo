# Política de seguridad

## Reportar una vulnerabilidad

Si encuentras un problema de seguridad, **no abras un issue público**. Usa
[GitHub Private Vulnerability Reporting](../../security/advisories/new) para
reportarlo de forma privada. Responderemos lo antes posible.

## Modelo de seguridad

- **Sin secretos en el repositorio.** La configuración de Firebase se lee de
  variables de entorno (`.env.local`, ignorado por git). El CI ejecuta
  [gitleaks](https://github.com/gitleaks/gitleaks) en cada push y pull request.
- **La config web de Firebase no es una credencial.** Identifica el proyecto,
  pero no da acceso a los datos. Aun así no se publica en el repo y se
  recomienda restringir la API key por dominio en Google Cloud.
- **Acceso a datos solo para el dueño.** Las [reglas de Firestore](firestore.rules)
  permiten leer y escribir únicamente `users/{uid}/**` al usuario autenticado
  con ese `uid`. Todo lo demás se deniega.
- **Validación en el servidor.** Las reglas validan campos permitidos, tipos,
  longitudes, timestamps del servidor y que la columna de una tarea exista.
- **Datos personales mínimos.** En Firestore no se guarda nombre, email ni
  foto del usuario: solo sus columnas y tareas.
- **Sin caché persistente en el navegador.** Firestore usa caché en memoria, así
  que no quedan tareas guardadas en el dispositivo tras cerrar sesión.
- **Cabeceras de seguridad** (CSP, HSTS, `X-Frame-Options`, etc.) configuradas
  en [`firebase.json`](firebase.json) para Firebase Hosting.
