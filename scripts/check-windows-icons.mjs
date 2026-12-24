import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import metadata from "../package.json" with { type: "json" };

// Check the actual packaged resources. Updating the source ICO alone can leave
// stale artwork in an incremental build of the executable.
const release = "src-tauri/target/release";
const ico = readFileSync("src-tauri/icons/icon.ico");
const count = ico.readUInt16LE(4);
assert.ok(count > 1, "Expected multiple icon resolutions");
for (const path of [
  "orbit-actions.exe",
  `bundle/nsis/Saturnus Actio_${metadata.version}_x64-setup.exe`,
]) {
  const binary = readFileSync(`${release}/${path}`);
  for (let i = 0; i < count; i++) {
    const entry = 6 + 16 * i;
    const size = ico[entry] || 256;
    const length = ico.readUInt32LE(entry + 8);
    const start = ico.readUInt32LE(entry + 12);
    assert.ok(length > 0 && start + length <= ico.length, "Invalid ICO entry");
    assert.ok(binary.includes(ico.subarray(start, start + length)),
      `${path} is missing the current ${size}px icon`);
  }
  console.log(`PASS: ${path} contains all ${count} ICO frames`);
}
