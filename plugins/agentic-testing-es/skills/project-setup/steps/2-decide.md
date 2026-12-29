# Paso 2 — Decidir

Entrevista al equipo por bloques. Un bloque por mensaje, con lo detectado ya propuesto como opción. Cada respuesta es una decisión: anótala para escribirla en `DECISIONS.md` en el Paso 3 (responsable = la persona confirmada en el Paso 1).

Reglas de la entrevista:

- Si existe `.qa/SETUP-PROPOSAL.md`, cada bloque arranca de su propuesta: muéstrala con su evidencia y pregunta confirmar / cambiar / más adelante. Los conflictos que lista se preguntan en el bloque al que afectan.

- Propón con base en lo detectado; no preguntes lo que ya viste.
- Toda opción "por defecto" se presenta como propuesta, nunca se aplica sin respuesta.
- "Después" es una respuesta válida: el campo queda `TODO` y se pregunta cuando una skill lo necesite.
- No agregues bloques propios. Si algo no encaja, va a "Notas" del bloque más cercano.

## Bloque 1 — Identidad

- Idioma de los escenarios Gherkin.
- Nombre del producto.
- Prefijo por defecto de tickets (para expandir "el 123" a `PROJ-123`), o ninguno.

## Bloque 2 — Tracker y fuentes

- Tracker: tipo, proyecto, cómo se accede (MCP detectado, CLI, o texto pegado).
- Fuentes que el equipo **va a usar**, una por una: wiki, diseño, repo de producto, contratos de API. Para cada una: ¿se usa?, ¿cómo se accede?
  - Diseño: si se declara Figma (u otra herramienta) con MCP y acceso real, queda activo para el coordinador y `qa-explorer`. Si el MCP existe pero el equipo no tiene asiento o permisos, se declara "capturas".
- ¿El diagnóstico (`qa-diagnostic`) puede leer el tracker para cruzar bugs abiertos? sí / no (propuesta: no).
- Destino de trazabilidad: ¿los escenarios se trazan al issue analizado o a un requerimiento que el issue cubre (padre, issue vinculado)? Si es un requerimiento, ¿cómo se encuentra?
- ¿El equipo parte features en varios tickets por capa (ej. `FE`/`BE`, `MF`/`MB`/`BFF`)? Si sí: tags, qué significa cada uno, dónde se prueba y si es de este repo.

## Bloque 3 — Layout de tests

Por cada superficie detectada:

- Framework, ruta de `.feature`, ruta de código, comando para correr un recorte por tag o ID.
- Ruteo de `.feature`: dónde van los automatizables y dónde los manuales, por scope.
- Estructura de carpetas de features: propone `<raíz>/<dominio>/<historia>.feature` (carpeta = dominio, archivo = historia).
- ¿El equipo separa carpetas por nivel de prueba (ej. componente vs E2E)? Si sí, una fila de ruteo por nivel.
- Superficies que el framework no puede manejar (canvas o motor de juego, diálogos nativos del sistema operativo, hardware): lístalas y cómo aparecen en un requerimiento. Los escenarios que dependan de ellas serán `@manual`.

## Bloque 4 — Dominios iniciales (opcional)

- ¿El equipo ya tiene áreas de negocio claras (épicas, módulos)? Si sí, lista los dominios iniciales en kebab-case con una línea cada uno. Si no, se crean a medida que se analizan issues.

## Bloque 5 — Convenciones de la casa

Por cada archivo de `conventions/` (`naming`, `folders`, `selectors`, `data`, `waits`, `comments`):

1. Muestra lo inferido en el Paso 1 (si hay).
2. Pregunta: ¿adoptamos lo inferido, lo definimos ahora, o lo dejamos para después?
3. ¿Es mandatorio para codegen?

Sobre `data` y `comments`: son políticas del equipo. Muestra el ejemplo del stub como **ejemplo**, no como recomendación. No completes nada que el equipo no haya dicho.

## Bloque 6 — Ambientes y ejecución

- Ambientes y cómo se elige uno al correr.
- ¿Este entorno (el del agente) puede correr tests? ¿Con qué precondiciones (VPN, dispositivo, seed)?
- ¿Se corre el recorte en codegen y en review? (Propuesta: sí, si el entorno puede.)

**Ejecución manual con dispositivos.** Explícalo antes de preguntar: lo que no se automatice lo puede ejecutar el agente en la app real, con evidencia. Necesita un driver por superficie.

- ¿Qué superficies puede manejar el agente y con qué herramienta? Muestra lo detectado y las opciones de `references/connect-tools.md`. "Ninguna" es válido: esos escenarios van a una checklist para una persona.
- ¿En qué navegador, emulador o dispositivo? Si hay más de uno conectado, que lo elija la persona.
- ¿En qué ambientes se puede ejecutar? Producción queda excluida siempre.
- ¿Con qué cuentas de prueba, y de qué variable o archivo local salen?
- ¿Qué acciones piden OK previo (pagos, envíos a terceros, borrados)?
- Vía por defecto de lo automatizable (propuesta: `automatizar`).
- ¿Dónde queda la evidencia? (Propuesta: `.qa/.tmp/<ID>/evidence/`, fuera de git; el informe sí se versiona. Si no hay test manager y el equipo necesita conservar las capturas, que elija una carpeta estable.)
- ¿Se guardan guiones para repetir una ejecución manual sin el agente? (Propuesta: `ofrecer` en cada ejecución. Hace falta una forma de correrlos por superficie: "Repetir un recorrido" en `references/connect-tools.md`.)

## Bloque 7 — Automatización e IDs

- Esquema de tags: muestra los tags que ya usan los `.feature` del repo y mapea cada uno a un rol de CONFIG → "Tags Gherkin" (trazabilidad, ID de escenario, plan, tipo, scope, automatización, tags del equipo). Los roles que el equipo no quiere se marcan "no".
- Confirma los tags de automatización (`@auto-candidate`, `@possible-auto`, `@manual`) y la regla de Look & Feel.
- Regla de IDs (propuesta: correlativos por historia; un número no subido se reutiliza; un ID subido queda retirado). ¿Qué cuenta como "subido" en este equipo?

## Bloque 8 — Documentación externa (opcional)

Pregunta abierta, sin proponer un destino:

```
¿El equipo quiere documentar algo fuera del repo?
- ¿Qué? (análisis, escenarios, resultado de corridas, bugs)
- ¿Dónde? (tracker, test manager como Xray/Zephyr/TestRail, wiki, archivo)
- ¿Cómo? (comentario, subtarea con qué nombre, issue vinculado, caso de prueba, página)
- ¿Cuándo se ofrece? (al cerrar un gate, solo a pedido)
Si todavía no lo saben, lo dejamos vacío: el agente no va a ofrecer nada y se puede definir después.
```

**Test manager.** Pregunta cuál usa el equipo, si usa alguno, y conéctalo con `references/connect-tools.md`: sirve cualquiera. Ofrece dejarlo para después: se conecta en la primera publicación, y mientras tanto las ejecuciones quedan en `.qa/<dominio>/executions/`.

Si el equipo declara algún destino, el agente `qa-documenter` se instala en el Paso 3; si no, se instala igual pero queda sin destinos activos.

## Cierre del paso

Muestra la lista de decisiones tomadas (numeradas como van a quedar, `D-001`…) y los campos que quedan en `TODO`. Pide OK para generar.
