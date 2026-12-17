// conformidad.mjs — ejecuta los vectores generados por el núcleo Python contra
// este puerto (o contra cualquier API con la misma superficie).
// Devuelve { total, fallos: [{ id, campo, esperado, obtenido }] }.

const DECODIFICAR = (v) => (v === "nan" ? NaN : v === "inf" ? Infinity : v === "-inf" ? -Infinity : v);

function decodificarSpec(spec, Tolerancia) {
  if (spec === null || spec === undefined) return null;
  if (typeof spec === "object" && Object.prototype.hasOwnProperty.call(spec, "entero")) {
    return Tolerancia.deEntero(spec.entero);
  }
  const campos = {};
  for (const [k, v] of Object.entries(spec)) campos[k] = DECODIFICAR(v);
  return new Tolerancia(campos);
}

const PREDICADOS = {
  true: () => true,
  false: () => false,
  truthy: () => 1,
  raise: () => {
    throw new Error("falla a propósito");
  },
};

export function correrConformidad(doc, api) {
  const fallos = [];
  const push = (id, campo, esperado, obtenido) =>
    fallos.push({ id, campo, esperado, obtenido });

  const crearRegla = (e) => {
    let pred = e.predicado;
    if (typeof pred === "string") pred = Object.prototype.hasOwnProperty.call(PREDICADOS, pred) ? PREDICADOS[pred] : null;
    return new api.Regla({
      nombre: e.nombre,
      kind: e.kind,
      predicado: pred,
      esForma: e.es_forma ?? false,
    });
  };

  const estado = (valor) => ({ prov: { kind: "T", idn: 1, source: 0 }, payload: { valor } });
  const pet = (cand = 0, prev = null, tol = null) =>
    new api.Peticion({
      texto: "{}",
      cand: estado(cand),
      prev: prev === null || prev === undefined ? null : estado(prev),
      clase: "VECTOR",
      tol,
    });

  const compararResultado = (id, r, esperado, camposExtra = {}) => {
    const ok = api.esOk(r);
    if (ok !== esperado.ok) {
      push(id, "ok", esperado.ok, ok);
      return;
    }
    if (!ok) {
      const v = api.violacionDe(r);
      if (Object.prototype.hasOwnProperty.call(esperado, "causa") && v.causa !== esperado.causa) {
        push(id, "causa", esperado.causa, v.causa);
      }
      if (Object.prototype.hasOwnProperty.call(esperado, "kind") && v.kind !== esperado.kind) {
        push(id, "kind", esperado.kind, v.kind);
      }
      if (Object.prototype.hasOwnProperty.call(esperado, "es_forma") && v.esForma !== esperado.es_forma) {
        push(id, "es_forma", esperado.es_forma, v.esForma);
      }
    }
    for (const [k, val] of Object.entries(camposExtra)) {
      if (Object.prototype.hasOwnProperty.call(esperado, k) && val !== esperado[k]) {
        push(id, k, esperado[k], val);
      }
    }
  };

  const compararTol = (id, t, esperado) => {
    for (const k of ["tol", "bits", "escala", "base", "exacta", "firma", "universo"]) {
      if (Object.prototype.hasOwnProperty.call(esperado, k) && t[k] !== esperado[k]) {
        push(id, k, esperado[k], t[k]);
      }
    }
  };

  const probarConstruccion = (id, esperado, fn) => {
    if (Object.prototype.hasOwnProperty.call(esperado, "construccion_error")) {
      let lanzado = null;
      try {
        fn();
      } catch (e) {
        lanzado = e.message;
      }
      if (lanzado !== esperado.construccion_error) {
        push(id, "construccion_error", esperado.construccion_error, lanzado);
      }
      return null;
    }
    try {
      return fn();
    } catch (e) {
      push(id, "construccion", "sin error", e.message);
      return null;
    }
  };

  for (const caso of doc.casos) {
    const { id, tipo, entrada: e, esperado } = caso;
    try {
      if (tipo === "tol_de_entero") {
        let t = null;
        let error = null;
        try {
          t = api.Tolerancia.deEntero(e.n);
        } catch (exc) {
          error = exc.message;
        }
        if (esperado.ok === false) {
          if (error !== esperado.causa) push(id, "causa", esperado.causa, error);
        } else if (error !== null) {
          push(id, "construccion", "sin error", error);
        } else {
          compararTol(id, t, esperado);
        }
      } else if (tipo === "tolerancia") {
        const t = probarConstruccion(id, esperado, () => decodificarSpec(e.spec, api.Tolerancia));
        if (t && esperado.ok) compararTol(id, t, esperado);
      } else if (tipo === "regla") {
        const r = probarConstruccion(id, esperado, () => crearRegla(e));
        if (r) compararResultado(id, r.evaluar(pet()), esperado);
      } else if (tipo === "composite") {
        const reglas = Array.isArray(e.reglas)
          ? e.reglas.map((x) => (x && typeof x === "object" && "nombre" in x ? crearRegla(x) : x))
          : e.reglas;
        const cg = probarConstruccion(
          id,
          esperado,
          () => new api.CompositeGuard({ reglas, nombre: e.nombre ?? "G", esNaive: e.es_naive ?? false })
        );
        if (cg) {
          const r = cg.evaluar(pet());
          compararResultado(id, r, esperado, {
            kind_compuesto: cg.kind,
            len: cg.length,
            es_naive: cg.esNaive,
          });
        }
      } else if (tipo === "composite_vacia") {
        const cg = api.CompositeGuard.vacia();
        const r = cg.evaluar(pet());
        compararResultado(id, r, esperado, {
          kind_compuesto: cg.kind,
          len: cg.length,
          es_naive: cg.esNaive,
          nombre: cg.nombre,
        });
      } else if (tipo === "regla_tol") {
        const tol = decodificarSpec(e.tol, api.Tolerancia);
        const valor = (s) => Number(s.payload.valor);
        const regla =
          e.operador === "cerca"
            ? api.reglaCercaDe(e.nombre, valor, { relativa: e.relativa })
            : api.reglaExacta(e.nombre, valor);
        const r = regla.evaluar(pet(DECODIFICAR(e.cand), e.prev === null ? null : DECODIFICAR(e.prev), tol));
        compararResultado(id, r, esperado, { kind_regla: regla.kind });
      } else {
        push(id, "tipo", "conocido", tipo);
      }
    } catch (err) {
      push(id, "excepcion", "sin excepción", err.message);
    }
  }

  return { total: doc.casos.length, fallos };
}
