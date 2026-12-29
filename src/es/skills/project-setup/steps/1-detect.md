# Paso 1 — Detectar

Responsabilidad única: entender el repo y el entorno sin preguntar lo que se puede ver. No escribe archivos.

## 1a — Herramienta de IA y persona responsable

- `<ai-dir>`: `.claude/` o `.cursor/` (ver SKILL.md).
- Instalación del paquete: `plugin`, `copia` o `ambas` (ver SKILL.md).
- Persona que decide en esta sesión: `git config user.name` (y email solo para mostrarlo). Si no hay, pregúntalo. Confírmalo: va a firmar las decisiones del setup.

## 1b — Frameworks y superficies

| Señal | Framework |
|---|---|
| `playwright.config.ts` / `.js` | playwright-ts / playwright-js |
| `cypress.config.*` | cypress (con `@badeball/cypress-cucumber-preprocessor` o similar → cypress-cucumber) |
| `.maestro/` o flows `.yaml` con `appId:` | maestro |
| `behave.ini`, o `features/` + `steps/` en Python | behave |
| `pytest.ini` / `conftest.py` + `pytest-bdd` | pytest-bdd |
| `@cucumber/cucumber` en `package.json` | cucumber-js |
| `io.cucumber` en `pom.xml` / `build.gradle` | cucumber-jvm |
| `wdio.conf.*` | webdriverio |
| `detox` en `package.json` | detox |
| Nada | gherkin-only |

Registra la versión si está en `package.json`, `pyproject.toml` o equivalente.

Si hay config de Playwright **y** `@cucumber/cucumber`, revisa cuál corre el script de tests. Playwright puede ser solo el driver (`cucumber-js` + `chromium.launch` o `_electron.launch` en los archivos de soporte): entonces el framework es `cucumber-js` y los proyectos de navegador de la config de Playwright no aplican. `_electron` indica una app de escritorio.

Un repo puede tener varias superficies (ej. UI mobile con Maestro y API con Playwright). Detecta cada una por separado: van a ser filas distintas de "Layout de tests".

## 1c — Estructura existente

Por superficie, mapea lo que ya existe (ruta o "no encontrado"):

```
features:      .feature automatizables
manual:        .feature manuales
specs / flows: código de test
pages:         page / screen objects o módulos de locators
fixtures:      datos y fixtures
helpers:       helpers y clientes HTTP
```

Lee 1–2 archivos representativos de cada tipo para inferir, sin preguntar: sufijos, nombres de clase, cómo se escriben los IDs de escenario en los tests, patrón de selectores, patrón de datos, tags en uso, si hay esperas fijas.

## 1d — Runner, ambientes y reportes

- Scripts de `package.json`, `Makefile`, `tox.ini`, etc. → comandos para correr cada superficie y si filtran por tag.
- `.env.example`, configs por ambiente → nombres de ambientes y variables (nunca valores).
- Carpetas de reportes existentes.

## 1e — Tracker y fuentes

- Pistas en el repo: plantillas en `.github/`, menciones a Jira/Linear/Azure en README, prefijos de ticket en los commits (`git log --oneline -50`).
- Herramientas conectadas en esta sesión: lista los servers MCP disponibles y sus tools (tracker, wiki, diseño, test manager). Anota los nombres exactos: el Paso 3 los usa para los agentes.
- **Drivers de dispositivos:** servers MCP conectados que manejen un navegador, un emulador o un dispositivo; `.mcp.json` / `.cursor/mcp.json` del repo; CLIs instaladas (`maestro`, `appium`, `adb`, `xcrun`). Lista los dispositivos conectados (`adb devices`, `xcrun simctl list devices booted`) sin elegir ninguno.
- **Test manager:** server MCP, CLI, variables en `.env.example`, reporters en la config del runner, claves de casos en los `.feature` o en el código.

## 1f — Estado de `.qa/`

- ¿Existe `.qa/`? ¿`CONFIG.md`, `DECISIONS.md`, `INDEX.md`?
- ¿Hay un layout viejo (ej. `.qa/domains/*.md`, `.qa/PLANS-INDEX.md`, `.qa/plans/`)? Si lo hay, anótalo: el Paso 3 propone la migración (ver "Migración" en `steps/3-generate.md`).
- ¿`.qa/.tmp/` está en `.gitignore`?

## 1g — Propuesta del instalador

Si existe `.qa/SETUP-PROPOSAL.md`, léelo ahora. Es un pre-estudio que dejó quien instaló el paquete: hechos detectados con su evidencia, una propuesta por bloque del Paso 2 y los conflictos que el equipo debe resolver. Sus hechos son detección a confirmar en el reporte; sus propuestas son opciones del Paso 2. **Nada de eso es una decisión** hasta que la persona lo confirma. No vuelvas a escanear lo que ya prueba con una ruta o un commit; verifica solo lo que pudo cambiar.

## 1h — Reporte

Muestra un resumen antes de preguntar nada:

```
Detección — paso 1
Herramienta de IA: .claude · paquete {{VERSION}} como plugin | copia
Responsable de las decisiones: <nombre>

Superficies:
  UI mobile — maestro 2.x — flows en mobile/.maestro/flows/, features en mobile/features/
  API       — playwright-ts 1.5x — specs en api/tests/, features en api/features/
Runner: npm run mobile:test (filtra por tag), npm run api:test:<env>
Ambientes: local, test (TEST_ENV)
Tracker: Jira (prefijo probable PROJ, por commits) — MCP Atlassian conectado
Fuentes conectadas: Confluence (sí), Figma (no)
Dispositivos: Playwright MCP conectado; maestro instalado sin MCP; 1 emulador activo
Test manager: claves de casos en los tags (@TC-120); sin MCP ni CLI
.qa/: no existe | existe con layout viejo | existe

Inferido de archivos:
  IDs de escenario en el título del test ("RU-01 — …")
  Selectores por id nativo
  Sin esperas fijas

No pude detectar: <lista>
```

Pide confirmación del reporte (o correcciones) antes del Paso 2.
