# Patrones de issue — Bug vs Feature vs Mejora vs Refactor vs Spike

Referencia para `navigate-reqs`. Cada tipo de issue necesita un lente de
análisis distinto: qué cuenta como criterio de aceptación, qué significa
siquiera "happy path" y qué brechas son bloqueantes o menores cambian según
el tipo.

Este archivo da, para cada tipo: cómo reconocerlo, qué enfatizar, de qué
desconfiar y un ejemplo resuelto de los campos del análisis resultante (no un
`analysis.md` completo, solo las partes que difieren).

---

## Cómo distinguir los tipos

| Señal | Bug | Feature | Mejora | Refactor | Spike |
|---|---|---|---|---|---|
| Lenguaje en el título | "falla", "roto", "no funciona", "muestra mal" | "agregar", "soportar", "permitir", "implementar" | "mejorar", "hacer más rápido", "simplificar", "pulir" | "migrar", "extraer", "limpiar", "consolidar" | "investigar", "evaluar", "explorar", "spike sobre" |
| Punto de referencia | Comportamiento actual (roto) vs comportamiento esperado | Sin comportamiento previo — es nuevo | Comportamiento actual (funciona) vs comportamiento mejor | Implementación actual vs nueva, mismo comportamiento externo | Una pregunta, no un comportamiento |
| ¿Visible para el usuario? | Normalmente sí | Sí | Sí, pero más sutil | No — ese es el punto | No |
| Objetivo del testing | Probar que el defecto ya no está y que no vuelve | Probar que la nueva capacidad funciona de punta a punta | Probar que la mejora ocurrió sin romper el comportamiento anterior | Probar que nada cambió para el usuario | Normalmente no es testeable en el sentido tradicional |

Si un issue podría ser razonablemente de dos tipos a la vez (por ejemplo,
"arreglar búsqueda lenta" se lee como bug y como mejora), elige el que los
criterios de aceptación realmente respaldan. Si el issue dice "la búsqueda
tarda 8 segundos, debería tardar menos de 1", es una mejora con un criterio de
rendimiento, no un bug — nada está "roto", es lento. Si dice "la búsqueda
devuelve resultados incorrectos", es un bug sin importar qué tan lenta sea
además.

---

## Bug

### Qué enfatizar

La unidad de análisis es el **defecto**, no la feature donde vive. Ancla todo
a: qué hizo el usuario, qué vio y qué debería haber visto en su lugar.

- El happy path no es "la feature funciona" — es "los pasos de reproducción
  específicos ya no producen el defecto".
- Busca con atención las **condiciones de recurrencia**: ¿ocurre solo con
  ciertos datos, ciertos navegadores, ciertos estados del usuario? Un bug
  corregido para una condición y no investigado para las adyacentes es un bug
  corregido a medias.
- El alcance de regresión importa más aquí que en cualquier otro tipo: un fix
  que toca código compartido es la fuente más común de bugs nuevos.

### Qué es una brecha bloqueante

- No hay pasos de reproducción ni forma de inferirlos a partir de la
  descripción.
- "A veces falla" sin patrón ni datos para acotarlo.
- No se indica el comportamiento esperado (solo "esto está mal" sin decir
  cómo se ve lo "correcto").

### Qué está bien inferir

- Casos borde adyacentes a la reproducción (si falla con un nombre de 300
  caracteres, probablemente también falle exactamente en 255 si ese es un
  límite conocido).
- Qué otros flujos comparten el camino de código roto.

### Ejemplo resuelto

> **Issue:** "PROJ-2041 — La exportación a CSV se corta después de 1000 filas, sin mostrar error"

