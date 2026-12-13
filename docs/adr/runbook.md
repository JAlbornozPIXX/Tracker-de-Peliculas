# Runbook de CineTeca

Cómo poner en marcha CineTeca, comprobar que funciona y recuperarla cuando algo falla. Complementa la sección 17 del informe y el ADR-08.

> Versión: v3 (tag `v3` sobre `0840e00`; `main @ 43a04f3`). El `README.md` resume la instalación y las fallas comunes; este documento las detalla y agrega respaldo, rollback e incidentes.

## 1. Componentes

| Componente | Qué hace | Dónde se administra |
|---|---|---|
| App Expo / React Native | Interfaz en Android (APK), iOS y web | Este repositorio |
| Supabase: Auth, Postgres, Storage | Cuentas, datos del usuario (seguimiento, listas, vistas, reacciones, retos) y fotos de perfil (bucket `avatars`) | Panel del proyecto en supabase.com |
| Supabase Edge Function `tmdb-proxy` | Único camino hacia TheMovieDB: exige sesión, filtra rutas y parámetros, agrega la clave `TMDB_KEY` y el idioma `es-MX`, y limita a 60 llamadas por minuto por usuario (ADR-08) | `supabase/functions/tmdb-proxy/` y panel → Edge Functions |
| TheMovieDB (API v3) | Búsqueda, fichas, géneros y ruleta | Cuenta de TMDB → Settings → API |
| AsyncStorage (teléfono) | Sesión de Supabase, cola de cambios sin conexión (`cineteca:pending-writes:v1:<userId>`) y tema elegido (`cineteca.theme`) | Dispositivo del usuario |
| EAS Build (`eas.json`) | Genera el APK (perfil `preview`) y el AAB (perfil `production`) | expo.dev |
| GitHub Actions (`ci.yml`) | `tsc`, lint, control de que no haya llamadas directas a TMDB, Jest y prueba de la base (`supabase/tests/run.sh`) | Pestaña Actions del repositorio |

La app **nunca** llama a `api.themoviedb.org` ni lleva la clave de TMDB. La CI falla si `src/` contiene `api.themoviedb.org` o `TMDB_API_KEY`.

## 2. Operación

### 2.1 Configuración inicial

