---
name: test-diagnose
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Clasifica una falla de test en defecto del sistema, error del escenario, error del test o infra, con evidencia. También agrupa por causa las fallas de una corrida completa (regresión). Activar ante un test rojo, un flake, un selector roto, "diagnostica la regresión", "agrupa las fallas" o un pedido de mantenimiento. No edita. No hace heal. No es parte del pipeline de una historia nueva.
---

# test-diagnose

Mantenimiento. Lee `.qa/CONFIG.md` y las `.qa/conventions/` que apliquen. No edites nada.

Dos modos, según el despacho:

- `diagnose` — una falla (o pocas, del mismo test). Pasos 1 a 5.
- `diagnose-batch` — una corrida con varias fallas. `references/batch.md`, que reutiliza los Pasos 2 a 4 por grupo.

## Paso 1 — Acotar

Identifica el recorte mínimo: ID del escenario, ruta del spec o flow, comando que falló, log si vino adjunto.

Encuentra lo que hace falta por grep (no recorras `.qa/`):

- `grep -rn "<ID>" <raíces de features>` → el `.feature`
- `grep -rn "<ID>" <raíces de código>` → el test
- El prefijo del ID → `.qa/INDEX.md` → `.qa/<dominio>/INDEX.md` → el plan, si hace falta

Lee en este orden: `.feature` del ID → test → page objects, helpers y fixtures que toca → análisis o plan si existen → convenciones.

Si no hay `.feature` (test viejo sin Gherkin), diagnostica contra lo que el test afirma en su título y su aserción. Anótalo.

## Paso 2 — Reproducir

Corre el recorte más chico. No la suite entera.

- Pasa ahora → resultado `no-reproducido`, **sin clase**. Se informa (flake sospechado si el log original dice otra cosa) y se cierra, salvo que la persona pida repetir. No se hace heal de un flake no observado.
- No se puede correr → `infra` (entorno, dispositivo, credenciales, app caída).
- Falla → Paso 3.

## Paso 3 — Tres preguntas, en orden

1. **¿El Then / la aserción describe lo que pide el AC o el escenario aprobado?**
   No → `defecto-escenario`. Fin.
2. **¿El test ejercita de verdad ese Then** (locator correcto, dato correcto, sin proxy)?
   No → `defecto-test`. Fin.
3. **¿El producto, en este entorno, hace lo que el Then pide?**
   No → `defecto-sistema`. Fin.
   Sí, y aun así falla → `defecto-test` (espera, timing, iframe, estado sucio).

**Para responder la 3, mira la app.** Si `.qa/integrations/device.md` tiene un driver verificado para esa superficie, recorre el escenario a mano hasta el `Then` y guarda una captura en la carpeta de evidencia de CONFIG. A mano funciona y el test falla → `defecto-test`. A mano también falla → `defecto-sistema`. Es la evidencia que más separa una clase de la otra: úsala antes de dejar un `indefinido`. Respeta las reglas de uso del perfil; no hace falta para una falla de API que ya reproduce un request.

Nunca respondas la 3 reescribiendo la 1.

Duda entre sistema y test → no elijas heal: clase `indefinido`, acción `decidir-persona`.

Si la falla podría ser un dato que falta en el ambiente, verifícalo (consulta, request, pantalla) antes de clasificar como `defecto-sistema`. La política de datos del equipo (`conventions/data.md`) dice si un dato faltante deja el test rojo con nota.

## Paso 4 — Acción sugerida

| Clase | Acción | Quién sigue |
|---|---|---|
| `defecto-sistema` | `abrir-bug` | La persona decide (y opcionalmente se documenta). El test queda rojo |
| `defecto-escenario` | `corregir-escenario` | Explorer (`test-planning`) |
| `defecto-test` | `heal-test` | Implementor en modo heal, *después* del OK |
| `infra` | `no-hacer-nada` | La persona arregla el entorno |
| `indefinido` | `decidir-persona` | Nadie toca código |

El parche propuesto para un `defecto-test` es mínimo y reversible. "Reescribir el flujo" no es heal: es codegen nuevo.

## Paso 5 — Handoff

Formato del agente `qa-diagnostic`. Incluye el comando y un extracto real de la salida, no un resumen vago ("falló el login").
