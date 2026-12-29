# Adapter — Maestro

El `.feature` es la especificación; el flow `.yaml` es la implementación.

## Dónde va cada cosa

- Flows: la carpeta que CONFIG o el repo ya usen (`.maestro/flows/`, `mobile/.maestro/`), con el mismo árbol de dominio que los `.feature`.
- Subflows reutilizables: por historia (`subflows/`), por dominio (`<dominio>/common/`) y globales (`common/`: login, arranque, reset).
- Locators: si el repo centraliza ids y textos en módulos (`elements/`), úsalos; no repitas ids en los flows.
- Datos: archivos de datos o `env`, nunca usuarios reales en el flow.

## Reglas aprendidas en proyectos reales

- **Flow vs subflow.** Un flow real tiene bloque `tags:`; un subflow **no** tiene `tags:` y solo se invoca con `runFlow`. Nunca le pongas `tags:` a un subflow.
- **Siempre filtrar por tag al correr una carpeta.** `maestro test <carpeta>` sin `--include-tags` ejecuta todos los `.yaml`, también los subflows, como si fueran tests. Los scripts del repo y cualquier corrida manual pasan `--include-tags`.
- **Un tag común a todo flow real** (ej. `flow`) permite armar la regresión con `--include-tags flow` sin depender de que cada flow tenga el tag de suite.
- **Tags de suite sincronizados con el `.feature`.** El `smoke` / `regression` del flow replica exactamente el `@smoke` / `@regression` de su escenario. Si tocas un flow por otro motivo y está desalineado, corrígelo.
- **Restaurar el dispositivo siempre.** Todo flow que cambia estado del dispositivo (modo avión, permisos, orientación) declara un `onFlowComplete` con un subflow de reset que fuerza el estado (`setAirplaneMode: disabled`, no un toggle). `onFlowComplete` corre aunque el flow falle; un reset al final del flow no.
- **Orientación fija.** Si la app o un webview de login se rompe en horizontal, fuerza la orientación al inicio (`onFlowStart` + `setOrientation: PORTRAIT`). Maestro no tiene hook global: va en cada flow.
- **Salida de debug dentro del repo.** Pasa `--test-output-dir` explícito por CLI; el `testOutputDir` del config no siempre se aplica.
- **Dispositivo desbloqueado.** Si casi todo falla en los primeros segundos con el mismo `assertVisible`, revisa que el dispositivo no esté bloqueado antes de diagnosticar: es `infra`.

## Patrones

- Un flow por Scenario. Un Outline = un flow parametrizado o pocos flows chicos, no un yaml de 400 líneas.
- Login y navegación en subflows.
- Selectores: `id` primero; texto visible solo cuando el elemento no tiene id (mensajes, toasts, títulos); `childOf` + índice solo para hijos sin id.
- `extendedWaitUntil` o `assertVisible` como espera; nunca `wait` fijo.
- Aserciones sobre el texto o el estado del elemento que corresponde al Then.
- Nombre del flow y tag con el ID del escenario.

## Comando típico

```
maestro test <ruta/al/flow.yaml> --include-tags <tag>
```
