# Agentic Testing (español)

Testing agéntico con una persona en el ciclo. Va del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual hecha por el agente en la app real, con evidencia. Cada fase termina en un punto de aprobación: el agente propone y la persona decide.

Funciona con cualquier framework, tracker, driver de dispositivos o test manager: el setup los conecta por lo que saben hacer, no por marca.

## Empezar

Después de instalarlo, en el repo de tus tests:

```
Configura el proyecto para testing agéntico.
```

El setup detecta el repo, hace preguntas y genera `.qa/`. También agrega al repo las reglas del flujo, que un plugin no puede cargar por su cuenta. Después:

```
Analiza <ID> y sigue el flujo de testing agéntico.
```

## Qué trae

| Agente | Qué hace |
|---|---|
| `qa-explorer` | Analiza el requerimiento y arma el plan Gherkin |
| `qa-implementor` | Escribe los tests |
| `qa-reviewer` | Revisa el código en un contexto aparte |
| `qa-tester` | Ejecuta escenarios a mano en la app real |
| `qa-diagnostic` | Clasifica las fallas |
| `qa-documenter` | Documenta en el tracker o test manager, si el equipo quiere |

El coordinador es la skill `qa-orchestrate`; la configuración, `project-setup`.

## Requisitos

- Claude Code o Cursor.
- Para ejecutar en la app real, un driver: Playwright MCP, Maestro MCP, Appium MCP u otro. El plugin no lo incluye, así no ocupa contexto en los proyectos que no lo usan. El setup lo registra en cada proyecto.

El plugin no trae servers MCP ni hooks, y no se conecta a ningún servicio por su cuenta.

## Licencia

© 2026 Tomas Sueldo. Es gratis, también para el trabajo, con dos condiciones: conservar el nombre del autor y no modificar el paquete sin su aprobación. Configurarlo para tu proyecto no es modificarlo. El texto completo está en `LICENSE`.
