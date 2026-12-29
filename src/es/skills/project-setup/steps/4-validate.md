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
| `qa-explorer` tiene tools de lectura para el tracker y las fuentes activas (Claude Code) | Volver a 3b |
| `qa-documenter` tiene tools solo para destinos activos (Claude Code) | Volver a 3b |
| `qa-diagnostic` tiene tools de lectura del tracker solo si CONFIG → Tracker lo permite (Claude Code) | Volver a 3b |
| `.qa/.tmp/` está en `.gitignore` | Agregarlo |
| `.qa/SETUP-PROPOSAL.md` ya no está en la raíz de `.qa/` | Moverlo a `.qa/.tmp/setup/` |
| Si Tracker → Destino de trazabilidad no es `issue`, la fila de trazabilidad de "Tags Gherkin" usa ese destino | Alinearlas |
| `INDEX.md` ≤ 100 líneas, `CONFIG.md` ≤ 250 | Compactar |

## 4b — Resumen final

```
Setup completo.

Cómo arrancar:
  "Analiza <ID o texto> y sigue el flujo de testing agéntico."

Quedan en TODO (se van a preguntar cuando hagan falta):
  - …

Decisiones registradas: D-001 … D-0NN (responsable: <persona>)

Para cambiar una decisión más adelante:
  "Cambiemos la decisión de <tema>" → project-setup en modo cambio de decisión.
```
