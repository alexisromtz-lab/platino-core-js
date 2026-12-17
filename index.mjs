// @platino/core — puerto JS de platino_core.guards + platino_core.bounds (v0.1.3)
// FUENTE DE VERDAD: alexisromtz-lab/platino-labs — platino_core/guards.py, platino_core/bounds.py
// CONFORMIDAD: vectores/platino_core_js_vectores.json, generados por
// platino-labs/tools/exportar_vectores_core_js.py ejecutando el núcleo Python.
// Este archivo no es una implementación libre: es el puerto que los vectores obligan.

export const PRECISION_BITS = 53;
export const U_MACH = 2 ** -PRECISION_BITS;
export const RADIX = 2;
export const MOTOR = "python3.12·stdlib·float64";
export const UNIVERSO =
  `UNIVERSO DECLARADO: precision=${PRECISION_BITS} bits | u_mach=${U_MACH} | radix=${RADIX} ` +
  `| objeto=round-to-nearest-even | analizador=dirigido-hacia-fuera(nextafter) ` +
  `| subnormales=True | motor=${MOTOR}`;

export const GuardKind = Object.freeze({ LOCAL: "LOCAL", RELATIONAL: "RELATIONAL" });

function fmtG17(x) {
  if (x === 0) return "0";
  if (!Number.isFinite(x)) return String(x);
  const neg = x < 0;
  const a = Math.abs(x);
  const s = a.toPrecision(17);
  let body;
  if (s.includes("e")) {
    const [mant, exp] = s.split("e");
    const m = mant.includes(".") ? mant.replace(/0+$/, "").replace(/\.$/, "") : mant;
    const sign = exp[0] === "-" ? "-" : "+";
    const num = exp.replace(/^[+-]/, "").padStart(2, "0");
    body = `${m}e${sign}${num}`;
  } else {
    body = s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
  }
  return (neg ? "-" : "") + body;
}

export class GuardViolation {
  constructor(causa, kind = GuardKind.LOCAL, esForma = false) {
    if (typeof causa !== "string" || !causa) throw new Error("GV:causa");
    if (kind !== GuardKind.LOCAL && kind !== GuardKind.RELATIONAL) throw new Error("GV:kind");
    if (typeof esForma !== "boolean") throw new Error("GV:es_forma");
    this.causa = causa;
    this.kind = kind;
    this.esForma = esForma;
    Object.freeze(this);
  }
}

export class Ok {
  constructor(estado) {
    if (estado === null || estado === undefined) throw new Error("OK:estado");
    this.estado = estado;
    Object.freeze(this);
  }
}

export class Err {
  constructor(violacion) {
    if (!(violacion instanceof GuardViolation)) throw new Error("ERR:violacion");
    this.violacion = violacion;
    Object.freeze(this);
  }
}

export function esOk(r) {
  return r instanceof Ok;
}

export function esErr(r) {
  return r instanceof Err;
}

export function causaDe(r) {
  return r instanceof Ok ? "" : r.violacion.causa;
}

export function estadoDe(r) {
  return r instanceof Ok ? r.estado : null;
}

export function violacionDe(r) {
  return r instanceof Ok ? null : r.violacion;
}

class CausaTipada extends Error {
  constructor(causa) {
    super(causa);
    this.causa = causa;
  }
}

export class Tolerancia {
  constructor({ tol, bits, escala, base, exacta, firma, universo }) {
    for (const v of [tol, escala, base]) {
      if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("TOL:NO_FINITA");
    }
    if (tol < 0 || escala < 0) throw new Error("TOL:NEGATIVA");
    if (typeof bits !== "number" || !Number.isInteger(bits)) throw new Error("TOL:BITS_FUERA_DE_RANGO");
    if (bits < 0 || bits > PRECISION_BITS) throw new Error("TOL:BITS_FUERA_DE_RANGO");
    if (base !== U_MACH) throw new Error("TOL:UNIVERSO_AJENO");
    if (typeof exacta !== "boolean" || exacta !== (tol === 0)) throw new Error("TOL:ROTULO_MIENTE");
    if (typeof firma !== "string" || !firma) throw new Error("TOL:FIRMA");
    if (typeof universo !== "string" || !universo) throw new Error("TOL:UNIVERSO");
    this.tol = tol;
    this.bits = bits;
    this.escala = escala;
    this.base = base;
    this.exacta = exacta;
    this.firma = firma;
    this.universo = universo;
    Object.freeze(this);
  }

  static deEntero(n) {
    if (typeof n !== "number" || !Number.isInteger(n)) throw new Error("TOL:ENTERO_FUERA_DE_VENTANA");
    if (!Number.isFinite(n) || Math.abs(n) > 2 ** PRECISION_BITS) {
      throw new Error("TOL:ENTERO_FUERA_DE_VENTANA");
    }
    const firma = `ENTERO n=${n} ventana=${2 ** PRECISION_BITS} exacta=True u=${fmtG17(U_MACH)} motor=${MOTOR}`;
    return new Tolerancia({
      tol: 0.0,
      bits: PRECISION_BITS,
      escala: Math.abs(n),
      base: U_MACH,
      exacta: true,
      firma,
      universo: UNIVERSO,
    });
  }
}

