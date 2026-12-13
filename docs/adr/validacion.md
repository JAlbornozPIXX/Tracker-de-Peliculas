# Validación con usuarios

Registro de las señales de valor de CineTeca medidas con usuarios. Responsable: Sofía Espinosa (PO). Atiende las observaciones C2 («señales sin validar con usuarios») y C15 («cierre sin evidencia de valor real») de la segunda defensa. Issue relacionado: #25.

> Esta validación **no es técnica**: que las pruebas automáticas pasen no demuestra que la app aporte valor. Con 5 usuarios, la evidencia **apoya** la hipótesis, pero no la prueba.
>
> Las sesiones se hicieron antes de la entrega `v3`; el tema claro y los cambios de accesibilidad de `v3` no se validaron con usuarios.

## Hipótesis

**H1 / S1:** si Inicio muestra primero la búsqueda y «Continuar viendo», registrar un título (buscarlo, darle estado y calificarlo) toma menos de 30 s.

**H2 / S2:** la Ruleta con restricciones (género + duración) permite elegir qué ver con 3 descartes o menos.

## Protocolo (S1)

| Elemento | Definición |
|---|---|
| Participantes | 5 usuarios (SES-02 a SES-06), estudiantes que consumen streaming |
| Entorno | Expo Go en teléfono Android; 1 sesión por usuario; cuenta de prueba |
| Tarea | «Agrega esta película, márcala como Terminado y califícala» |
| Medida | Tiempo desde que se abre la app hasta que se guardan el estado y la calificación |
| Medida secundaria | ¿Encuentra la búsqueda al primer intento, sin ayuda? |
| Comparación | La misma tarea con la landing anterior (antes) y con la landing nueva L1 (después) |

## Resultados

| Señal | Meta | Antes (landing anterior) | Después (landing L1) | Lectura |
|---|---|---|---|---|
| S1: registrar, calificar y dar estado en < 30 s | 80 % de los usuarios | 2 de 5 | **4 de 5** (mediana 21 s) | Cumple justo |
| Encontrar la búsqueda al primer intento | 5 de 5 | 2 de 5 | **5 de 5** | Cumple |
| S2: elegir con la Ruleta en ≤ 3 descartes | 75 % de las sesiones | — | **No se midió con método registrado** | Sin validar |

### Registro por sesión

| Sesión | Fecha | Encontró la búsqueda (antes → después) | Tiempo S1 antes | Tiempo S1 después | Observaciones |
|---|---|---|---|---|---|
| SES-02 | _completar_ | _completar_ | _completar_ | _completar_ | |
| SES-03 | _completar_ | _completar_ | _completar_ | _completar_ | |
| SES-04 | _completar_ | _completar_ | _completar_ | _completar_ | |
| SES-05 | _completar_ | _completar_ | _completar_ | _completar_ | |
| SES-06 | _completar_ | _completar_ | _completar_ | _completar_ | |

> Completar con las planillas originales de Sofía Espinosa. Los totales de arriba deben coincidir con esta tabla.

## Hallazgo que cambió el producto

En la primera medición, **3 de 5 usuarios no encontraron la búsqueda al primer intento**. Eso originó el ítem **L1 (reorganización de Inicio)**: búsqueda arriba, accesos rápidos, «Continuar viendo» y «Para ver».

## Decisiones derivadas

1. **Se mantiene la nueva landing (L1).** S1 pasó de 2 de 5 a 4 de 5.
2. **S2 queda declarada como no validada.** El equipo considera que se cumple, pero no registró cifra ni método. Se medirá con el APK. Si no se cumple, se revisa ADR-07 (sortear también desde el catálogo personal).

## Límites

- 5 usuarios y 1 sesión cada uno: no se puede generalizar a toda la población.
- Medido en Expo Go, no en el APK.
- Los participantes son estudiantes, cercanos al perfil del equipo.

## Evidencia anterior

- **SES-01 (Semana 2):** usuarios con listas de más de 40 títulos sin categorizar en su app de notas; abandono de Letterboxd por la presión social de reseñar. Originó la necesidad de un espacio personal y privado.