```markdown
## Metadata

| Campo | Valor |
|---|---|
| Tipo | bug |
| Alcance | UI + API |
| Prioridad | alta — pérdida silenciosa de datos |
| Usuario afectado | Cualquier usuario que exporte un reporte con >1000 filas |

## Criterios de aceptación

1. Exportar un reporte con más de 1000 filas incluye todas las filas
2. Si por rendimiento tiene que existir un límite duro, la UI muestra una advertencia explícita antes de truncar `[asumir — confirmar]`

## Flujos

### Happy path — La exportación se completa con la cantidad total de filas
1. El usuario tiene un reporte con 2500 filas
2. El usuario hace clic en "Exportar a CSV"
3. El archivo descargado contiene 2500 filas, no 1000

### Unhappy paths

| Escenario | Origen | Condición | Resultado esperado |
|---|---|---|---|
| Exportar con exactamente 1000 filas | `[inferido-dominio]` | chequeo de límite | el archivo tiene exactamente 1000 filas, sin advertencia de truncado |
| Exportar con 1001 filas | `[inferido-dominio]` | una por encima del límite sospechado | el archivo tiene 1001 filas |
| Exportar mientras otra exportación está en curso | `[inferido-dominio]` | concurrencia | ambas exportaciones terminan de forma independiente, sin mezclar filas |

### Regresión

Cualquier otro formato de exportación (PDF, XLSX) que comparta la misma capa
de consulta/paginación debería revisarse por el mismo truncado.
```

---

## Feature

### Qué enfatizar

No hay comportamiento previo con el cual comparar, así que los criterios de
aceptación **son** la especificación. Si son escasos, todo el análisis es
escaso — insiste aquí más que en cualquier otro tipo para que el autor del
issue sea concreto.

- Cada sub-capacidad mencionada en la descripción debería convertirse en su
  propio happy path si se puede ejercitar de forma independiente.
- Los permisos y roles importan mucho: una feature nueva normalmente necesita
  una respuesta explícita a "quién puede hacer esto", no solo "alguien puede
  hacerlo".
- Los estados vacíos / de primera vez son un punto ciego común: ¿cómo se ve la
  feature antes de que exista algún dato para ella?

### Qué es una brecha bloqueante

- La descripción dice qué hace la feature, pero no quién puede acceder a ella
  ni bajo qué condiciones aparece.
- Varias capacidades independientes agrupadas en un solo issue sin forma de
  saber cuál está en alcance en esta iteración.

### Qué está bien inferir

- Comportamientos estándar cercanos a CRUD (si puedes crearlo, probablemente
  necesites verlo/editarlo/eliminarlo — marca cuáles están realmente en
  alcance y cuáles son supuestos).
- Comportamiento de estado vacío y de carga si el framework ya tiene una
  convención para eso (revisa el archivo de dominio `.qa/<dominio>/CONTEXT.md`).

### Ejemplo resuelto

> **Issue:** "PROJ-142 — Agregar la posibilidad de que los editores dupliquen un documento"

```markdown
## Metadata

| Campo | Valor |
|---|---|
| Tipo | feature |
| Alcance | UI + API |
| Prioridad | media |
| Usuario afectado | rol editor |

## Criterios de aceptación

1. Un editor puede duplicar cualquier documento sobre el que tenga permiso de edición
2. El duplicado aparece en la lista de documentos con el sufijo "(copia)"
3. El duplicado pertenece al usuario que lo duplicó, no al dueño original `[inferido-dominio]`

## Flujos

### Happy path — Duplicar un documento existente
1. El editor abre un documento que puede editar
2. El editor hace clic en "Duplicar"
3. Aparece un documento nuevo en la lista, llamado "<original> (copia)"
4. El documento original no cambia

### Unhappy paths

| Escenario | Origen | Condición | Resultado esperado |
|---|---|---|---|
| Un lector intenta duplicar | `[inferido-dominio]` | permisos insuficientes | la acción no está disponible / devuelve 403 |
| Duplicar un documento con ediciones colaborativas sin guardar de otro usuario | `[inferido-dominio]` | estado de edición concurrente | el duplicado toma el último estado guardado, no las ediciones en curso |
| Duplicar el mismo documento dos veces seguidas | `[inferido-dominio]` | colisión de nombres | ambas copias existen, la segunda no sobrescribe a la primera en silencio |

## Ambigüedades

- [ ] ¿Duplicar un documento también duplica sus comentarios/historial? `[asumir — confirmar]`
- [ ] ¿Hay un límite de cuántas copias puede tener un documento?
```

---

## Mejora

### Qué enfatizar

