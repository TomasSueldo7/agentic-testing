# Extracción de PRD — Obtener criterios testeables de documentos largos y no estructurados

Referencia para `navigate-reqs`, que se usa cuando la fuente es un PRD o
cualquier documento lo bastante largo (aproximadamente >500 palabras) como
para no poder leerse igual que un ticket corto. Los PRD suelen escribirse
para alinear producto y diseño, no para testing — mezclan visión,
justificación y requisitos libremente, y el contenido con forma de criterio
de aceptación hay que extraerlo en lugar de leerlo directamente.

El objetivo de esta pasada es el mismo que para un issue corto: completar los
campos obligatorios del Paso 3 del skill principal (título, tipo,
descripción, alcance, criterios de aceptación). Esta referencia trata sobre
*cómo* encontrar esa señal dentro de un documento que no fue organizado para
dártela directamente.

---

## Primera pasada: separa las secciones por función, no por encabezado

Los encabezados de los PRD son inconsistentes entre equipos y herramientas,
así que no te bases solo en los títulos de sección. En su lugar, lee el
documento completo una vez y clasifica mentalmente cada párrafo en una de
estas funciones:

| Función | Cómo se ve | Útil para |
|---|---|---|
| **Visión / motivación** | "Los usuarios están frustrados por...", "Esto nos permitirá...", contexto de mercado | Entender el *por qué*, rara vez testeable directamente |
| **Requisitos** | "El sistema debe...", "Los usuarios pueden...", "Debería ser posible..." | Fuente directa de criterios de aceptación |
| **Restricciones no funcionales** | Objetivos de rendimiento, accesibilidad, soporte de navegadores, límites de datos | Criterios de aceptación fáciles de pasar por alto porque no están redactados como acciones del usuario |
| **Preguntas abiertas / TBD** | "TBD", "falta input de diseño", "@mención decisión pendiente" | Señales para la sección de Ambigüedades — no las resuelvas en silencio |
| **Fuera de alcance** | "Explícitamente no vamos a hacer X en esta fase" | Tan importante como lo que está en alcance — evita inventar escenarios para cosas excluidas a propósito |
| **Ejemplos / mockups / historias de usuario** | "Como usuario, quiero...", capturas embebidas, recorridos | La mejor fuente para los pasos del happy path — suelen ser más concretos que la prosa de requisitos |

Un PRD sin un encabezado explícito de "Requisitos" igual tiene oraciones con
forma de requisito dispersas en la sección de visión — busca verbos modales
(debe, debería, puede, va a) asociados a un sujeto y una acción concretos.

---

## Extraer el alcance (UI / API / ambos)

Los PRD suelen describir una feature de punta a punta sin distinguir
preocupaciones de frontend y backend, ya que eso es un detalle de
implementación que al documento no le importa. Para recuperar el alcance:

- Busca menciones a elementos de UI específicos (botones, pantallas,
  formularios) → la UI está en alcance.
- Busca menciones como "el sistema debería exponer", "otros servicios pueden
  llamar", "webhook", "integración" → la API está en alcance.
- Si el documento solo describe resultados visibles para el usuario sin
  ninguna pista de cómo se entregan, marca el alcance como `desconocido` y
  deja que `test-planning` lo resuelva contra lo que realmente se está
  implementando, en lugar de adivinar.
- Un PRD que describe una feature "para herramientas internas" o "para la app
  móvil" cuando el proyecto bajo prueba es una UI web o un servicio backend es
  una señal para marcar explícitamente la discrepancia de alcance, no para
  excluirla en silencio.

---

## Extraer criterios de aceptación de la prosa

Esta es la tarea central de extracción. La prosa de un PRD rara vez dice
"Criterios de aceptación" — dice cosas como:

> "Cuando un usuario envía el formulario sin número de teléfono, debería ver
> un error en línea y el formulario no debería enviarse. Los administradores
> están exentos de este requisito, ya que pueden agregar números de teléfono
> más adelante."

Este único párrafo contiene al menos tres criterios separables:

1. Enviar sin número de teléfono bloquea el envío (para quienes no son admins)
2. En ese caso se muestra un error en línea
3. Los admins están exentos del requisito de número de teléfono

