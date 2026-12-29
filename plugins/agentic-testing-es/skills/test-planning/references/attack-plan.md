# Plan de ataque de una épica (solo a pedido)

Un plan de ataque se arma **solo cuando la persona lo pide explícitamente** ("arma un plan de ataque de la épica X", "organicemos las 20 historias de cuenta corriente"). No es parte del pipeline normal, que trabaja issue por issue. No lo propongas por iniciativa propia.

Sirve cuando hay que encarar muchas historias juntas: agruparlas en **lotes** que comparten pantalla, datos y recorrido, para que un mismo flujo de prueba cubra varias historias sin repetir preparación, y decidir un orden.

## Qué no es

- No contiene escenarios ni Gherkin.
- No reemplaza el análisis de cada historia: cada lote, al ejecutarse, pasa por `navigate-reqs` y el pipeline normal.
- No es un plan de pruebas (`<capacidad>.md`): es un documento de organización.

## Entradas

- Lista de historias de la épica (del tracker o pegada).
- `.qa/<dominio>/INDEX.md` y `CONTEXT.md` (capacidades existentes, relaciones).
- Diseño o wiki de la épica si CONFIG los declara.

## Archivo — `.qa/<dominio>/attack-plan.md`

Si CONFIG → "Layout de artefactos QA" le da otro nombre, usa ese en todo lo que esta y las demás skills digan de `attack-plan.md`.

```markdown
# Plan de ataque — [épica / dominio]

**Épica:** [ID] · **Historias:** [N] · **Creado:** [fecha] · **Pedido por:** [persona]

> No contiene escenarios. Define lotes, orden, dependencias y dudas.
> Cada lote = una capacidad (un plan en `.qa/<dominio>/<capacidad>.md`).

## Mapa de historias

| Historia | Qué cubre (una línea) | Pantalla / paso |
|---|---|---|

## Lotes

| Lote | Capacidad | Historias | Por qué van juntas | Depende de |
|---|---|---|---|---|
| L1 | [capacidad] | [IDs] | [misma pantalla y datos] | — |

## Orden propuesto

1. L1 — [por qué primero: habilita datos o navegación para el resto]
2. …

## Dudas conocidas

| Lote | Duda | Bloquea |
|---|---|---|

## Seguimiento

| Lote | Análisis | Plan | Código | Review | Notas |
|---|---|---|---|---|---|
| L1 | pendiente | pendiente | pendiente | pendiente | |
```

## Reglas

- Un lote = una capacidad. Si un lote no comparte pantalla ni datos, son dos lotes.
- El orden lo aprueba la persona (GATE_ATTACK). Se registra en DECISIONS.md solo si afecta a otros dominios o cambia una convención.
- La tabla de Seguimiento la actualiza el coordinador al cerrar cada gate de cada lote (es registro, como DECISIONS.md). Nada más en el archivo cambia sin pedido.
- Agrega una línea en `.qa/<dominio>/INDEX.md` → "Otros archivos del dominio" si no está.
