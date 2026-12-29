# Issues partidos por capa

Muchos equipos parten una feature en varios tickets por capa (`FE` / `BE`, `MF` / `MB` / `BFF`, `iOS` / `Android` / `API`). Es opcional y vive en CONFIG → "Issues partidos por capa". Si esa tabla está vacía, ignora este archivo.

## Detección

- El título **empieza** (después de recortar espacios) con el tag seguido de un guion: `MF - Título`. Sin distinguir mayúsculas; tolerar espaciado variable (`MF- Título`, `MF -Título`).
- Si el tag aparece en el medio del título, no cuenta.
- Sin tag → flujo normal.

## Tag con alcance en este repo

1. Aplica la fila de CONFIG: scope y framework quedan resueltos.
2. En Metadata, el scope es un dato **literal** (no `[inferido]`).
3. Guarda el tag en Metadata → "Tag de capa": `test-planning` lo usa para elegir framework y carpeta.

## Tag con alcance fuera de este repo

Detente y pregunta. Sin default:

```
Este issue tiene el tag <TAG> y CONFIG dice que se prueba en <otro lugar>.

¿Cómo seguimos?
1. Análisis completo — igual que cualquier issue (gate de calidad y preparación para Gherkin).
2. Análisis liviano — solo contexto de dominio, sin gate ni plan de pruebas.
```

Guarda la elección.

### Modo liviano

- No aplicar el gate de calidad (no bloquear por AC o scope ausentes).
- Documentar lo que se sabe (resumen, AC si los hay, contexto). Flujos y Datos pueden quedar mínimos.
- En "Notas para test-planning", textual: *"<TAG> en modo liviano — no generar plan de pruebas, solo contexto de dominio."*
- El dominio se actualiza igual: el contexto sirve a los issues hermanos.

### Modo completo

Flujo normal, con el tag en Metadata.

## Lo que esta convención no hace

No busca automáticamente los issues hermanos de la misma feature. Cada issue se analiza por separado; si la persona quiere el contexto cruzado, lo pide.