1. Crear un proyecto en Supabase.
2. Copiar `.env.example` a `.env` y completar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_KEY`, que salen del diálogo **Connect** del proyecto (clave publicable). Nunca usar ni subir la clave `service_role`.
3. En **SQL Editor**, ejecutar `supabase/schema.sql`. Se puede repetir sin problemas.
4. En **Authentication → URL Configuration**, agregar `cineteca://reset-password` a las *Redirect URLs*, para que el enlace de recuperación abra la app.
5. Desplegar el proxy de TMDB:

   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>        # el ref es el subdominio de EXPO_PUBLIC_SUPABASE_URL
   npx supabase secrets set TMDB_KEY=<clave de TheMovieDB>
   npm run deploy:tmdb-proxy                    # = supabase functions deploy tmdb-proxy --no-verify-jwt
   ```

   **Sin terminal:** en el panel, ir a **Edge Functions → Deploy a new function → Via Editor**, con el nombre `tmdb-proxy`. Pegar `handler.ts` y después `index.ts`, sin la línea `import … from './handler.ts'`. Luego desactivar **Verify JWT** y agregar `TMDB_KEY` en **Edge Functions → Secrets**.

   `--no-verify-jwt` es intencional: la función valida la sesión por su cuenta, porque con las claves `sb_publishable_` la verificación automática no sirve.
6. Opcional: cargar datos de prueba con `supabase/seed.sql` (antes, cambiar `seed_email`) y verificar con `supabase/seed-check.sql`.

### 2.2 Ejecutar en desarrollo

```bash
npm install
npm run start        # Expo Go / desarrollo
npm run web          # navegador
```

### 2.3 Generar el APK

Con EAS, que compila en la nube y guarda la firma del equipo:

```bash
eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value <url> --visibility plaintext
eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_KEY --value <clave publicable> --visibility plaintext
npm run build:apk    # = eas build --platform android --profile preview
```

EAS no lee `.env`: las variables se cargan una vez por entorno con `eas env:create`.

Sin cuenta de Expo también se puede compilar en local, con Android Studio y JDK 17: `npx expo prebuild --clean --platform android` y luego `cd android && ./gradlew assembleRelease`. Ese APK queda firmado con la clave de depuración. En Windows, además, hay que activar `LongPathsEnabled` en el registro y usar CMake 3.31 o más nueva.

### 2.4 Publicar una versión nueva

1. PR a `main` con la CI en verde y la aprobación de otra persona del equipo (`main` está protegida).
2. **Antes de repartir el APK:**
   - `schema.sql` al día en Supabase. Si falta, los cambios quedan pendientes en el teléfono y algunas pantallas dan error.
   - `tmdb-proxy` desplegada con `TMDB_KEY`. Si falta, se caen la búsqueda, la ruleta y las fichas.
3. Etiquetar el commit liberado (por ejemplo `v3`) y generar el APK desde ese tag.

### 2.5 Tareas periódicas

| Tarea | Frecuencia |
|---|---|
| Abrir el proyecto de Supabase o usar la app (el plan gratuito pausa los proyectos inactivos) | Semanal |
| Respaldo manual de la base (ver 4.2) | Antes de cada versión y semanal |
| Revisar `npm audit` y actualizar dependencias en un PR. Último: 13-12-2026, 0 críticas y altas, 27 moderadas | Mensual |
| Volver a desplegar `tmdb-proxy` cuando cambie `supabase/functions/` | En cada cambio |

## 3. Salud

### 3.1 Prueba de humo (5 pasos)

1. Iniciar sesión con una cuenta de prueba → Inicio muestra «Hola, …».
2. **Descubre** → buscar una película → aparecen resultados con póster. Esto prueba la sesión, el proxy y TMDB.
3. Abrir una ficha, cambiar el estado o la calificación y tocar **Guardar** → aparece «Cambios guardados.», sin la marca «Pendiente de sincronizar». Esto prueba la escritura en Supabase.
4. Agregar la película a una lista y recargar → sigue ahí. Esto prueba la lectura con RLS.
5. **Ruleta** → **Girar** → sale un título. Esto prueba `/discover/movie` en el proxy.

Si los cinco pasos funcionan, el sistema está sano.

**Salud del proxy sin la app:** esta llamada sin sesión debe responder `401`. Si responde otra cosa, la función no está desplegada o falla.

```bash
curl -i -X POST "<SUPABASE_URL>/functions/v1/tmdb-proxy" -H "apikey: <SUPABASE_KEY>"
```

### 3.2 Dónde mirar

| Señal | Dónde |
|---|---|
| Estado del proyecto (activo o pausado), uso y cuotas | Supabase → Project overview |
| Errores del proxy (401, 429, 503, 500) | Supabase → Edge Functions → `tmdb-proxy` → Logs / Invocations |
| Errores de inicio de sesión y correos | Supabase → Authentication → Logs |
| Errores de SQL o RLS | Supabase → Logs → Postgres / API |
| Errores de la app | Consola de Metro (`npm run start`) o `adb logcat` en Android |
| Calidad del código en `main` | GitHub → Actions |
| Estado de TheMovieDB | status.themoviedb.org |
| Base de datos sin tocar Supabase | `sh supabase/tests/run.sh` contra un Postgres local vacío |

### 3.3 Comportamientos esperados (no son fallos)

- Sin red, los cambios se guardan en el teléfono («Guardado en el teléfono: se sincroniza cuando vuelva la conexión») y se suben solos. Se reintenta al abrir la app, al volver a primer plano y cada 15 s mientras haya pendientes.
- Si el servidor tiene un cambio más nuevo, el pendiente se descarta y se avisa al usuario.
- Un 429 ocasional al buscar muy rápido es el límite del proxy funcionando.

## 4. Recuperación

### 4.1 Fallos conocidos

| Situación | Señal observable | Acción / recuperación | Evidencia |
|---|---|---|---|
| Proxy o TMDB caído | «No pudimos conectar con TheMovieDB» + Reintentar; 503 `tmdb_unavailable` en los logs | Revisar los logs en Edge Functions; volver a desplegar con `npm run deploy:tmdb-proxy`; comprobar `TMDB_KEY`; ver status.themoviedb.org | AC-36; `handler.test.ts` |
| Falta la clave de TMDB | «El servidor no tiene configurada la conexión con TheMovieDB»; 500 `misconfigured` | `npx supabase secrets set TMDB_KEY=…` (o Edge Functions → Secrets) | `handler.ts` |
| Clave de TMDB revocada | 503 constante aunque status.themoviedb.org esté en verde. El proxy convierte cualquier error de TMDB en 503 y no registra el código original | Probar la clave aparte con `curl "https://api.themoviedb.org/3/configuration?api_key=<clave>"`. Si responde 401, generar una clave nueva y actualizar `TMDB_KEY`. **No hace falta un APK nuevo** | ADR-08; `handler.ts` |
| Sesión vencida | 401 del proxy; la app vuelve al login | La app renueva la sesión una vez; si falla, iniciar sesión de nuevo | AC-39; `tmdb.test.ts` |
| Exceso de llamadas | 429 «Intenta en un momento» | Esperar un minuto. El límite es por instancia (RSG-03) | AC-41 |
| Proyecto de Supabase pausado | No se puede iniciar sesión; todo falla al conectar | Supabase → **Restore project** y esperar a que esté activo | — |
| Esquema desactualizado o sin red | Cambios en «Pendiente de sincronizar»; pantallas con error | Volver a ejecutar `schema.sql` (se puede repetir); la cola sube los cambios al reconectar | `supabase/tests/run.sh` (CI); `sync-queue.test.ts`, `pending-writes.test.ts` |
| Pérdida o corrupción de datos | Listas o calificaciones que desaparecen; errores al leer tablas | Restaurar el último respaldo manual (4.2). **Limitación:** no hay respaldo automático | Este runbook §4.2 |
| El enlace de recuperación no abre la app | El correo abre una página en blanco o de error | Revisar que `cineteca://reset-password` esté en Authentication → URL Configuration → Redirect URLs | — |
| No se puede subir la foto de perfil | Error al guardar el avatar | Volver a ejecutar `schema.sql`, que crea el bucket `avatars` y sus políticas | — |
| Versión fallida | La prueba de humo falla tras actualizar | Instalar el APK y el commit anteriores (4.3) | Tags `v3` y `v1.0-rc1` |
| CI en rojo en `main` | Check fallido en GitHub | Revertir con `git revert` en un PR y corregir después | `ci.yml` |

