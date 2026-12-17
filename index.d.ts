export const PRECISION_BITS: 53;
export const U_MACH: number;
export const RADIX: 2;
export const MOTOR: string;
export const UNIVERSO: string;

export type Kind = "LOCAL" | "RELATIONAL";
export const GuardKind: { readonly LOCAL: "LOCAL"; readonly RELATIONAL: "RELATIONAL" };

export type Estado = {
  prov?: unknown;
  payload: { valor?: number; [k: string]: unknown };
  [k: string]: unknown;
};

export class GuardViolation {
  readonly causa: string;
  readonly kind: Kind;
  readonly esForma: boolean;
  constructor(causa: string, kind?: Kind, esForma?: boolean);
}

export class Ok {
  readonly estado: Estado;
  constructor(estado: Estado);
}

export class Err {
  readonly violacion: GuardViolation;
  constructor(violacion: GuardViolation);
}

export type Result = Ok | Err;

export function esOk(r: Result): r is Ok;
export function esErr(r: Result): r is Err;
export function causaDe(r: Result): string;
export function estadoDe(r: Result): Estado | null;
export function violacionDe(r: Result): GuardViolation | null;

export interface ToleranciaCampos {
  tol: number;
  bits: number;
  escala: number;
  base: number;
  exacta: boolean;
  firma: string;
  universo: string;
}

export class Tolerancia {
  readonly tol: number;
  readonly bits: number;
  readonly escala: number;
  readonly base: number;
  readonly exacta: boolean;
  readonly firma: string;
  readonly universo: string;
  constructor(campos: ToleranciaCampos);
  static deEntero(n: number): Tolerancia;
}

export function tolDeEntero(n: number): Tolerancia;

export interface PeticionCampos {
  texto?: string;
  cand: Estado;
  prev?: Estado | null;
  clase?: string;
  tol?: Tolerancia | null;
}

export class Peticion {
  readonly texto: string;
  readonly cand: Estado;
  readonly prev: Estado | null;
  readonly clase: string;
  readonly tol: Tolerancia | null;
  constructor(campos: PeticionCampos);
}

export interface ReglaCampos {
  nombre: string;
  kind: Kind;
  predicado: (p: Peticion) => unknown;
  esForma?: boolean;
}

export class Regla {
  readonly nombre: string;
  readonly kind: Kind;
  readonly predicado: (p: Peticion) => unknown;
  readonly esForma: boolean;
  constructor(campos: ReglaCampos);
  evaluar(p: Peticion): Result;
}

export interface CompositeGuardCampos {
  reglas?: Regla[];
  nombre?: string;
  esNaive?: boolean;
}

export class CompositeGuard {
  readonly reglas: readonly Regla[];
  readonly nombre: string;
  readonly esNaive: boolean;
  readonly kind: Kind;
  readonly length: number;
  constructor(campos: CompositeGuardCampos);
  static vacia(nombre?: string): CompositeGuard;
  evaluar(p: Peticion): Result;
}

export function reglaCercaDe(
  nombre: string,
  valor: (s: Estado) => number,
  opts?: { relativa?: boolean }
): Regla;

export function reglaExacta(nombre: string, valor: (s: Estado) => number): Regla;
