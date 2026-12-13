# DEP-01 · Registro de despliegue en entorno limpio

Registro de la ejecución del procedimiento de la sección 16 (Guía Semana 16) sobre CineTeca v3.
Cada paso se marca solo con lo observado; lo que no se ejecutó queda en blanco.

| Campo | Valor |
|---|---|
| Versión | v3 · commit `0840e00` |
| Fecha de ejecución completa | 13-12-2026 (tarde) |
| Ejecutó | Gustavo Espinoza |
| Revisó | `__________` |
| Entorno | Windows · proyecto Supabase **existente** del equipo (no se creó uno nuevo) · APK de v3 generado previamente · Samsung Galaxy A53 |
| Resultado global | Aprobado, sin incidencias (con las observaciones de los pasos 4, 5 y 7) |
| Tiempo total | ≈ 1 h (del paso 1 al 8; sin contar la compilación del APK) |

## Pasos

| Paso | Acción / comando | Resultado esperado | Resultado observado | Tiempo | Evidencia |
|---|---|---|---|---|---|
| 1 | `git clone https://github.com/JAlbornozPIXX/Tracker-de-Peliculas.git` y `git checkout v3` | Fuente identificada | OK · HEAD `0840e00` | — | `git rev-parse --short HEAD` |
| 2 | `npm ci` | Dependencias instaladas sin errores | OK, dependencias instaladas | — | Salida de `npm ci` |
| 3 | Crear proyecto en Supabase; copiar `.env.example` a `.env` y completar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_KEY` | Configuración sin secretos en el repositorio | OK · `.env` con la URL y la clave pública del proyecto existente; no aparece en `git status` | — | `git status` no muestra `.env` |
| 4 | SQL Editor: ejecutar `supabase/schema.sql`; luego `seed.sql` (cambiando `seed_email`) y `seed-check.sql` | Tablas, RLS y 50 títulos sintéticos | Se verificó que las tablas ya existían; `schema.sql` **no** se volvió a ejecutar (su repetición la prueba la CI: job «database») | — | Tablas visibles en el Table Editor de Supabase |
| 5 | `npx supabase login` → `npx supabase link --project-ref <ref>` → `npx supabase secrets set TMDB_KEY=<clave>` → `npm run deploy:tmdb-proxy` | Proxy desplegado con su secreto | Se usó el proxy **ya desplegado**; la búsqueda respondió | — | Búsqueda en la app (video de la prueba) |
| 6 | Authentication > URL Configuration: agregar `cineteca://reset-password` en *Redirect URLs* | Los correos de recuperación abren la app | OK · el correo de recuperación llegó y abrió la app | — | Correo de recuperación recibido |
| 7 | `npm run start` (Expo Go) o generar el APK (README › Generar el APK) | App abierta o APK instalado | Se instaló el APK de v3 **generado antes** (compilarlo tarda mucho) en Samsung Galaxy A53 | — | Video de la prueba de la app |
| 8 | Humo: registrarse, buscar «Amélie», agregar con «Ver más tarde», abrir «Para ver» y girar la Ruleta | El título aparece en «Para ver» y la Ruleta sugiere | OK · «Amélie» aparece en «Para ver» y la Ruleta sugiere un título | — | Video de la prueba de la app |

## Incidencias

| # | Paso | Descripción | Acción tomada |
|---|---|---|---|
| — | — | Sin incidencias | — |

---

## Anexo · Verificación preliminar automatizada (13-12-2026, sobre v3)

Antes de la ejecución completa se verificaron, en un contenedor Linux limpio, los pasos que no requieren cuentas del equipo. **No reemplaza los pasos 3 a 8**, que necesitan el proyecto Supabase, la clave de TMDB, la cuenta de EAS y un teléfono. Ejecutada con apoyo de un asistente de IA (Claude); registrar en `IA-USAGE.md`.

| Ítem | Comando | Resultado observado | Tiempo |
|---|---|---|---|
| Fecha / hora | — | 13-12-2026 17:15 (UTC-3) | — |
| Paso 1 | `git clone` y `git checkout v3` | OK · HEAD `0840e00` | 1 s |
| Paso 2 | `npm ci` (Node v22.23.5, npm 10.9.9) | OK, sin errores | < 1 min |
| Paso 3 (parcial) | `git check-ignore -v .env` | `.env` ignorado por `.gitignore:34`; `.env.example` sin secretos | — |
| Paso 4 (equivalente local) | `sh supabase/tests/run.sh` sobre PostgreSQL 16 recién creado | «Base de datos OK: esquema repetible, T-12 y seed» · «Seed OK: 50 títulos, 230 vistas en 2026…» | < 1 s |
| Build | `npx tsc --noEmit` + `npm run lint` | Sin errores | — |
| Pruebas | `npx jest --ci` | 36 suites y 274 pruebas en verde | — |
| Sin TMDB directo | `grep -rnE "api\.themoviedb\.org\|TMDB_API_KEY" src` | 0 hallazgos | — |

| Dependencias | `npm audit` / `npm audit --omit=dev` | 0 críticas, 0 altas; 27 / 9 moderadas | — |

Nota: la CI usa PostgreSQL 17; la verificación local usó PostgreSQL 16. El paso 4 real se hace en el SQL Editor del proyecto Supabase.
