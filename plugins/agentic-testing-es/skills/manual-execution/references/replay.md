# Guiones de repetición

Un guion repite un recorrido que el agente ya hizo, con un comando y sin gastar otra ejecución del agente. Vive en `.qa/<dominio>/replays/<ID-escenario>.<ext>` y se versiona.

**No es un test automatizado:** no pasa por review, no entra a la suite ni a CI, y no cambia la vía ni el tag del escenario. Si el equipo quiere eso, el camino es la vía `automatizar`, y el guion sirve de punto de partida.

El formato y el comando salen de `.qa/integrations/device.md` → "Repetir un recorrido sin el agente". Sin esa fila completa, no hay guiones para esa superficie.

## Qué se puede guardar

Tiene que cumplir todo:

- Pasó en esta corrida, recorrido a mano y con evidencia.
- Cada `Then` se comprueba con un texto, un estado o un valor. "Se ve alineado" no se puede comprobar.
- Cada elemento tiene un selector estable: rol y nombre, test id o id nativo. Coordenadas, no.
- El `Given` se puede volver a preparar sin gastar un dato de un solo uso.
- No hace ninguna acción de "piden OK previo": el guion la repetiría sin preguntar.

Lo que no cumple se informa con su motivo en una línea.

## Borrador — durante `execute`

Si CONFIG → "Guiones de repetición" no es `no`, guarda el borrador de cada escenario que cumple en `.qa/.tmp/<ID>/replays/<ID-escenario>.<ext>`. Es lo que ya hiciste, pasado al formato: no vuelvas a explorar la app para escribirlo.

- Encabezado, como comentario: ID y título del escenario, ruta del `.feature`, fecha, versión y dispositivo con que se comprobó.
- Antes de cada bloque, la línea literal del `.feature` como comentario. Así se detecta después si el escenario cambió.
- Cada `Then`: una comprobación explícita que corta el guion si no se cumple, y una captura con el nombre de evidencia de siempre.
- Espera condiciones, no tiempos fijos.
- La URL o el build y las credenciales salen de variables de entorno. Si falta una, el guion corta: nunca un valor por defecto que apunte a un ambiente.

## Guardar — `TAREA: save-replay`

El despacho trae los IDs que aprobó la persona. Por cada uno:

1. Corre el borrador desde un estado limpio, con el comando de `device.md`.
2. Rojo → corrige el guion, hasta dos intentos. Si sigue rojo, o el producto se comporta distinto que en la ejecución, no lo guardes: informa qué viste.
3. Mira sus capturas: tienen que mostrar lo mismo que las de la ejecución a mano.
4. **Comprueba que sabe fallar:** en una copia temporal, cambia el valor esperado de cada `Then` y córrela una vez por cada cambio. Tiene que dar rojo en ese `Then`. Si da verde, esa comprobación no prueba nada: corrígela.
5. Muévelo a `.qa/<dominio>/replays/`. Si ya había uno, reemplázalo.

Handoff: otro `handoff-execution.md`, con el sufijo que toque. Completa la sección "Guiones" y el comando; el informe no cambia.

## Guion que no resolvió — `execute`

Los guiones los corre el coordinador antes de despachar. A ti te llegan solo los IDs que el guion no resolvió, con el motivo: `rojo` y el paso, o `desactualizado`. **Un guion rojo no es un resultado:** recorre a mano ese escenario y vale lo que observes, con las reglas del Paso 3.

- A mano pasa → el resultado es `pasa` y el guion quedó `roto`. Deja un borrador corregido y anota el paso.
- A mano falla → es una falla como cualquier otra. El guion sigue bien: no lo toques.
- `desactualizado` → deja un borrador nuevo si el escenario pasa.
