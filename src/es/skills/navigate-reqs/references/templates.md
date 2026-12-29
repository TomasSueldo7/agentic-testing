# Plantillas — navigate-reqs

Las plantillas del dominio (`INDEX.md`, `CONTEXT.md`) están en `project-setup/assets/qa-skeleton/domain/`. Acá van las del análisis.

## `.qa/.tmp/<ID>/gaps.md`

```markdown
# Gaps — [ID o slug]

**Fuente:** [URL o descripción]
**Estado:** ⛔ Bloqueado — requiere aclaración antes de continuar

## Por qué está bloqueado
[Una oración]

## Preguntas que necesitan respuesta
- [ ] [Pregunta concreta]
- [ ] [Pregunta concreta]

## Qué se puede hacer mientras tanto
[Avance posible, o "Esperar respuesta."]
```

## `.qa/.tmp/<ID>/analysis.md`

```markdown
# [ID] — [Título]

**Fuente:** [URL, "texto pegado" o archivo]
**Fecha:** [fecha]
**Épica / padre:** [key + título, o —]
**Destino de trazabilidad:** [el issue mismo | key + título del requerimiento | ❓ pendiente — pregunta para la persona]
**Dominio:** [nombre]
**Skill:** navigate-reqs

---

## Resumen

[1–2 oraciones: qué hay que probar y por qué importa]

## Metadata

| Campo | Valor |
|---|---|
| Tag de capa | [el de CONFIG, o —] |
| Tipo | bug / feature / mejora / refactor / spike |
| Scope | UI / API / ambos |
| Prioridad | alta / media / baja / no especificada |
| Usuario afectado | [rol] |

## Criterios de aceptación

1. [criterio verificable]
2. [criterio verificable] `[inferido]`

## Tipo de testing

- [ ] UI de punta a punta
- [ ] API
- [ ] Integración UI + API
- [ ] Regresión
- [ ] Smoke

## Flujos

### Happy path — [nombre]
1. [Paso]
2. [Paso]

### Unhappy paths

| Escenario | Origen | Condición | Resultado esperado |
|---|---|---|---|
| [nombre] | literal / `[inferido-dominio]` / `[inferido-prompt]` / `[prd]` / `[diseño]` / `[diseño-captura]` / `[app]` | [condición] | [resultado] |

### Regresión

[Flujos en riesgo, o "No aplica"]

## Datos de prueba

| Dato | Descripción | Estado |
|---|---|---|
| [nombre] | [para qué] | disponible / `[pendiente — definir]` |

## Ambigüedades

- [ ] [punto] `[asumir — confirmar]`

## Contexto del dominio

- Flujos E2E en los que participa
- Dependencias con otros dominios
- Documentación de la épica usada
- Fixtures / helpers reutilizables

## Notas para test-planning

- Fixtures a reutilizar
- Endpoints o pantallas que requieren mock
- Relaciones E2E con otros issues
- Restricciones de entorno
- Si NO corresponde plan (modo liviano / spike), decirlo acá
```
