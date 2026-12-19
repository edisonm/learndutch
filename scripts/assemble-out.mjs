import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out");
const publicDir = path.join(root, "public");
const apiDir = path.join(root, "api");
const outApi = path.join(out, "api");

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(out))) {
  throw new Error("out/ is missing. Run next build first.");
}

// The service worker is built into public/ because Serwist expects it there;
// copy it next to the exported site so Apache serves it from the docroot.
if (!(await exists(path.join(publicDir, "sw.js")))) {
  throw new Error("public/sw.js is missing. Run serwist build first.");
}
await cp(path.join(publicDir, "sw.js"), path.join(out, "sw.js"));

// Next copies public/ to out/, but dotfiles are easy to miss across versions.
await cp(path.join(publicDir, ".htaccess"), path.join(out, ".htaccess"));

// Ship only the runtime PHP files inside out/api/. Config files, tests and
// local development helpers never belong in the deployed tree.
await rm(outApi, { recursive: true, force: true });
await mkdir(outApi, { recursive: true });
await cp(path.join(apiDir, "index.php"), path.join(outApi, "index.php"));
await cp(path.join(apiDir, "install.php"), path.join(outApi, "install.php"));
await cp(path.join(apiDir, "migrate.php"), path.join(outApi, "migrate.php"));
await cp(path.join(apiDir, "schema.sql"), path.join(outApi, "schema.sql"));
await cp(path.join(apiDir, "content.json"), path.join(outApi, "content.json"));
await cp(path.join(apiDir, ".htaccess"), path.join(outApi, ".htaccess"));

const outLib = path.join(outApi, "lib");
await mkdir(outLib, { recursive: true });
const libFiles = await readdir(path.join(apiDir, "lib"));
for (const name of libFiles) {
  const source = path.join(apiDir, "lib", name);
  const info = await stat(source);
  if (info.isFile() && (name.endsWith(".php") || name === ".htaccess")) {
    await cp(source, path.join(outLib, name));
  }
}

console.log("Assembled out/ with the static site, .htaccess, sw.js and PHP API.");
