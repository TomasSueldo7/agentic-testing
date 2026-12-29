# agentic-testing

Flujo de testing agéntico con una persona en el ciclo, para Claude Code y Cursor. Va del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual hecha por el agente en la app real, con evidencia. Funciona con cualquier framework, driver de dispositivos, tracker o test manager.

- Qué es y cómo está pensado: [`src/es/docs/README.md`](src/es/docs/README.md) · [English](src/en/docs/README.md)
- Instalarlo en un repo: [`src/es/docs/ADOPTION.md`](src/es/docs/ADOPTION.md) · [English](src/en/docs/ADOPTION.md)
- Uso diario: [`src/es/docs/GUIA-DE-USO.md`](src/es/docs/GUIA-DE-USO.md) · [English](src/en/docs/USAGE-GUIDE.md)

## Estructura

| Ruta | Qué es |
|---|---|
| `src/<es\|en>/` | Fuente única: `rules.md`, `agents/`, `skills/`, `docs/`. Los dos idiomas tienen los mismos archivos |
| `scripts/build.mjs` | Genera `dist/<idioma>/claude/.claude` y `dist/<idioma>/cursor/.cursor` |
| `dist/` | Salida del build. No se versiona ni se edita a mano |

```
node scripts/build.mjs        # los dos idiomas
node scripts/build.mjs es     # uno solo
```

`rules.md` es el `CLAUDE.md` que se instala en cada proyecto (y la regla `.mdc` en Cursor). Acá tiene otro nombre para que no se cargue solo al trabajar en este repo.

## Al hacer un cambio

1. Edita `src/es` y `src/en` en el mismo cambio.
2. Corre el build.
3. No nombres clientes ni proyectos reales en skills, agentes o ejemplos.
4. No agregues casos de una herramienta puntual dentro de las skills: van en los perfiles que genera el setup (`.qa/integrations/`).
