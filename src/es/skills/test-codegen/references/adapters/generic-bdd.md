# Adapter — BDD genérico

Para cucumber-js, cucumber-jvm, webdriverio, detox, cypress-cucumber u otro runner con steps.

1. Copia la estructura real del repo (globs de steps, paquetes, tsconfig).
2. Un set de steps por dominio, no un archivo por escenario.
3. Steps delgados; page / screen objects con la lógica.
4. World / context para el estado del escenario, no variables globales.
5. Los tags del feature son el filtro del runner.
6. Detox: matchers de Detox y sincronización con `waitFor`; no copies patrones de Playwright.

Si no encuentras la convención en 2–3 archivos de ejemplo, pregunta antes de inventar un layout nuevo.
