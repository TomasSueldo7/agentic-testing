# Fuentes: wiki y diseño

Usa solo las fuentes que CONFIG → Fuentes declara en uso. Una fuente no declarada no se busca, aunque haya un MCP conectado.

## Wiki (Confluence, Notion, …)

La documentación funcional vive a nivel **épica / padre**, no por issue. Buscar por palabras del issue puntual da resultados irrelevantes.

1. **Resolver el padre** del issue (ver `tracker-adapters.md`). Si el issue es una épica, usarlo directamente.
2. **Reusar antes de buscar:** si `.qa/<dominio>/INDEX.md` → "Documentación de referencia" ya tiene páginas para esa épica, leerlas por ID.
3. **Buscar** (si no hay registradas), en este orden:
   - Links remotos del padre que apunten a la wiki.
   - Búsqueda por la key del padre y por términos cortos y distintivos de su título.
4. **Ambigüedad:** si hay más de un resultado plausible, mostrar título + espacio + link y preguntar cuál corresponde. No asumir el primero.
5. **Registrar** épica, fuente, título e ID en "Documentación de referencia" del índice del dominio, para que el próximo issue de esa épica no repita la búsqueda.
6. Marcar en el análisis lo que salga de ahí como `[prd]`.

## Diseño (Figma u otro)

### Con MCP activo (CONFIG → Diseño: MCP)

1. Del link de diseño del issue o de la wiki, extraer el archivo y el frame (en Figma: `fileKey` y `node-id`, cambiando `-` por `:` en el node).
2. Leer la captura del frame y, si hace falta, sus metadatos (textos, estados, variantes).
3. Leer solo los frames que el issue toca. No recorrer el archivo entero.
4. Marcar lo extraído como `[diseño]`.
5. Registrar archivo y frame en "Documentación de referencia" del dominio.

Si el MCP responde con un error de permisos o de asiento, no insistas: pasa al modo capturas y avisa que la configuración de CONFIG no coincide con el acceso real (es una decisión a revisar).

### Con capturas (CONFIG → Diseño: capturas)

1. Pedir las capturas de los frames relevantes (rutas de archivo local).
2. Leerlas.
3. Marcar como `[diseño-captura]`.

### En todos los casos

- Look & Feel (colores, espaciados, "igual al diseño") no genera escenarios: el diseño se usa para entender flujo, estados, textos y validaciones.
- Sin diseño, anotarlo en Ambigüedades. No bloquear salvo que el alcance sea imposible de determinar.
