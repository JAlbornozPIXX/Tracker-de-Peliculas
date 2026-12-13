# Atributos de calidad medibles

Escenarios QA-01 a QA-04 de CineTeca: condición, umbral, método y resultado. Responsable de las mediciones: Gustavo Espinoza.

> **Versión:** v3 (tag `v3` sobre `0840e00`; `main @ 43a04f3`).
>
> **Entorno de medición:** las mediciones se hicieron en la Semana 13, sobre la candidata del Incremento 3, ejecutada en **Expo Go** en un teléfono Android de gama media. **No se repitieron con el APK** (riesgo residual RSG-06). Los resultados valen para ese entorno, no para producción.

## Resumen

| ID | Atributo | Condición | Umbral | Método | Resultado | Estado |
|---|---|---|---|---|---|---|
| QA-01 | Rendimiento: búsqueda | Búsqueda vía `tmdb-proxy`, red 4G, Android gama media | p95 < 2 s | 20 búsquedas cronometradas | **p95 1,6 s** | Cumple |
| QA-02 | Rendimiento: Inicio | Abrir Inicio con 50 títulos del seed | p95 < 1,5 s | 20 aperturas cronometradas | **p95 1,1 s** | Cumple |
| QA-03 | Accesibilidad | Solo la landing nueva (Inicio) | 0 controles sin etiqueta; contraste ≥ 4,5:1 | Recorrido con TalkBack + verificador de contraste | S13: sin controles sin etiqueta y contraste dentro del umbral en Inicio. v3: TalkBack probado en emulador en inicio de sesión, ficha y Perfil | Cumple (parcial; tema claro sin medir) |
| QA-04 | Mantenibilidad | Cambiar el proveedor de películas | 0 llamadas directas a TMDB en `src/` | `grep` en la CI en cada PR | 0 hallazgos; un solo módulo de acceso (`src/modules/movies/api/tmdb.ts`) | Cumple |

## Detalle

### QA-01: rendimiento de la búsqueda

- **Riesgo que atiende:** el proxy (ADR-08) agrega un salto más (cliente → Supabase → TheMovieDB).
- **Procedimiento:** con la sesión iniciada, escribir un título en Descubre y cronometrar desde que se termina de escribir hasta que aparecen los resultados. 20 repeticiones con títulos distintos.
- **Resultado:** p95 1,6 s. El proxy suma unos 120 ms (spike S-01). Se acepta sin caché.
- **Decisión si falla:** agregar una caché local de resultados (revisión anotada por Gustavo Espinoza).

### QA-02: rendimiento de Inicio

- **Preparación:** cuenta con `supabase/seed.sql` (50 títulos sintéticos).
- **Procedimiento:** cerrar la app por completo, abrirla y cronometrar hasta que se ven «Continuar viendo» y «Para ver». 20 repeticiones.
- **Resultado:** p95 1,1 s. El catálogo usa `FlatList` horizontal, que solo dibuja lo visible.

### QA-03: accesibilidad de Inicio

- **Procedimiento:** con TalkBack activado, recorrer todos los controles de Inicio y revisar que cada uno se anuncie con un nombre. Medir el contraste de textos y fondos con un verificador.
- **Resultado:** cumple en Inicio. DEF-05 (secciones nuevas sin etiqueta TalkBack) se corrigió antes de medir.
- **Ampliación en v3** (`28c2a54`):
  - La calificación es un control ajustable: con TalkBack se desliza arriba o abajo para cambiarla de a un cuarto, y el menú de acciones pone estrellas enteras o la quita. Prueba: `src/modules/movies/components/__tests__/star-rating-input.test.tsx`.
  - Los campos de texto se nombran sin tapar lo escrito, y los avisos que aparecen solos (deshacer en Vergüenza, carga de Wrapped) se anuncian con `src/utils/accessibility.ts`.
  - Tema claro además del oscuro (Perfil → Apariencia), con los colores en `src/theme/colors.ts`. Prueba: `src/theme/__tests__/theme-provider.test.tsx`.
  - TalkBack se probó en emulador en inicio de sesión, ficha y Perfil. Fuente: `README.md` de v3.
- **Límite:** el contraste del tema claro no se midió y las demás pantallas no se recorrieron con TalkBack (RSG-04).

### QA-04: mantenibilidad del acceso a TMDB

- **Verificación automática:** paso «Sin llamadas directas a TheMovieDB» de `.github/workflows/ci.yml`. Falla si `src/` contiene `api.themoviedb.org` o `TMDB_API_KEY`.
- **Resultado:** 0 hallazgos en cada PR desde que se integró L2.

## Lo que no se midió

| Pendiente | Motivo | Tratamiento |
|---|---|---|
| QA-01 y QA-02 con el APK | Fuera del alcance del cierre | Declarado como límite del entorno académico (RSG-06) |
| TalkBack fuera de Inicio, inicio de sesión, ficha y Perfil | Capacidad del equipo | Riesgo RSG-04, trabajo futuro |
| Contraste del tema claro | Se agregó en v3, después de la medición | Medir con el verificador antes de declararlo accesible |
| Límite global del proxy | El contador de 60/min vive en cada instancia | Riesgo RSG-03 |

## Calidad del código (CI)

Cada PR a `main` ejecuta `tsc`, lint, el control de llamadas a TMDB, Jest y la prueba de la base (`supabase/tests/run.sh`). Último recuento local: **36 suites y 274 pruebas Jest en verde** sobre `43a04f3` (13-12-2026), con `tsc` y lint sin errores y 0 llamadas directas a TMDB.

`npm audit` (13-12-2026): 0 vulnerabilidades críticas y altas; 27 moderadas, cuyo código afectado no va en la app.
