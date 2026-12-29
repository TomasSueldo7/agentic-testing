# Estrategias de datos de prueba — por tipo de escenario

Referencia de `test-planning`, Paso 5. El orden de preferencia de la skill
sigue valiendo (prompt del usuario → datos existentes en el repo → sintéticos).
Este archivo baja un nivel: qué estrategia conviene según el *tipo* de
escenario, para que el plan documente decisiones de datos que después se
puedan implementar tal cual.

La política de datos del equipo (`.qa/conventions/data.md` y "Patrón de
datos" en `.qa/CONFIG.md`) gana sobre este archivo.

---

## Resumen rápido

| Tipo de escenario | Estrategia preferida |
|---|---|
| Auth / sesión | Usuario de test por rol, nunca de producción. |
| Alta de entidad | Factory o dato con sufijo único (timestamp o uuid corto). |
| Listados / filtros | N registros conocidos, no "que haya datos". |
| Permisos | Mismo recurso, distintos roles. No reusar el admin para todo. |
| Contrato de API | Payload mínimo válido + un inválido por regla de negocio, no uno por campo. |
| Estado intermedio | Partir del estado ya preparado. No encadenar 8 escenarios para llegar. |
| `@possible-auto` | Documentar qué seed/mock lo volvería `@auto-candidate`. |

---

## Las tres fuentes y cuándo aplica cada una

| Fuente | Usar cuando | Evitar cuando |
|---|---|---|
| **Indicada por el usuario** | El prompt nombra una cuenta, dataset o hecho del ambiente | Nunca: si está, gana |
| **Existente en el repo** | Un fixture/factory/seed ya modela exactamente la entidad | El dato existente *casi* encaja (ver abajo) |
| **Sintética** | Nada modela la entidad, o el escenario necesita unicidad (un email que no puede colisionar) | La entidad es un concepto fijo del dominio ("el rol admin") |

Un plan que marca "sintético" algo que ya tiene fixture en el proyecto es
señal de que el Paso 5 no se hizo: busca fixtures antes de inventar datos.

---

## Por tipo de escenario

### Happy path

Preferir fixtures existentes cuando representan una entidad estable y
reutilizable (el usuario estándar, el producto estándar). Si este es el
*primer* escenario que la necesita, se puede definir acá, y anotar en "Notas
para el implementador" que puede volverse fixture compartido.

### Unhappy path

El dato tiene que ser **inválido en exactamente una dimensión**. Si es
inválido en dos cosas a la vez, no se sabe qué falla se está probando.

Si el escenario necesita que algo **no exista** ("el email
`no-registrado@test.com` no existe"), documentar en Datos de Prueba que debe
estar garantizado ausente y de qué depende (seed que se resetea, ambiente
compartido).

### Scenario Outline

El `Examples` *es* el dato:

- Cada fila cambia lo mínimo para aislar su caso.
- No rellenar con filas que no mapean a una condición distinta del análisis.
- Un valor que debe ser único en cada corrida no va fijo en `Examples`: anotar
  en "Notas para el implementador" que se genera en runtime.

### E2E / cross-issue

Encadenan estado de varios issues: la estrategia tiene que cubrir el **orden
de preparación** y la **relación** entre entidades, no solo qué existe. Si
hace falta un helper que todavía no existe (ej. resetear un contador),
regístralo como candidato a fixture compartido en "Fixtures y helpers
compartidos" de `CONTEXT.md` del dominio, en vez de que cada plan invente el suyo.

### Regresión

Reusar la estrategia del escenario original. Si era sintético, sigue siendo
sintético: no lo "mejores" a fixture dentro de un cambio no relacionado.

---

## Datos que dependen de otro dominio

Revisa primero la tabla "Relaciones" del dominio involucrado: puede que ya
documente cómo se satisface esa dependencia. Si es nueva, documéntala en los
dos archivos de dominio, no solo en el plan.

---

## Cuando el dato existente casi encaja

Tentación típica: "igual que `standardUser` pero con otro rol". No lo asumas
salvo que el fixture del repo soporte esa parametrización (revísalo). Si no
está claro, déjalo como pregunta en "Notas para el implementador": un plan
que no se puede implementar tal como está escrito es peor que una pregunta.

---

## "Cómo crearlo" tiene que ser accionable

| Dato | ... | Cómo crearlo |
|---|---|---|
| un usuario con borradores | ... | tener un usuario con borradores ❌ |
| un usuario con borradores | ... | reusar el fixture `userWithDrafts`, o crear vía `POST /users` + 2× `POST /documents {status:'draft'}` ✅ |

Quien implemente (agente o persona) no tiene que volver a derivar el setup.
