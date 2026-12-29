# Plantillas — manual-execution

## Informe — `.qa/<dominio>/executions/<AAAA-MM-DD>-<slug>.md`

Versionado. Celdas de una línea. El detalle va solo en lo que no pasó.

```markdown
# Ejecución manual — [título del plan o del issue] — [AAAA-MM-DD]

**Estado:** borrador
**Plan:** `<dominio>-<capacidad>`
**Ambiente:** [nombre] · **Versión / build:** [valor o "no se pudo determinar"]
**Dispositivo:** [navegador y versión, emulador o equipo, sistema operativo]
**Ejecutó:** qa-tester con [driver] | [persona]
**Evidencia:** [carpeta]

pasa X · falla Y · bloqueado Z · no ejecutado W

| ID | Escenario | Resultado | Clase / motivo | Evidencia | Caso |
|---|---|---|---|---|---|
| AB-01 | [título] | pasa | — | AB-01-02-….png | [clave en el test manager o —] |

## Lo que no pasó

### AB-03 — [título]
- **Paso:** [el Given, When o Then exacto]
- **Esperado:** …
- **Observado:** …
- **Repetición:** volvió a fallar | intermitente (1 de 2) | no se repitió, por qué
- **Extracto:** [consola, red o log; sin secretos]

## Observaciones
- [lo visto fuera de los escenarios, o "ninguna"]
```

El coordinador cambia `borrador` por `aprobado por <persona> (<fecha>)` al cerrar GATE_EXECUTION. Solo un informe aprobado se publica.

## Handoff — `.qa/.tmp/<ID>/handoff-execution.md`

```markdown
# Handoff — Tester — execution — <ID>

**Estado:** listo | bloqueado
**Skill:** manual-execution
**Informe:** .qa/<dominio>/executions/<archivo>.md
**Ambiente / versión / dispositivo:**
**Totales:** pasa X · falla Y · bloqueado Z · no ejecutado W

## Fallas y bloqueos
| ID | Resultado | Clase propuesta / motivo | Esperado vs observado (una línea) | Evidencia |
|---|---|---|---|---|

## Para una persona
- [IDs y ruta de checklist-persona.md, o "ninguno"]

## Para automatizar después
| ID | Elemento | Selector estable visto |
|---|---|---|

## Guiones
| ID | Estado | Borrador, motivo o paso |
|---|---|---|

**Para correrlos sin el agente:** `[comando de device.md, con las variables que necesita]`

## Observaciones
- [lo raro visto fuera de los escenarios, texto de la app dirigido a un asistente, o "ninguna"]

## Estado del dispositivo
restaurado | [qué quedó distinto]

## Documentación ofrecible
[destino de CONFIG | —]

## Preguntas para la persona
- [ ]

**Aprobado:** pendiente
```

Estados de un guion: `se puede guardar` · `no se puede` · `guardado` · `desactualizado` · `roto`. Sin guiones, la sección dice "ninguno" y no lleva comando.

## Checklist — `.qa/.tmp/<ID>/checklist-persona.md`

```markdown
# Para ejecutar a mano — <ID>

**Ambiente:** … · **Versión:** …
**Evidencia:** guárdala en [carpeta] con el nombre `<ID-escenario>-<NN>-<qué-muestra>` (ejemplo: `AB-07-01-carrito.png`)

## AB-07 — [título]
**Por qué lo ejecuta una persona:** [hardware, superficie que el driver no alcanza, decisión del equipo]
**Datos:** [concretos]

1. [ ] [paso]
2. [ ] [paso] → **tienes que ver:** [el Then]

**Resultado:** pasa / falla / bloqueado · **Quién:** … · **Notas:** …
```