El comportamiento actual ya funciona — el riesgo es romperlo mientras se lo
mejora. Todo análisis de una mejora necesita **ambos** criterios: "la mejora
ocurrió" y "el comportamiento anterior se mantiene donde debe".

- Si la mejora es de rendimiento, los criterios de aceptación necesitan un
  número (o una nota de que el número falta y hay que pedirlo). "Más rápido"
  no es testeable; "menos de 1 segundo para un reporte de 10k filas" sí lo es.
- Si la mejora es de pulido de UX, identifica con precisión qué cambió visual
  o funcionalmente — las mejoras vagas ("que se sienta más fluido") son casi
  imposibles de testear y suelen requerir una pregunta de seguimiento.

### Qué es una brecha bloqueante

- La mejora no tiene un objetivo medible ni forma de inferirlo (sin línea
  base, sin número, sin punto de comparación).
- No está claro si la mejora cambia el comportamiento para todos los usuarios
  o solo bajo una condición específica (por ejemplo, solo para volúmenes de
  datos grandes).

### Qué está bien inferir

- Que los tests existentes del comportamiento que no cambia tienen que seguir
  pasando — esto siempre es cierto para las mejoras y no hace falta
  preguntarlo.

### Ejemplo resuelto

> **Issue:** "PROJ-2089 — Acelerar la carga inicial del dashboard"

```markdown
## Metadata

| Campo | Valor |
|---|---|
| Tipo | mejora |
| Alcance | UI + API |
| Prioridad | media |
| Usuario afectado | cualquier usuario que entra al dashboard |

## Criterios de aceptación

1. La carga inicial del dashboard (desde la navegación hasta el renderizado completo) es menor a 1.5s para una cuenta con un volumen de datos típico `[asumir — confirmar umbral exacto]`
2. El dashboard muestra los mismos datos y el mismo layout que antes — sin regresión visual ni funcional

## Flujos

### Happy path — El dashboard carga dentro del tiempo objetivo
1. Un usuario con una cuenta típica (≈50 widgets) navega al dashboard
2. El dashboard es completamente interactivo en menos de 1.5s

### Unhappy paths

| Escenario | Origen | Condición | Resultado esperado |
|---|---|---|---|
| Cuenta con un volumen de datos inusualmente grande (10x el típico) | `[inferido-dominio]` | caso borde de volumen | la carga puede ser más lenta pero no debe fallar ni mostrar UI parcial/rota |
| Red lenta (3G limitada) | `[inferido-dominio]` | condición de entorno | el dashboard se degrada de forma controlada (estados de carga), no se cuelga indefinidamente |

### Regresión

Todos los tests existentes de widgets del dashboard tienen que seguir pasando
sin cambios — esta mejora no debería alterar qué datos aparecen, solo qué tan
rápido aparecen.

## Ambigüedades

- [ ] ¿1.5s es un objetivo duro del issue o un número inferido? `[asumir — confirmar]`
```

---

## Refactor

### Qué enfatizar

Por definición, el comportamiento externo **no** debe cambiar. Todo el
objetivo del testing es probar equivalencia, no una capacidad nueva. Es el
único tipo donde "ningún escenario nuevo" suele ser la respuesta correcta — la
suite de tests existente del área afectada es la especificación.

- La pregunta más importante a responder es: **¿cuál es el radio de impacto?**
  ¿Qué flujos existentes ejercitan el código que se está refactorizando?
- Si el refactor toca un módulo compartido/núcleo (auth, cliente base de API,
  un Page Object común), la lista de regresión debería ser amplia, no
  estrecha.
- Las características de rendimiento están implícitamente en alcance aunque
  no se mencionen — un refactor que hace algo el doble de lento es una
  regresión aunque nadie lo haya pedido explícitamente.

### Qué es una brecha bloqueante

- No está claro qué toca realmente el refactor (rutas de archivo, módulos o
  componentes no especificados y no inferibles del issue).
