# CineTeca: prueba de vulnerabilidades (`npm audit`)

- **Fecha:** 13-12-2026
- **Versión:** rama `feat/landing-v2`, commit `1c8c0bb` más los cambios sin commit
- **Entorno:** Windows, Node 24.14.0, npm 11.9.0
- **Estado:** corrección aplicada

## Resultado

| Revisión | Crítica | Alta | Moderada | Total |
|---|---|---|---|---|
| Antes, `npm audit` | 1 | 4 | 33 | 38 |
| **Ahora, `npm audit`** | **0** | **0** | **27** | **27** |
| Antes, `npm audit --omit=dev` | 1 | 4 | 10 | 15 |
| **Ahora, `npm audit --omit=dev`** | **0** | **0** | **9** | **9** |

## Qué se hizo

```bash
npm update cross-spawn node-forge ws @expo/cli terser glob @typescript-eslint/eslint-plugin @typescript-eslint/parser
```

- Solo cambió `package-lock.json`. Expo (58.0.19), React Native (0.88.0) y el núcleo nativo de Expo se mantienen.
- En la app solo suben versiones de parche: `expo-constants`, `expo-font`, `@expo/metro-runtime` y el cargador de `@expo/cli`.
- No se usó `npm audit fix`, porque además subía `expo-modules-core` de 58.0.26 a 58.2.2.

## Corregidas

| Paquete | Gravedad | Versión | Problema |
|---|---|---|---|
| `cross-spawn` | Crítica | 7.0.6 → 7.1.2 | [Inyección de comandos en Windows](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) |
| `node-forge` | Alta | 1.4.0 → 1.4.4 | [Falsificación de firmas](https://github.com/advisories/GHSA-2g46-22mc-6gwp) y denegación de servicio |
| `ws` | Alta | 8.22.0 → 8.23.2 y 7.5.13 → 7.5.15 | [Agotamiento de memoria](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) |
| `zod` | Alta | 3.25.76, eliminada | [Agotamiento de memoria](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| `@expo/cli` | Alta | 58.1.15 → 58.1.25 | Heredada de `zod` |

## Moderadas que quedan (27)

| Grupo | Cantidad | Por qué quedan |
|---|---|---|
| Jest y sus paquetes (solo pruebas) | 18 | Exige bajar la versión de Jest |
| `react-native-svg`, `css-select`, `css-what` | 3 | Exige volver a `react-native-svg` 10 |
| `expo`, `@expo/fingerprint` | 2 | Exige volver a Expo 52 |
| `glob`, `minimatch` (compilación) | 2 | Las usan las herramientas anteriores |
| `@expo/ngrok`, `uuid` | 2 | No hay versión compatible corregida |

Ninguno de los paquetes con falla propia (`css-what`, `glob`, `minimatch`, `uuid`) está dentro del JavaScript del APK.

**No usar `npm audit fix --force`:** instalaría esas versiones antiguas y la app dejaría de funcionar.

## Comprobaciones después de la corrección

- Tipos y lint sin errores; 36 suites y 274 pruebas en verde.
- Instalación desde cero correcta; `package-lock.json` también pasa la validación de npm 10, el de la CI.
- `expo prebuild` sobre esa instalación genera el mismo proyecto Android.
- APK nuevo compilado, con los mismos permisos; abre sin errores en el emulador.

## Qué no cubre esta prueba

`npm audit` solo compara las versiones de los paquetes con una base pública de fallas conocidas. No revisa el código de la app, la seguridad de Supabase (RLS y proxy) ni las bibliotecas nativas del APK.
