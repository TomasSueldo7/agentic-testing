# Convenciones por framework — tags, naming y estilo Gherkin

Referencia de `test-planning` para los Pasos 3 y 6. El Gherkin del plan es agnóstico del framework: este archivo solo cubre cómo dejarlo listo para que `test-codegen` lo consuma sin reinterpretar nada.

**Nada de esto cambia la sintaxis Gherkin.** Lo que cambia según el framework: cómo se consumen los tags, qué construcciones rompen el parser cuando el `.feature` es ejecutable, y qué conviene respetar desde el plan.

CONFIG y `.qa/conventions/` ganan sobre este archivo.

---

## Reglas de tags para cualquier framework

- **El tag de trazabilidad va primero** (`@PROJ-150` antes de `@ui`, o la forma de CONFIG → Tags Gherkin): lo espera el import de Xray/Zephyr, sin importar quién ejecute.
- **El tag de plan (`@<dominio>-<capacidad>`) nunca se omite.** Permite correr todo el plan (`--grep`, `--tags`, `--include-tags`) sin importar de qué issues vinieron los escenarios.
- **Varios issues → varios tags** (`@PROJ-150 @PROJ-152`), nunca un tag combinado.
- **Sin tags propietarios de un runner** (`@focus`, `@only`, `@Tag` de JUnit) salvo que CONFIG lo pida.

---

## Frameworks que no ejecutan `.feature` (Playwright, Cypress sin Cucumber, Maestro, Detox)

El `.feature` es la especificación; el código es la implementación. `test-codegen` mapea los tags y el ID.

- Escribe los tags como `@tag` en el Gherkin, sin preformatearlos para el runner.
- El ID del escenario (`@AB-01`) va a terminar en el título o en un tag del test: tiene que ser único y estable.
- `Scenario Outline`: el `Examples` se mapea a un loop o a un test parametrizado. Mantenlo chico (2–4 filas).
- API: el `Then` describe el contrato observable (status, campos, reglas de negocio), no "la respuesta es correcta".

### Maestro (mobile)

- El flow `.yaml` no replica todos los tags del `.feature`. Lo habitual: el ID del escenario, los IDs de issue y los tags de suite (`smoke`, `regression`). Lo que diga CONFIG → Tags manda.
- Por eso el `@smoke` / `@regression` del `.feature` define en qué suite queda el flow: elígelos con criterio.
- Pasos que dependen de hardware real (GPS, cámara, modo avión desde fuera de la app) → evaluar `@possible-auto` o `@manual`. Un `@manual` puede ejecutarlo el agente si el driver llega (columna "Vía" del plan).

---

## Frameworks donde el `.feature` es ejecutable (Cypress + Cucumber, Behave, pytest-bdd, cucumber-js, cucumber-jvm)

El Gherkin del plan **es** el archivo que corre. La vara sube:

- **Evita `Rule:`** — varios preprocessors no lo soportan. Aplana en varios `Feature:` o en grupos de `Scenario:`.
- **Evita Doc Strings complejos** — prefiere Data Tables para datos estructurados.
- **Los tags son el filtro real** (`--tags`, `grepTags`), no documentación.
- **Keywords localizados** (`Dado/Cuando/Entonces`) solo si el runner está configurado en ese idioma (`lang = es` en `behave.ini`, `# language: es` en el `.feature`). Mezclar idioma de keywords y configuración rompe el parser.
- Un Scenario no mezcla `@ui` y `@api`: cada capa es dueña de su mitad.
- Reutiliza el texto de los pasos que ya existen en el repo cuando el significado es el mismo: cada paso nuevo es una step definition nueva.

---

## Sin framework — Gherkin puro

- Escribe como si fuera ejecutable (sin `Rule:`, Doc Strings simples): maximiza la portabilidad a Xray/Zephyr.
- En el plan, Framework = `Gherkin puro — sin framework de implementación`.
- Jest + RTL o pytest sin BDD: el `.feature` es la spec y la traducción a tests es manual o la hace `test-codegen` con el adapter genérico. Anótalo en "Notas para el implementador".

---

## Estilo Gherkin común

- Feature en el idioma de CONFIG. No mezclar idiomas dentro de un Feature.
- Background corto. Si empieza a contar una historia, es un Scenario.
- Nunca `And` como primer paso.
- Nada de números mágicos sin nombre de negocio ("un pedido de 25.000.000" → "un pedido por encima del límite de crédito").
- Los pasos describen comportamiento, nunca selectores, endpoints internos ni nombres de funciones: `When guarda el borrador`, no `When hace clic en #save-btn`.
