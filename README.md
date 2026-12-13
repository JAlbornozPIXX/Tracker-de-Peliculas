# CineTeca

App Android (Expo + Supabase) para organizar películas por estado, calificarlas en cuartos de estrella con una nota privada y decidir qué ver con la Ruleta.

- **Destinatario:** docente de INF524 y evaluador externo (versión demostrativa, entorno académico).
- **Versión:** 1.0.0, entrega `v3` (tag sobre el commit final). Anterior: `v1.0-rc1`.
- **Estado:** candidata; faltan el tag, la prueba de transferencia y el acta.

## Alcance

- **Entregado:** catálogo y estados, calificación y nota privada, listas, Ruleta, vergüenza, ranking, retos, estadísticas, Wrapped, guardado sin red, tema claro/oscuro y TalkBack.
- **Postergado** (agrega riesgo sin ayudar al cierre): avatares privados (E4) y conflicto entre dos dispositivos (DEF-06).
- **Excluido** (fuera del objetivo): red social pública, streaming, compra de entradas, datos reales de terceros y Play Store.

## Arquitectura

App (Expo SDK 58, React Native 0.88) → Supabase (Auth, PostgreSQL con RLS, Storage) → Edge Function `tmdb-proxy` → TheMovieDB.

Código: `src/app` (pantallas), `src/modules` (lógica), `src/theme` (temas) y `supabase/` (esquema, proxy y pruebas). Decisión del proxy: [ADR-08](docs/adr/ADR-08-tmdb-proxy.md).

## Instalación y despliegue

Requisitos: Node 22, un proyecto de [Supabase](https://supabase.com/dashboard) y una clave de API de TheMovieDB.

1. `git checkout v3` y `npm ci`.
2. Copia `.env.example` a `.env` y completa `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_KEY` (la clave pública, nunca `service_role`).
3. En el SQL Editor de Supabase ejecuta `supabase/schema.sql` (se puede repetir). Datos de prueba opcionales: `supabase/seed.sql`, cambiando `seed_email` por una cuenta existente.
4. En **Authentication > URL Configuration** agrega `cineteca://reset-password` a las *Redirect URLs*.
5. Despliega el proxy:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase secrets set TMDB_KEY=<clave>
   npm run deploy:tmdb-proxy
   ```
6. Ejecuta con `npm run start` (Expo Go) o genera el APK.

**Comprobación:** crea una cuenta, busca «Amélie», márcala como «Ver más tarde» y gira la Ruleta.

## Generar el APK

**Local** (JDK 17 y SDK de Android en `ANDROID_HOME`; se firma con la clave de depuración):

```bash
npx expo prebuild --clean --platform android
cd android && ./gradlew assembleRelease
```

Queda en `android/app/build/outputs/apk/release/app-release.apk`. En Windows, además, activa las rutas largas, instala CMake 3.31.6 desde el SDK Manager e indícalo con `cmake.dir=<ruta>` en `android/local.properties`. Si falta memoria, agrega `-PreactNativeArchitectures=arm64-v8a`.

**EAS** (requiere acceso al proyecto de Expo del equipo): `npx eas-cli login`, crea una vez las dos variables con `npx eas-cli env:create --environment preview` (EAS no lee `.env`) y ejecuta `npm run build:apk`.

## Uso

- Crea una cuenta o inicia sesión; desde ahí también se recupera la contraseña.
- Busca un título y elige su estado: Ver más tarde, Viendo, Terminado, Pausado o Abandonado.
- En la ficha, califica en cuartos de estrella (con TalkBack, desliza arriba o abajo) y escribe tu nota.
- En **Perfil → Apariencia** elige el tema Oscuro o Claro.

## Operación y recuperación

Salud del proxy: esta llamada sin sesión debe responder `401`.

```bash
curl -i -X POST "<SUPABASE_URL>/functions/v1/tmdb-proxy" -H "apikey: <SUPABASE_KEY>"
```

| Falla | Señal | Qué hacer |
|---|---|---|
| Proxy o TMDB caído | «No pudimos conectar con TheMovieDB.» | Reintentar; revisar los logs en Supabase > Edge Functions y `TMDB_KEY`; redesplegar |
| Sesión vencida | Vuelve al inicio de sesión | Iniciar sesión otra vez |
| Demasiadas consultas | «…Intenta en un momento.» | Esperar un minuto |
| Sin red | «Pendiente de sincronizar» | Se sube solo al volver la red |
| Esquema desactualizado | Pantallas con error | Ejecutar `schema.sql` |
| Versión fallida | No pasa la comprobación | Instalar el APK anterior (`schema.sql` no revierte columnas) |

## Pruebas y CI

```bash
npx tsc --noEmit && npm run lint && npm test
```

Ejecución local del 13-12-2026: 36 suites y 274 pruebas en verde. La [CI](.github/workflows/ci.yml) repite estas comprobaciones y prueba la base de datos (esquema, RLS entre dos usuarios y seed). `main` está protegida: PR con revisión y CI en verde.

## Calidad y accesibilidad

| ID | Escenario y método | Umbral | Resultado |
|---|---|---|---|
| QA-01 | 20 búsquedas, 4G, Android de gama media | p95 < 2 s | 1,6 s |
| QA-02 | 20 aperturas de Inicio con 50 títulos | p95 < 1,5 s | 1,1 s |
| QA-03 | TalkBack y contraste en Inicio | 0 controles sin etiqueta; ≥ 4,5:1 | Cumple |
| QA-04 | Llamadas directas a TMDB en `src/` | 0 | 0 |

QA-01 a QA-03 se midieron en la semana 13 y no se han repetido con esta versión. En esta versión, TalkBack se probó en emulador en inicio de sesión, ficha y Perfil.

## Seguridad y privacidad

- La clave de TheMovieDB vive solo en los secretos de Supabase y `.env` no se sube.
- El proxy exige sesión, admite solo las consultas de la app y limita a 60 por minuto por usuario.
- RLS: cada usuario accede solo a sus estados, notas, listas y retos.
- Datos personales mínimos: correo, nombre y foto.

## Limitaciones conocidas

- Editar un título en dos dispositivos, uno sin red: queda solo el último cambio.
- Las fotos de perfil son públicas.
- El límite de 60 por minuto es por instancia, no global.
- `npm audit` (13-12-2026): 0 vulnerabilidades críticas y altas; quedan 27 moderadas, ninguna en el JavaScript de la app.
- Sin respaldo automático de los datos de usuario.
- Falta medir el contraste del tema claro y recorrer con TalkBack las demás pantallas.
