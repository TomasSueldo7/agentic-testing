# Changelog

Las versiones siguen [semver](https://semver.org/lang/es/). La versión está en `package.json` y el build la pone en los plugins, las reglas y CONFIG.

## 3.0.0 — 2026-12-29

- **Plugin** para Claude Code y Cursor, en español y en inglés. El repo funciona como marketplace y también se generan zips.
- **Actualización sin empezar de cero:** `project-setup` tiene un modo para actualizar un repo que ya usa el flujo, o pasarlo de copia a plugin, y conserva lo propio del proyecto.
- **Ejecución manual:** agente `qa-tester`, skill `manual-execution` y fase EXECUTE con su punto de aprobación. Los escenarios que no se automatizan se ejecutan en la app real, con evidencia.
- **Guiones de repetición:** al aprobar una ejecución manual se puede guardar un guion que la repite con un comando, sin el agente. Solo se recorre a mano lo que dé rojo.
- **Vía por escenario** en el plan: automatizar, manual por el agente o manual por una persona.
- **Integraciones por capacidades** en `.qa/integrations/`: dispositivos, test manager y tracker, sin lógica atada a una marca.
- **Licencia propia:** uso gratis con el nombre del autor; modificar el paquete necesita su aprobación.
- Las reglas del repo van entre marcadores con la versión, para poder reemplazarlas sin tocar las del equipo.

## 2 — 2026-12-18

Paquete para copiar al repo (`agentic-testing-v2`): pipeline orquestado con setup, diagnóstico y documentación opcional.
