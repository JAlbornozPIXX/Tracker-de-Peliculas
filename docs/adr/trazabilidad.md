# Matriz de trazabilidad

La cadena se puede recorrer en ambos sentidos: **necesidad → requisito → decisión → PBI → criterio de aceptación → prueba → versión**. Atiende la observación C13 de la segunda defensa (enlaces que no reflejaban el código). Versión: **v3 (tag `v3` sobre `0840e00`; `main @ 43a04f3`)**.

Todas las rutas de prueba apuntan a archivos que existen en el repositorio.

## 1. De la necesidad a la versión

| Necesidad / evidencia | Requisito / PBI | Decisión | Aceptación | Prueba | Estado |
|---|---|---|---|---|---|
| EV-01 / N-01: organizar y no perder registros | RF-01, RF-02 / PBI-01 | ADR-06 (cola local) | AC-01, AC-03 | `supabase/tests/rls.sql` (RN-01); `src/modules/sync/utils/__tests__/sync-queue.test.ts` | Verde |
| EV-02 / N-02: privacidad | RF-03, SEG-01 / PBI-02 | ADR-03 (RLS) | AC-04, AC-05, AC-SEG-01 | `supabase/tests/rls.sql` (T-12: 0 filas cruzadas entre 2 usuarios) | Verde |
| EV-03 / N-03: decidir rápido | RF-04, RF-05 / PBI-03 | ADR-07 (TMDB discover) | AC-06, AC-07, AC-09, AC-34 | `src/modules/random/utils/__tests__/roulette.test.ts` | Verde; S2 sin medir |
| EV-04 / N-04: depurar pendientes | RF-06 / PBI-04 (C3–C4) | — | AC-08 | `src/modules/watchlist/utils/__tests__/shame.test.ts`, `deck.test.ts` | Verde |
| SES-02…06: no encuentran la búsqueda / C2 | RF-09 / L1 (landing) | Sin ADR: se compone con la API existente | AC-30, AC-32, AC-33, AC-38 | `src/__tests__/home.test.tsx` | Verde; S1 4 de 5 |
| Retro C12 / riesgo R1: clave extraíble del APK | SEG-02 / L2 (proxy) | ADR-08 | AC-31, AC-35, AC-36, AC-39, AC-40, AC-41 | `supabase/functions/tmdb-proxy/__tests__/handler.test.ts`; `src/modules/movies/api/__tests__/tmdb.test.ts`; `grep` en la CI | Verde |
| Retro C2 · C10: validar valor con una sola fuente de resultados | V1 (spike) | — | S1, S2 | `docs/validacion.md`; ejecución de la CI | S1 cumple; S2 sin medir |
| QA-03 / RSG-04: accesibilidad | L3 (accesibilidad y tema, `28c2a54`) | — | QA-03 | `star-rating-input.test.tsx`; `theme-provider.test.tsx`; TalkBack manual en inicio de sesión, ficha y Perfil | Verde; tema claro sin medir contraste |
| Incrementos 1 y 2 | RF-01… / DEF | ADR-01 a ADR-06 | R-01 a R-07 | Ver sección 3 | 7 de 7 pasan |

## 2. Criterios de aceptación del Incremento 3

La columna **¿Nombra el AC?** indica si alguna prueba cita ese criterio en su título. Así se recorre la matriz desde la prueba hacia el AC. Donde dice **No**, la verificación fue manual en la demostración o la prueba cubre la regla sin nombrar el AC.

| AC | Tipo | Escenario | Resultado esperado | Verificación | ¿Nombra el AC? |
|---|---|---|---|---|---|
| AC-30 | Normal | Usuario con 2 en Viendo y 5 en Ver más tarde abre la app | Búsqueda arriba; «Continuar viendo» (2) y «Para ver» (5) | `src/__tests__/home.test.tsx` | Sí |
| AC-31 | Normal | Buscar «Amélie» con sesión iniciada | Resultados en es-MX vía `tmdb-proxy`; ninguna llamada directa a TMDB | `handler.test.ts`; `tmdb.test.ts`; `grep` en la CI | Sí |
| AC-32 | Normal | Agregar un resultado como «Ver más tarde» | Aparece en «Para ver» sin recargar; 1 fila en `user_movies` | Manual (demo); PK `(user_id, movie_id)` en `schema.sql` | No |
| AC-33 | Normal | Marcar como Terminado un título en Viendo | Sale de «Continuar viendo»; `status_changed_at` = hoy | Manual (demo); orden por `status_changed_at` en `home.test.tsx` | No |
| AC-34 | Normal | Ruleta desde Inicio con Comedia + 100 min | Sugerencia vía proxy, sin títulos terminados | `roulette.test.ts` (filtros y sorteo); acceso desde Inicio en `home.test.tsx` | No |
| AC-35 | Normal | Abrir la ficha de un título agregado | Detalle en es-MX pedido vía proxy | `handler.test.ts` (ruta `/movie/{id}`) | No |
| AC-36 | Error | TMDB caído (503) al buscar | «No pudimos conectar con TheMovieDB» + Reintentar, distinto de «Sin resultados» | `handler.test.ts`; `tmdb.test.ts`; `search.test.tsx` | Sí |
| AC-37 | Alternativo | Búsqueda sin coincidencias | «Sin resultados» y «Cambiar filtro»; nunca pantalla en blanco | Manual (demo) | No |
| AC-38 | Límite | Usuario nuevo sin títulos | Inicio con «Busca tu primera película» | `home.test.tsx` | Sí |
| AC-39 | Seguridad | Llamada al proxy sin JWT o con token vencido | 401; la app renueva la sesión una vez o vuelve al login | `handler.test.ts`; `tmdb.test.ts` | Sí |
| AC-40 | Entrada inválida | Búsqueda vacía o de más de 100 caracteres; página 0 | 400 controlado | `handler.test.ts` | Sí |
| AC-41 | Límite | Más de 60 llamadas por minuto | 429 y aviso «Intenta en un momento» | `handler.test.ts`; `tmdb.test.ts` | Sí |
| AC-42 | Repetición | Doble toque en «Agregar» | Un solo registro | PK `(user_id, movie_id)` en `schema.sql` | No |
| AC-43 | Alternativo | Modo avión en Inicio | Muestra lo cargado; los cambios quedan «Pendiente» | `sync-queue.test.ts`; `pending-writes.test.ts` (cola sin red) | No |

