import { readdirSync, rmSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import esbuild from "esbuild";

const root = process.cwd();
const testsDir = resolve(root, "tests");
const outDir = resolve(root, ".tmp-test-dist");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const testFiles = readdirSync(testsDir)
  .filter((name) => name.endsWith(".test.ts"))
  .sort()
  .map((name) => join(testsDir, name));

if (testFiles.length === 0) {
  console.error("No test files found in tests/");
  process.exit(1);
}

try {
  await esbuild.build({
    entryPoints: testFiles,
    outdir: outDir,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    outExtension: { ".js": ".mjs" },
    logLevel: "silent",
  });

  const builtFiles = readdirSync(outDir)
    .filter((name) => name.endsWith(".mjs"))
    .sort()
    .map((name) => join(outDir, name));

  const result = spawnSync(process.execPath, ["--test", ...builtFiles], {
    stdio: "inherit",
  });

  process.exitCode = result.status ?? 1;
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
