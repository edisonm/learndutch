import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const entry = `
import { prepositions } from "./src/content/prepositions.ts";
import { units } from "./src/content/units.ts";

export const data = {
  units: units.map((unit) => ({
    id: unit.id,
    level: unit.level,
    title: { en: unit.title.en },
    grammar: unit.grammar,
    situations: unit.situations,
  })),
  prepositions: prepositions.map((item) => ({
    combination: item.combination,
    prepositions: item.prepositions,
  })),
};
`;

const result = await build({
  absWorkingDir: root,
  stdin: {
    contents: entry,
    resolveDir: root,
    sourcefile: "export-content-entry.ts",
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  write: false,
  logLevel: "warning",
});

const code = result.outputFiles[0].text;
const exported = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const data = exported.data;

if (!Array.isArray(data.units) || data.units.length === 0) {
  throw new Error("No units were exported.");
}
if (!Array.isArray(data.prepositions) || data.prepositions.length === 0) {
  throw new Error("No prepositions were exported.");
}

const target = path.join(root, "api", "content.json");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, `${JSON.stringify(data)}\n`, "utf8");
console.log(
  `Wrote ${path.relative(root, target)} (${data.units.length} units, ${data.prepositions.length} prepositions).`,
);
