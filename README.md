# @platino/core (JS)

Puerto JavaScript de `platino_core.guards` + `platino_core.bounds` para workers
(Cloudflare, ESM) y backends Node/TS.

- **Fuente de verdad:** `alexisromtz-lab/platino-labs` → `platino_core/guards.py`, `platino_core/bounds.py` (v0.1.3).
- **Conformidad:** `vectores/platino_core_js_vectores.json` se genera ejecutando
  el núcleo Python con `platino-labs/tools/exportar_vectores_core_js.py`; este
  paquete no es una implementación libre.
- **Cero dependencias**, ESM puro, compatible con Workers y Node >= 20.

## Uso

```js
import { Regla, CompositeGuard, Peticion, tolDeEntero, reglaCercaDe, GuardKind } from "@platino/core";

const noNegativo = new Regla({
  nombre: "STOCK:NO_NEGATIVO",
  kind: GuardKind.LOCAL,
  predicado: (p) => p.cand.payload.cantidad >= 0,
});

const guarda = new CompositeGuard({ nombre: "STOCK", reglas: [noNegativo] });
const r = guarda.evaluar(new Peticion({ cand: { payload: { cantidad: 3 } } }));
```

## Pruebas

```bash
npm test   # node --test, escribe /tmp/junit.xml
```
