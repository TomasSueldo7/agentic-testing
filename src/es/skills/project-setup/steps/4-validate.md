# Paso 4 — Validar

## 4a — Chequeos de consistencia

| Chequeo | Si falla |
|---|---|
| Cada fila de "Layout de tests" tiene un adapter en `test-codegen` (o `gherkin-only`) | Avisar: codegen va a usar el adapter genérico |
| Las rutas de "Raíces del repo" en `INDEX.md` existen (o están en `TODO` a propósito) | Corregir o marcar `TODO` |
| La tabla de ruteo de `.feature` cubre todas las combinaciones de automatización × scope en uso | Preguntar la que falta |
| Las convenciones marcadas mandatorias no están en `TODO` | Desmarcar o completar |
| Toda fila de CONFIG con valor decidido cita un `D-NNN` que existe en DECISIONS.md | Agregar la entrada faltante |
| Toda entrada de DECISIONS.md tiene "Decidió" con una persona | Pedir el nombre |
| Con plugin: el repo no tiene copias de skills del paquete, y los agentes de `.claude/agents/` conservan el prefijo del plugin en `skills:` | Volver a 3b |
| Con plugin: `.claude/settings.json` lo declara con un origen al que llega todo el equipo, no una carpeta local | Avisar: a los demás no les va a funcionar |
| Las reglas están en el repo entre marcadores y CONFIG tiene "Versión del paquete" | Volver a 3c |
| `qa-explorer` tiene tools de lectura para el tracker y las fuentes activas (Claude Code) | Volver a 3b |
| `qa-documenter` tiene tools solo para destinos activos (Claude Code) | Volver a 3b |
| `qa-diagnostic` tiene tools de lectura del tracker solo si CONFIG → Tracker lo permite (Claude Code) | Volver a 3b |
| Cada superficie de `device.md` con driver está `verificado`: se abrió la app, se leyó un texto y la captura quedó en un archivo no vacío | Volver a `connect-tools.md`. Si no se puede ahora, `sin conectar` y avisar que esos escenarios serán para una persona |
| `device.md` tiene ambientes permitidos y cuentas por referencia, sin valores secretos | Completar o preguntar |
| `qa-tester` y los agentes que miran la app tienen los servers de `device.md` en `tools:` (Claude Code) | Volver a 3b |
| `test-manager.md`, si existe: nivel definido, estados mapeados y una lectura de prueba hecha (o, con nivel `importación`, columnas tomadas de un archivo real) | Volver a `connect-tools.md` o dejarlo `sin conectar` |
| `.qa/.tmp/` está en `.gitignore` | Agregarlo |
| `.qa/SETUP-PROPOSAL.md` ya no está en la raíz de `.qa/` | Moverlo a `.qa/.tmp/setup/` |
| Si Tracker → Destino de trazabilidad no es `issue`, la fila de trazabilidad de "Tags Gherkin" usa ese destino | Alinearlas |
| `INDEX.md` ≤ 100 líneas, `CONFIG.md` ≤ 250 | Compactar |

## 4b — Resumen final

```
Setup completo.

Cómo arrancar:
  "Analiza <ID o texto> y sigue el flujo de testing agéntico."

Ejecución manual: <superficie → driver> | sin conectar
  "Ejecuta <ID> a mano." · "Corre la regresión manual de <plan>."
Test manager: <herramienta, nivel> | sin conectar ("Conecta el test manager.")

Quedan en TODO (se van a preguntar cuando hagan falta):
  - …

Decisiones registradas: D-001 … D-0NN (responsable: <persona>)

Para cambiar una decisión más adelante:
  "Cambiemos la decisión de <tema>" → project-setup en modo cambio de decisión.
```
