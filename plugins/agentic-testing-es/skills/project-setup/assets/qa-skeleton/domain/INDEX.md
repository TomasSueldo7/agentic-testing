# Índice — <dominio>

> Índice del dominio para agentes. Presupuesto: 150 líneas. Celdas de una línea, fechas sin texto.
> Lo narrativo va en `CONTEXT.md`; el detalle de cada plan, en su archivo.

**Qué cubre:** <una línea>
**Épicas / padres:** <IDs>
**Contexto de negocio:** `CONTEXT.md` (cargar solo para analizar o planificar)

## Capacidades (planes)

| Tag de plan | Capacidad | Plan | Features | Código | Actualizado |
|---|---|---|---|---|---|
<!-- | checkout-pago | Pago con tarjeta | pago.md | features/checkout/pago.feature | tests/checkout/pago.spec.ts | 2026-12-01 | -->

## Identificadores de escenario

Regla de IDs: correlativos por historia. Un número de un escenario borrado que nunca se subió a un tracker o test manager se reutiliza. Un ID ya subido queda retirado: no se renumera ni se reutiliza.

| Prefijo | Historia | Plan | Próximo NN | Retirados |
|---|---|---|---|---|
<!-- | PG | Pago con tarjeta | pago.md | 07 | 03 | -->

## Documentación de referencia (por épica)

| Épica | Fuente | Título | ID o link |
|---|---|---|---|

## Otros archivos del dominio

| Archivo | Qué es |
|---|---|
| `CONTEXT.md` | Flujo de negocio, relaciones, issues analizados, fixtures, notas de cobertura |
| `HISTORY.md` | Lo que salió de CONTEXT al compactar (no se carga salvo que haga falta) |
| `<capacidad>-e2e.md` | E2E de dominio y su estado |
| `attack-plan.md` | Plan de ataque, solo si se pidió |
| `executions/` | Informes de ejecución manual, uno por corrida |
| `replays/` | Guiones que repiten un escenario sin el agente, uno por ID |
