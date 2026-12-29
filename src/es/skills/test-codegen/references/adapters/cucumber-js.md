# Adapter — cucumber-js (Playwright como driver: web o Electron)

Para repos donde `@cucumber/cucumber` ejecuta los `.feature` y Playwright solo maneja la app (`chromium.launch`, una `page` compartida, o `_electron.launch` para una app de escritorio). Si el repo ejecuta archivos `.spec` con el runner de Playwright, usa `playwright.md`.

## Dónde va cada cosa

Usa las rutas de CONFIG. Si están en `TODO`, lee la config del runner (`cucumber.config.js`, `cucumber.js`, `cucumber.mjs`):

- `paths` → de dónde se cargan los `.feature`. Si las rutas están fijas en la config, una ruta en la línea de comandos no acota la corrida: filtra por tag.
- `require` / `import` → de dónde se cargan steps y archivos de soporte. Un archivo nuevo fuera de esos globs nunca corre.
- Steps: un archivo por dominio o área, con el patrón de nombre que ya usa el repo. No un archivo por escenario.
- Page / screen objects: la carpeta que usa el repo. Los locators y los textos esperados viven ahí.
- Hooks, launcher, entorno y usuarios: `support/` (o equivalente). No crees un segundo launcher.

## Reglas

- **Una definición por frase de step en todo el repo.** cucumber-js falla con "ambiguous step" si dos definiciones coinciden. Antes de agregar un step, haz grep de su texto y su expresión en la carpeta de steps y reutiliza la frase existente si el significado es el mismo.
- Cucumber expressions (`{string}`, `{int}`), salvo que el repo use expresiones regulares.
- Steps finos: crean el page object y llaman uno o dos de sus métodos. Sin locators en los steps.
- Estado del escenario: sigue lo que hace el repo (World `this` o globales como `global.page`). No mezcles ambos en un archivo. Las arrow functions no reciben `this`: si el repo usa el World, escribe `async function () {}`.
- Un `Then` usa aserciones web-first (`await expect(locator).toBeVisible()`, `toHaveText`, `toBeEnabled`): reintentan. Nunca `if (await locator.isVisible())` seguido de una aserción para un `Then`.
- Timeouts: el default sale de `setDefaultTimeout`. Un `{ timeout: N }` por step solo para un step que espera algo que se sabe lento (arranque de la app, proceso de backend), y el handoff dice por qué.
- Setup en `Before` o en el `Given`; limpieza en `After`. Hooks con tag (`Before({ tags: '@x' })`) para setup que solo necesitan algunos escenarios.
- **Independencia:** un escenario nunca depende del estado que dejó el anterior. Si la app se lanza una vez (`BeforeAll`), el `Given` de cada escenario (o un hook `Before`) lleva la app a su estado inicial conocido: cerrar diálogos abiertos, cerrar o iniciar sesión, ir a la pantalla de inicio. Si no es posible, repórtalo en el enfoque: no encadenes escenarios.
- El ID del escenario es un tag del escenario, para que el runner pueda filtrar por él.
- No dejes `failFast`, `paths` acotados ni `tags` fijos en la config compartida.

## Electron (Playwright `_electron`)

- La app se lanza con `_electron.launch({ executablePath, args })` y la ventana es `electronApp.firstWindow()`. No hay `baseURL` ni proyectos de navegador: los proyectos de navegador y dispositivo de un `playwright.config.*` no aplican a las corridas de cucumber.
- Ventanas nuevas: `electronApp.waitForEvent('window')`. Los diálogos nativos del sistema operativo (selectores de archivo, cuadros de mensaje) no están en el DOM: stúbealos en el proceso principal (`electronApp.evaluate(({ dialog }) => …)`) solo si el repo ya lo hace; si no, el escenario es `@possible-auto` con una nota.
- Sin red: `page.context().setOffline(true)`, y restáurala siempre en `After`.
- Reiniciar la app dentro de un escenario pasa por el helper del repo (cerrar + lanzar) y debe dejar una ventana viva para el escenario siguiente.
- Los canvas embebidos (motores de juego, WebGL, Unity) no se pueden inspeccionar por el DOM. No automatices interacciones dentro de ellos con coordenadas ni con capturas comparadas contra una referencia grabada por la misma corrida. Si un step depende de uno, es `@manual` (CONFIG → "Superficies que el framework no puede manejar").

## Comando típico

```
npx cucumber-js --config cucumber.config.js --tags "@AB-01"
```

Usa el script del repo si reenvía argumentos. Encierra la expresión de tags entre comillas dobles: las simples no funcionan en las shells de Windows.
