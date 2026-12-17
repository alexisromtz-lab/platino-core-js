import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import * as core from "../index.mjs";
import { correrConformidad } from "../conformidad.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, "..");
const doc = JSON.parse(readFileSync(join(raiz, "vectores", "platino_core_js_vectores.json"), "utf8"));

test("constantes coinciden con los vectores del núcleo Python", () => {
  assert.equal(core.PRECISION_BITS, doc.constantes.PRECISION_BITS);
  assert.equal(core.U_MACH, doc.constantes.U_MACH);
  assert.equal(core.RADIX, doc.constantes.RADIX);
  assert.equal(core.MOTOR, doc.constantes.MOTOR);
  assert.equal(core.UNIVERSO, doc.constantes.UNIVERSO);
});

test("conformidad con platino_core (todos los vectores)", () => {
  const r = correrConformidad(doc, core);
  assert.equal(r.fallos.length, 0, JSON.stringify(r.fallos, null, 2));
  assert.ok(r.total >= 40, `esperaba >=40 vectores, hay ${r.total}`);
});

test("VERSION.json declara las huellas actuales", () => {
  const version = JSON.parse(readFileSync(join(raiz, "VERSION.json"), "utf8"));
  assert.equal(version.version, "0.1.3");
  for (const [rel, esperado] of Object.entries(version.sha256)) {
    const actual = createHash("sha256").update(readFileSync(join(raiz, rel))).digest("hex");
    assert.equal(actual, esperado, `drift en ${rel}`);
  }
});