- El issue mezcla un refactor con cambios reales de comportamiento ("ya que
  estamos, cambiemos también X") — esto hay que separarlo, porque el enfoque
  de testing de las dos mitades es distinto.

### Qué está bien inferir

- Que todos los tests existentes que cubren el área tocada son los criterios
  de aceptación principales, aunque el issue no los repita.

### Ejemplo resuelto

> **Issue:** "PROJ-2101 — Migrar UsersClient de fetch crudo al BaseClient compartido"

```markdown
## Metadata

| Campo | Valor |
|---|---|
| Tipo | refactor |
| Alcance | API |
| Prioridad | baja |
| Usuario afectado | ninguno directamente — cambio interno |

## Criterios de aceptación

1. Todo el comportamiento existente de UsersClient (métodos, formas de respuesta, manejo de errores) se mantiene igual visto desde afuera
2. Ningún test existente de los endpoints users.* necesita cambiar para seguir pasando
3. Los tiempos de respuesta no son mediblemente peores que antes `[inferido-dominio]`

## Flujos

### Happy path — No hay happy path nuevo; la suite existente de UsersClient es la especificación

### Regresión

Suite existente completa de: CRUD de usuarios, endpoints de usuarios que
dependen de auth y cualquier otro cliente que use UsersClient internamente.
Este es el entregable principal del análisis — no hay ningún escenario nuevo
que diseñar.

## Notas para test-planning

No se necesitan escenarios Gherkin nuevos. Confirma que la suite existente
`@api @users` pasa sin cambios después de la migración; eso es evidencia de
aceptación suficiente.
```

---

## Spike

### Qué enfatizar

Un spike produce una decisión o un documento, no un comportamiento
entregable — normalmente **no es directamente testeable** como los otros
cuatro tipos. `navigate-reqs` debería reconocerlo temprano y evitar forzar un
análisis con forma de Gherkin sobre algo que no lo es.

- La salida relevante de un análisis de spike es: qué pregunta se está
  respondiendo y cómo se vería "respondida" (un documento, un prototipo, una
  recomendación).
- Si el spike tiene un prototipo testeable asociado (por ejemplo, "spike
  sobre usar la librería X para exportar PDF, tiene que producir una demo
  funcional"), esa demo puede recibir un escenario mínimo de happy path —
  pero es exploratorio, no un Scenario Outline con casos borde.

### Qué es una brecha bloqueante

- El spike no indica qué pregunta intenta responder, solo un tema vago
  ("revisar el rendimiento").

### Qué está bien inferir

- Que la mayoría de los spikes no necesitan en absoluto una checklist de Tipo
  de testing.

### Ejemplo resuelto

> **Issue:** "PROJ-2110 — Spike: evaluar la factibilidad de edición colaborativa en tiempo real"

```markdown
## Metadata

| Campo | Valor |
|---|---|
| Tipo | spike |
| Alcance | desconocido — exploratorio |
| Prioridad | baja |
| Usuario afectado | ninguno — investigación interna |

## Resumen

Este es un spike de investigación, no un cambio testeable. Se espera que la
salida sea una recomendación escrita, no un comportamiento entregado.

## Tipo de testing

- [ ] UI end-to-end
- [ ] API
- [ ] Integración UI + API
- [ ] Regresión
- [ ] Smoke

Ninguno aplica — marca este análisis como no accionable para `test-planning`,
salvo que se pida explícitamente un prototipo funcional como entregable.

## Notas para test-planning

No generes un plan de test a partir de este análisis. Si el spike concluye
con la decisión de construir una feature real, ese issue de seguimiento
debería tener su propio análisis de `navigate-reqs` como `feature`.
```

---

## Cuando un issue no encaja limpiamente

Algunos issues mezclan tipos de forma legítima (por ejemplo, un fix de bug
que además agrega una pequeña feature nueva de protección). Cuando eso pasa:

1. Identifica el tipo dominante — el que respalda la mayoría de los criterios
   de aceptación.
2. Anota el tipo secundario explícitamente en el análisis
   (`.qa/.tmp/<ID>/analysis.md`) para que `test-planning` sepa que tiene que
   aplicar ambos lentes (por ejemplo, un chequeo de regresión dirigido y
   además un happy path nuevo).
3. Si la mezcla es tan grande que en realidad son dos issues soldados, dilo
   como ambigüedad y sugiere separarlos — no analices en silencio solo una
   mitad.