**Brecha:** 7 de los 14 criterios (AC-32 a AC-35, AC-37, AC-42 y AC-43) no tienen una prueba que los nombre. Para recorrer la matriz en ambos sentidos, conviene agregar el ID del AC al título de la prueba que lo cubre, o crear la prueba que falta.

## 3. Regresión de los Incrementos 1 y 2

| ID | Función protegida | Pruebas | Resultado |
|---|---|---|---|
| R-01 | Registro, inicio de sesión y recuperación | `src/modules/auth/utils/__tests__/validators.test.ts` | Pasa |
| R-02 | Buscar y agregar desde TMDB (ahora vía proxy) | `tmdb.test.ts`, `search.test.tsx` | Pasa |
| R-03 | 5 estados, cuartos de estrella y nota privada | `rls.sql`, `star-rating.test.ts`, `star-rating-input.test.tsx`, `review-draft.test.ts` | Pasa |
| R-04 | Listas por tipo, avance, ranking y retos | `list-order.test.ts`, `progress.test.ts`, `ranking.test.ts`, `challenges.test.ts` | Pasa |
| R-05 | Ruleta y pila de la vergüenza | `roulette.test.ts`, `random-pages.test.ts`, `shame.test.ts`, `deck.test.ts` | Pasa |
| R-06 | Cola sin red y conflictos por fecha | `sync-queue.test.ts`, `pending-writes.test.ts` | Pasa |
| R-07 | Métricas, Wrapped y póster dorado (accesos desde Inicio) | `metrics.test.ts`, `summary.test.ts`, `golden-rating.test.ts`, `home.test.tsx` | Pasa |

## 4. Defectos y su prueba

| Defecto | Severidad | Estado | Prueba que lo reproduce |
|---|---|---|---|
| DEF-01: error de TMDB mostrado como «sin resultados» | Alta | Cerrado | `search.test.tsx` (AC-36) |
| DEF-02: el proxy rompió la paginación de la búsqueda | Alta | Cerrado | Parcial: `handler.test.ts` valida el rango de páginas y `tmdb.test.ts` envía la página. No hay una prueba que pida la página 2 de una búsqueda |
| DEF-03: Inicio ocultó los accesos a Wrapped y Vergüenza | Media | Cerrado | `home.test.tsx` (nombra DEF-03) |
| DEF-04: Inicio en blanco para un usuario nuevo | Media | Cerrado | `home.test.tsx` (AC-38) |
| DEF-05: secciones nuevas sin etiqueta TalkBack | Baja | Cerrado | Recorrido manual QA-03 (`docs/calidad.md`); en v3, `star-rating-input.test.tsx` cubre la calificación con TalkBack |
| DEF-06: conflicto con 2 dispositivos pierde un cambio | Media | Abierto, mitigado (gana el más reciente) | `sync-queue.test.ts` cubre la regla; falta probar con 2 teléfonos (RSG-01) |

## 5. Decisiones de arquitectura

| ADR | Decisión | Documento |
|---|---|---|
| ADR-01 a ADR-06 | Expo, Supabase sin servidor propio, RLS por usuario, TMDB con copia perezosa, módulos por dominio, cola local | Informe de Semana 6 (no publicados en `docs/adr/`) |
| ADR-07 | La Ruleta sortea desde TMDB discover y excluye terminadas y abandonadas | [`adr/ADR-07-ruleta-tmdb-discover.md`](adr/ADR-07-ruleta-tmdb-discover.md) |
| ADR-08 | Todas las llamadas a TMDB pasan por la Edge Function `tmdb-proxy` | [`adr/ADR-08-tmdb-proxy.md`](adr/ADR-08-tmdb-proxy.md) |

Flujo de proceso: [`bpmn-v3.md`](bpmn-v3.md). Pruebas: 36 suites y 274 pruebas Jest en verde sobre `43a04f3` (13-12-2026).

## 6. Diferencias con la presentación de la 3.ª defensa

Al regenerar la matriz contra el repositorio, algunos nombres citados en la presentación no coinciden con los archivos reales:

| Citado | Archivo real |
|---|---|
| `tmdb-proxy.test.ts` | `supabase/functions/tmdb-proxy/__tests__/handler.test.ts` |
| `rls.test.sql` | `supabase/tests/rls.sql` |
| `e2e/incremento3.yaml` | No está en el repositorio |
| AC-32 a AC-35, AC-37, AC-42, AC-43 en `home.test.tsx` y otras | Ninguna prueba los nombra (ver sección 2) |
| Tag `v3.0` | Se publicó como `v3` (sin `.0`), sobre `0840e00` (PR #36). El README de v3 (PR #37) quedó después del tag |
