import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const archivos = ["index.mjs", "conformidad.mjs", "vectores/platino_core_js_vectores.json"];
const sha256 = {};
for (const rel of archivos) {
  sha256[rel] = createHash("sha256").update(readFileSync(join(raiz, rel))).digest("hex");
}
const version = {
  paquete: "@platino/core",
  version: "0.1.3",
  fuente: "github:alexisromtz-lab/platino-core-js#v0.1.3",
  generado_desde: "alexisromtz-lab/platino-labs@v0.1.3",
  sha256,
};
writeFileSync(join(raiz, "VERSION.json"), JSON.stringify(version, null, 2) + "\n");
console.log("VERSION.json actualizado");
