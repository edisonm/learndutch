import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "out");
const distDir = path.join(root, "dist");
const zipPath = path.join(distDir, "learndutch-docroot.zip");

for (const required of [
  "index.html",
  ".htaccess",
  "sw.js",
  "api/index.php",
  "api/install.php",
  "api/content.json",
  "api/lib/config.php",
]) {
  if (!existsSync(path.join(outDir, required))) {
    throw new Error(`out/${required} is missing. Run "npm run build" first.`);
  }
}

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

// Archive the contents of out/ (not the out/ directory itself) so the zip can
// be extracted directly in the cPanel File Manager docroot.
const result = spawnSync("zip", ["-r", "-q", "-y", zipPath, "."], {
  cwd: outDir,
  stdio: "inherit",
});
if (result.error) {
  if (result.error.code === "ENOENT") {
    throw new Error(
      'The "zip" command is required to build the deploy archive (install the zip package).',
    );
  }
  throw result.error;
}
if (result.status !== 0) {
  throw new Error(`zip exited with status ${result.status}`);
}

const size = statSync(zipPath).size;
console.log(
  `Wrote ${path.relative(root, zipPath)} (${(size / 1024 / 1024).toFixed(2)} MiB) for cPanel File Manager upload.`,
);
