# Convenciones de la casa

Reglas de codegen que hoy son ciertas en *este* repo. Las decide el equipo en el setup y se pueden cambiar en cualquier momento: cada cambio deja su entrada en `.qa/DECISIONS.md`.

`test-codegen`, `test-review` y `test-diagnose` leen estos archivos después del adapter genérico. Si hay conflicto, gana lo que esté acá.

- Un ejemplo real (ruta + fragmento) vale más que un manifiesto.
- Solo el estado vigente. El porqué de cada regla va en DECISIONS.md (citar `D-NNN`).
- Sin secretos. No copies el adapter del framework: apunta a lo que este repo hace distinto.
- Un archivo en `TODO` no es mandatorio: el implementor lo informa en su enfoque y sigue con el adapter.