export function tolDeEntero(n) {
  return Tolerancia.deEntero(n);
}

export class Peticion {
  constructor({ texto = "", cand, prev = null, clase = "", tol = null } = {}) {
    if (typeof texto !== "string") throw new Error("PET:texto");
    if (cand === null || cand === undefined) throw new Error("PET:cand");
    if (prev !== null && prev !== undefined && typeof prev !== "object") throw new Error("PET:prev");
    if (typeof clase !== "string") throw new Error("PET:clase");
    if (tol !== null && tol !== undefined && !(tol instanceof Tolerancia)) throw new Error("PET:tol");
    this.texto = texto;
    this.cand = cand;
    this.prev = prev ?? null;
    this.clase = clase;
    this.tol = tol ?? null;
    Object.freeze(this);
  }
}

export class Regla {
  constructor({ nombre, kind, predicado, esForma = false }) {
    if (typeof nombre !== "string" || !nombre) throw new Error("RG:nombre");
    if (kind !== GuardKind.LOCAL && kind !== GuardKind.RELATIONAL) throw new Error("RG:kind");
    if (typeof predicado !== "function") throw new Error("RG:predicado");
    if (typeof esForma !== "boolean") throw new Error("RG:es_forma");
    this.nombre = nombre;
    this.kind = kind;
    this.predicado = predicado;
    this.esForma = esForma;
    Object.freeze(this);
  }

  evaluar(p) {
    let verde;
    try {
      verde = this.predicado(p);
    } catch (exc) {
      if (exc instanceof CausaTipada) {
        return new Err(new GuardViolation(exc.causa, this.kind, this.esForma));
      }
      return new Err(new GuardViolation(`${this.nombre}:EXC`, this.kind, this.esForma));
    }
    if (verde === true) return new Ok(p.cand);
    return new Err(new GuardViolation(this.nombre, this.kind, this.esForma));
  }
}

export class CompositeGuard {
  constructor({ reglas = [], nombre = "G", esNaive = false } = {}) {
    if (typeof nombre !== "string" || !nombre) throw new Error("CG:nombre");
    if (!Array.isArray(reglas)) throw new Error("CG:reglas");
    for (const r of reglas) {
      if (!r || typeof r.evaluar !== "function") throw new Error("CG:regla_sin_evaluar");
    }
    if (typeof esNaive !== "boolean") throw new Error("CG:es_naive");
    this.reglas = Object.freeze([...reglas]);
    this.nombre = nombre;
    this.esNaive = esNaive;
    Object.freeze(this);
  }

  static vacia(nombre = "G_naive") {
    return new CompositeGuard({ reglas: [], nombre, esNaive: true });
  }

  get kind() {
    for (const r of this.reglas) {
      if (r.kind === GuardKind.RELATIONAL) return GuardKind.RELATIONAL;
    }
    return GuardKind.LOCAL;
  }

  get length() {
    return this.reglas.length;
  }

  evaluar(p) {
    for (const r of this.reglas) {
      const res = r.evaluar(p);
      if (res instanceof Err) return res;
    }
    return new Ok(p.cand);
  }
}

export function reglaCercaDe(nombre, valor, { relativa = false } = {}) {
  if (typeof nombre !== "string" || !nombre) throw new Error("RG:nombre");
  if (typeof valor !== "function") throw new Error("RG:valor");

  const _pred = (p) => {
    const t = p.tol;
    if (t === null || t === undefined) throw new CausaTipada(`${nombre}:SIN_COTA`);
    if (t.bits === 0) throw new CausaTipada(`${nombre}:SIN_DIGITOS`);
    const a = Number(valor(p.cand));
    const b = p.prev !== null && p.prev !== undefined ? Number(valor(p.prev)) : a;
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new CausaTipada(`${nombre}:NO_COMPARABLE`);
    const umbral = relativa ? t.tol * Math.max(Math.abs(a), Math.abs(b)) : t.tol;
    if (Math.abs(a - b) <= umbral) return true;
    throw new CausaTipada(`${nombre}:TOL_EXCEDIDA firma[${t.firma}]`);
  };

  return new Regla({ nombre, kind: GuardKind.RELATIONAL, predicado: _pred });
}

export function reglaExacta(nombre, valor) {
  if (typeof nombre !== "string" || !nombre) throw new Error("RG:nombre");
  if (typeof valor !== "function") throw new Error("RG:valor");

  const _pred = (p) => {
    const t = p.tol;
    if (t === null || t === undefined) throw new CausaTipada(`${nombre}:SIN_COTA`);
    if (!t.exacta) throw new CausaTipada(`${nombre}:TOL_NO_EXACTA`);
    const a = Number(valor(p.cand));
    const b = p.prev !== null && p.prev !== undefined ? Number(valor(p.prev)) : a;
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new CausaTipada(`${nombre}:NO_COMPARABLE`);
    if (a === b) return true;
    throw new CausaTipada(`${nombre}:NO_EXACTO firma[${t.firma}]`);
  };

  return new Regla({ nombre, kind: GuardKind.RELATIONAL, predicado: _pred });
}
