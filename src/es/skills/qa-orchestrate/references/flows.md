# Flujos alternativos — qa-orchestrate

Ninguno de estos flujos es una fase del pipeline. Se entra solo por pedido explícito de la persona o por una falla observada.

---

## 1. Mantenimiento (una falla puntual)

```
falla observada
  → DIAGNOSE        (qa-diagnostic + test-diagnose)
  → GATE_DIAGNOSE   (la persona elige clase y acción)
  → HEAL            (qa-implementor + test-codegen modo heal) — solo si la acción es heal de defecto-test
  → GATE_HEAL
  → REVIEW_HEAL     (opcional, qa-reviewer del parche)
```

Otras salidas de GATE_DIAGNOSE:

- `defecto-sistema` → la persona decide si se abre un bug. Los tests quedan rojos a propósito.
- `defecto-escenario` → vuelve a EXPLORE_PLAN (o a ANALYSIS si el AC está mal). Nadie parchea el Then en silencio. Si no hay `analysis.md` del ID, la fuente es el plan + los `.feature`.
- `infra` → no hay código que tocar.

### GATE_DIAGNOSE

```
Diagnóstico en .qa/.tmp/<ID>/handoff-diagnose.md
Clase propuesta: defecto-sistema | defecto-escenario | defecto-test | infra | indefinido
Evidencia: <comando + extracto>
Acción sugerida: abrir-bug | corregir-escenario | heal-test | no-hacer-nada | decidir-persona
¿Confirmas la clase y la acción? Sin esto no se toca código ni Gherkin.
```

### GATE_HEAL

```
Parche de test en <paths>
¿Se tocó el .feature?: no (tiene que ser no, salvo un defecto-escenario aprobado aparte)
¿Apruebas el heal? ¿Quieres review del parche?
```

---

## 2. Regresión / fallas en lote

Para una corrida con varias fallas. Evita diagnosticar test por test y evita el heal masivo a ciegas.

```
corrida con N fallas (reporte JUnit, JSON del runner, log)
  → DIAGNOSE en modo lote (qa-diagnostic, TAREA: diagnose-batch)
      agrupa las fallas por causa probable, reproduce un representante por grupo
  → GATE_DIAGNOSE por grupo
      la persona confirma clase y acción de cada grupo
  → por cada grupo aprobado:
      defecto-test      → HEAL del grupo (un solo despacho por grupo)
      defecto-escenario → EXPLORE_PLAN de los IDs del grupo
      defecto-sistema   → bug (opcional: DOCUMENT)
      infra             → nada; se repite la corrida cuando el entorno esté bien
```

Reglas:

- Un grupo = una causa. Si dos tests fallan con el mismo mensaje por razones distintas, son dos grupos.
- La agrupación es **preliminar** hasta que la persona la confirma. Si la causa no es clara, el grupo es `indefinido`.
- Si casi todo falla al mismo tiempo y con el mismo síntoma de entorno (app que no levanta, dispositivo bloqueado, VPN caída), es un grupo `infra`: no se diagnostica test por test.
- El heal se despacha por grupo, con la lista de IDs y el parche aprobado. No mezcles grupos en un despacho.
- Si se pidió una comparación con la corrida anterior, partir de los grupos de esa corrida y revalidarlos (quitar IDs que ahora pasan).

### GATE_DIAGNOSE (lote)

```
Corrida: <origen> — pasan X / fallan Y / omitidos Z
Grupos propuestos (preliminares):
| Grupo | Clase | Causa en una línea | Tests | Acción sugerida |
|---|---|---|---|---|
| G1 | defecto-test | Locator de X cambió | RU-01, RU-04 | heal-test |
| G2 | indefinido | ... | ... | decidir-persona |
¿Confirmas los grupos, las clases y las acciones? Puedes aprobar por grupo.
```

---

## 3. Plan de ataque (solo a pedido)

No es lo normal. El pipeline trabaja issue por issue. El plan de ataque existe para cuando la persona quiere encarar una épica entera (muchas historias juntas) y lo pide explícitamente.

```
"arma un plan de ataque de la épica X"
  → EXPLORE_ATTACK (qa-explorer + test-planning, referencia attack-plan.md)
  → GATE_ATTACK    (la persona aprueba lotes, orden y dependencias)
  → cada lote entra al pipeline normal (analysis → plan → codegen → review)
```

El plan de ataque **no contiene escenarios**: agrupa historias en lotes que comparten pantalla y datos, define orden y dependencias, y lleva el seguimiento. Detalle en `test-planning/references/attack-plan.md`.

La tabla de Seguimiento de `attack-plan.md` la actualizas tú (coordinador) al cerrar cada gate de cada lote, igual que DECISIONS.md.

### GATE_ATTACK

```
Plan de ataque en .qa/<dominio>/attack-plan.md
Lotes: N (historias por lote)
Orden propuesto y por qué: ...
Dudas que bloquean algún lote: ...
¿Apruebas los lotes y el orden? ¿Arrancamos por el lote 1?
```

---

## 4. Documentación externa (opcional)

Documentar análisis, escenarios, resultados de corrida o bugs en un tracker, test manager, wiki o archivo. Lo decide el equipo (CONFIG → "Documentación externa") o la persona en el momento.

```
oferta en un gate, o pedido de la persona
  → DOCUMENT preview (qa-documenter, TAREA: document-preview)
      arma el payload exacto por destino, sin escribir nada
  → GATE_DOCUMENT    (la persona ve el payload y aprueba destino por destino)
  → DOCUMENT run     (qa-documenter, TAREA: document-run, solo lo aprobado)
```

### GATE_DOCUMENT

```
Destino: <tracker/test manager/wiki/archivo> — <acción: comentario | subtarea | caso de prueba | página | archivo>
Dónde: <issue padre, proyecto, carpeta>
Payload: <resumen o completo>
Asignado a: <persona de la sesión, si aplica>
¿Lo escribo? (sí / no / cambia X)
```

Nunca escribas con un payload distinto del aprobado. Si la persona pide cambios, vuelve a preview.

---

## 5. Ejecución manual a pedido

La misma fase EXECUTE del pipeline, sin pasar por análisis ni plan. Sirve para una regresión manual, para verificar un fix o para probar un escenario suelto.

```
"corre la regresión manual de checkout" · "ejecuta AB-01 en el emulador"
  → resolver los IDs         (coordinador, por grep)
  → EXECUTE                  (qa-tester, TAREA: execute)
  → GATE_EXECUTION
  → DOCUMENT                 (opcional: reportar la ejecución)
```

Cómo resolver los IDs:

- **Regresión manual de un plan:** las filas del plan con vía `manual-agente` y `manual-persona`.
- **IDs sueltos:** los que dijo la persona, aunque estén automatizados. Es una ejecución extra: no cambia la vía.
- **"Verifica el bug X":** los escenarios que citan ese bug en el informe o en el tracker.

Antes de despachar, muestra en una línea cuántos escenarios son, en qué ambiente y en qué dispositivo. Si son más de 15, propone partirlos en tandas: cada tanda es un informe.

Solo se ejecutan escenarios aprobados. Si la persona describe algo que no está en ningún `.feature`, ofrece agregarlo al plan primero.
