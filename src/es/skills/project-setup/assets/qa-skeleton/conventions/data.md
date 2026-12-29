# Datos

Política de datos del equipo. Es una decisión de cada proyecto: completar en el setup.

| Necesito | Cómo se obtiene acá | Ruta / comando | Decisión |
|---|---|---|---|
| Usuario por rol | TODO | TODO | |
| Entidad de negocio | TODO | TODO | |
| Estado intermedio | TODO | TODO | |
| Datos por ambiente | TODO | TODO | |
| Limpieza | TODO | TODO | |

Prohibido: usuarios de producción, seeds manuales no documentados.

## Ejemplo de política (no es un default: adaptarla o descartarla)

Un equipo decidió esto para un producto con varios ambientes compartidos:

- Lo que se puede obtener en runtime (leer de la pantalla o de la respuesta, calcular relaciones) se obtiene en runtime; no depender de literales del seed.
- No se agregan hooks que escriban datos en la base para preparar un test.
- Todo test corre en todos los ambientes, sin tag ni skip por ambiente; los datos pueden diferir por ambiente (un archivo de datos por ambiente).
- Si a un ambiente le falta un dato, el test queda rojo con una nota: no se adapta el escenario ni se esconde.
