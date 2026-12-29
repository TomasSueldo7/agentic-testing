# Plantilla de handoff

Archivo: `.qa/.tmp/<ID>/handoff-<fase>.md`. Fases: `analysis | plan | attack-plan | codegen | review | execution | diagnose | heal | document`. Cada agente tiene su variante en su propio archivo; esta es la base común.

```markdown
# Handoff — <Explorer|Implementor|Reviewer|Tester|Diagnostic|Documenter> — <fase> — <ID>

**Estado:** listo | cambios-requeridos | aprobado | aprobado-con-minors | bloqueado
<!-- aprobado y aprobado-con-minors solo en review. Estados propios de fase, además de estos: explorer `necesita-decision`; implementor `enfoque`, `implementado`, `healeado`, `rojo-informado`; documenter `preview`, `escrito`. -->
**Skill:**
**Archivos tocados:**
- path — qué

## Corrida (si aplica)
- Comando:
- Resultado: pass / fail / no-corrido
- Clase: defecto-sistema | defecto-escenario | defecto-test | infra | indefinido | —

## Resumen

## Decisiones literales (no inferidas)
- [dato del issue, de CONFIG, de DECISIONS.md (D-NNN) o respuesta de la persona]

## Inferidos que la persona debe confirmar
- [ ]

## Preguntas para la persona
- [ ] Q1:

## Índices actualizados
- [.qa/INDEX.md, .qa/<dominio>/INDEX.md, plan — o "ninguno"]

## Listo para la siguiente fase
sí — <fase> | no — <por qué>

**Aprobado:** pendiente
```