### 4.2 Respaldo y restauración de la base

**Respaldo (manual):**

```bash
pg_dump "<cadena de conexión de Supabase>" --schema=public --data-only -Fc -f cineteca-AAAA-MM-DD.dump
```

La cadena sale de Supabase → **Connect** → Direct connection. No guardarla en el repositorio ni el dump: contiene datos de usuarios. El plan gratuito no permite restaurar a un punto en el tiempo.

**Restauración:**

1. Si el proyecto está vacío o es nuevo, ejecutar primero `supabase/schema.sql` y volver a desplegar `tmdb-proxy` (2.1, paso 5).
2. Restaurar los datos:

   ```bash
   pg_restore -d "<cadena de conexión>" --data-only --disable-triggers cineteca-AAAA-MM-DD.dump
   ```

3. Las cuentas están en `auth.users`, que administra Supabase. En un proyecto nuevo, los usuarios deben registrarse otra vez, salvo que se migre `auth` aparte.
4. Las fotos de perfil del bucket `avatars` no van en el dump. Si se pierden, cada usuario vuelve a subir la suya.
5. Correr la prueba de humo (3.1).

### 4.3 Volver a una versión anterior

1. Identificar el último tag estable con `git tag`. Hoy hay dos: `v3` y `v1.0-rc1`.
2. Reinstalar el APK de ese tag, o generarlo de nuevo con `git checkout <tag>`, `npm ci` y `npm run build:apk`.
3. `schema.sql` solo agrega cosas, así que una app anterior funciona con el esquema nuevo. El rollback de código no exige revertir la base.
4. Si el tag es anterior al ADR-08, ese APK llama a TMDB directamente y necesita `EXPO_PUBLIC_TMDB_API_KEY`. **`v1.0-rc1` es anterior al proxy**: hoy `v3` es el único tag posterior. Volver a `v1.0-rc1` significa volver a poner la clave de TMDB en el APK (el riesgo que resolvió ADR-08).

### 4.4 Incidente de seguridad (clave expuesta)

- **`TMDB_KEY`:** revocarla en TMDB, generar una nueva y actualizarla en los secretos de Supabase. Solo vive en el servidor, así que no hace falta un APK nuevo.
- **Clave `service_role` o contraseña de la base:** regenerarlas de inmediato en Supabase (Settings → API / Database), revisar los logs y avisar al equipo.
- **Clave publicable (`sb_publishable_`):** está pensada para ir en la app. La protección real son las políticas RLS (probadas en la CI con `supabase/tests/rls.sql`) y la validación de sesión del proxy.

## 5. Contactos

| Rol | Persona | Contacto |
|---|---|---|
| Responsable de Supabase y proxy | _completar_ | _completar_ |
| Responsable de releases / APK | _completar_ | _completar_ |
| Equipo | _completar_ | _completar_ |