No comprimas un párrafo así en un único criterio vago ("el formulario valida
correctamente el número de teléfono"). Cada cláusula verificable de forma
independiente debería convertirse en su propia línea en Criterios de
aceptación, porque cada una es algo distinto que puede pasar o fallar por
separado.

### Heurísticas para dividir un párrafo en criterios

- **Divide en los "y"/"pero" que unen afirmaciones independientes**, no solo
  en conjunciones gramaticales. "El botón está deshabilitado y muestra un
  tooltip" son dos criterios (estado deshabilitado + contenido del tooltip).
- **Separa los condicionales en su propio criterio.** "X ocurre, excepto para
  el rol Y" no es una nota al pie del criterio X — es un segundo criterio
  testeable de forma independiente (el caso de excepción).
- **Los números y umbrales siempre son su propio criterio**, aunque estén
  embebidos en una oración sobre otra cosa. "La lista puede mostrar hasta 200
  elementos antes de que se active la paginación" — ese número (200) tiene
  que llegar textual al análisis; no lo parafrasees como "muestra elementos
  con paginación".
- **No inventes criterios que no están.** Si la prosa describe un
  comportamiento una sola vez sin ningún caso borde indicado, eso es
  candidato para la inferencia por razonamiento de dominio del Paso 5,
  marcada `[inferido-dominio]` — no es un criterio literal solo porque
  parezca obviamente necesario.

---

## Manejar varias features en un mismo PRD

Los PRD largos suelen describir varias capacidades relacionadas pero
separables (por ejemplo, un PRD de "Espacios de trabajo de equipo" puede
cubrir crear un espacio, invitar miembros y configurar permisos, todo en un
documento). `navigate-reqs` produce un archivo de análisis por issue/ticket
(`.qa/.tmp/<ID>/analysis.md`), no por PRD, así que:

- Si el PRD está asociado a un único ticket que representa toda la
  iniciativa, anota en el análisis que existen varias sub-capacidades y
  enuméralas, pero marca en Ambigüedades si todas están en alcance para este
  ticket en particular o solo un subconjunto.
- Si realmente no está claro qué porción del PRD cubre el ticket actual, es
  una brecha bloqueante del caso del Paso 4 "el issue describe varias
  features sin separarlas" — no adivines qué porción analizar.
- Si el PRD define claramente una fase ("La Fase 1 cubre solo creación e
  invitaciones; los permisos son la Fase 2"), respeta ese alcance y analiza
  solo lo que está en la fase actual, anotando el resto en Regresión/contexto
  como trabajo futuro, no como criterios a testear ahora.

---

## Los requisitos no funcionales se pierden fácil — no los pierdas

Los PRD suelen enterrar los criterios más concretos y testeables en un
apéndice de "Requisitos" o "Restricciones" que es fácil saltear porque no se
lee como una historia de usuario:

- Números de rendimiento ("latencia p95 menor a 300ms")
- Requisitos de accesibilidad ("debe cumplir WCAG 2.1 AA")
- Matrices de soporte de navegadores/dispositivos
- Límites de volumen de datos ("debe soportar hasta 10.000 filas sin
  degradación")
- Requisitos de localización/i18n

Estos se traducen directamente en Criterios de aceptación y, a menudo, en sus
propias filas de unhappy path o de caso borde (por ejemplo, un límite de
volumen de 10.000 filas implica un test de límite en 10.000 y en 10.001).
Trata una restricción numerada en un apéndice con el mismo peso que un
requisito en el cuerpo principal — los autores de PRD suelen restarles
importancia a estas secciones en relación con lo testeables que realmente
son.

---

## Cuando el PRD se contradice

Los documentos largos escritos a lo largo del tiempo por varias personas a
veces contienen contradicciones (una sección temprana dice un rol, una
sección posterior implica otro). Cuando las encuentres:

- No elijas una versión en silencio descartando la otra.
- Regístrala explícitamente como ambigüedad: "La Sección 2 dice que solo los
  admins pueden archivar un espacio de trabajo; el ejemplo de la Sección 5
  muestra a un miembro común archivando uno. `[asumir — confirmar]`"
- Si la contradicción es central para los criterios de aceptación (y no
  incidental), puede ser una brecha bloqueante en lugar de una ambigüedad
  menor — usa tu criterio según cuánto del análisis depende de resolverla.

---

## Qué se espera de la salida

La salida de extraer un PRD es la misma plantilla de `analysis.md`
(`.qa/.tmp/<ID>/analysis.md`) que se usa para cualquier otro issue — esta
referencia no introduce un formato de salida distinto. Lo único que cambia es
el proceso de extracción: espera dedicar más del análisis a Ambigüedades y a
marcar `[inferido-dominio]` / `[asumir — confirmar]`, porque la prosa extensa
es inherentemente menos precisa que un ticket corto bien escrito. Un análisis
bien hecho a partir de un PRD suele tener *más* supuestos marcados que un
ticket corto, no menos — eso es señal de que la extracción se hizo con
cuidado, no de un mal PRD. Cuando un criterio sale textual del PRD, puedes
marcar su origen con `[prd]`.
