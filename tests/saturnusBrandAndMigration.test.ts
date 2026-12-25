import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  readWithLegacyMigration,
  STORAGE_KEYS,
  type KeyValueStorageLike,
} from "../src/core/legacyMigration";
import { evaluateSafeMath } from "../src/core/safeCalc";

const EXPECTED_SVG_VARIANTS = [
  "saturnus-actio-mark.svg",
  "saturnus-actio-logo-horizontal.svg",
  "saturnus-actio-logo-vertical.svg",
  "saturnus-actio-wordmark.svg",
  "saturnus-actio-mono-white.svg",
  "saturnus-actio-mono-black.svg",
  "saturnus-actio-light.svg",
  "saturnus-actio-dark.svg",
  "saturnus-actio-violet.svg",
  "saturnus-actio-alchemy.svg",
  "saturnus-actio-tray.svg",
  "saturnus-actio-favicon.svg",
  "saturnus-actio-app-icon.svg",
  "saturnus-actio-github-social.svg",
  "saturnus-actio-msstore-tile.svg",
] as const;

function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

test("all 15 official Saturnus Actio SVG assets exist and are safe static vectors", () => {
  for (const filename of EXPECTED_SVG_VARIANTS) {
    const fullPath = `src/assets/brand/saturnus/${filename}`;
    assert.equal(existsSync(fullPath), true, `Missing SVG asset: ${fullPath}`);
    const content = readFileSync(fullPath, "utf8");
    assert.match(content, /<svg\b[^>]*>[\s\S]*<\/svg>/i, `Invalid SVG envelope: ${fullPath}`);
    assert.doesNotMatch(content, /<script\b/i, `Script tag forbidden in SVG: ${fullPath}`);
    assert.doesNotMatch(content, /javascript:/i, `javascript: URI forbidden in SVG: ${fullPath}`);
    assert.doesNotMatch(content, /href=["']https?:/i, `External URL forbidden in SVG: ${fullPath}`);
  }
});

test("vector favicon matches saturnus-actio-favicon.svg", () => {
  assert.equal(existsSync("public/favicon.svg"), true);
  assert.equal(
    readFileSync("public/favicon.svg", "utf8").trim(),
    readFileSync("src/assets/brand/saturnus/saturnus-actio-favicon.svg", "utf8").trim(),
  );
});

test("design tokens expose the official Saturnus palette", () => {
  const tokens = readFileSync("src/styles/tokens.css", "utf8");
  for (const hex of [
    "#000000",
    "#121212",
    "#7b50f7",
    "#a78bfa",
    "#c4b5fd",
    "#d9a441",
    "#f8fafc",
    "#111827",
  ]) {
    assert.match(tokens.toLowerCase(), new RegExp(hex), `Missing official color ${hex} in tokens.css`);
  }
});

test("locales use Saturnus Actio and drop Orbit Actions in user-facing copy", () => {
  for (const localeFile of ["src/locales/pt-BR.json", "src/locales/en-US.json"]) {
    const raw = readFileSync(localeFile, "utf8");
    assert.match(raw, /Saturnus Actio/, `${localeFile} should contain Saturnus Actio`);
    assert.doesNotMatch(raw, /Orbit Actions/, `${localeFile} should not contain Orbit Actions`);
    assert.doesNotMatch(raw, /Orbit Recipes/, `${localeFile} should not contain Orbit Recipes`);
  }
});

test("legacy migration copies Orbit Actions payload non-destructively and creates backup", () => {
  const legacyPayload = JSON.stringify({ version: 1, theme: "alchemy" });
  const storage = createMemoryStorage({
    [STORAGE_KEYS.workspaceLegacy]: legacyPayload,
  });

  const first = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    backupKey: STORAGE_KEYS.workspaceBackupCurrent,
  });

  assert.equal(first.migrated, true);
  assert.equal(first.source, "legacy");
  assert.equal(first.raw, legacyPayload);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceCurrent), legacyPayload);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceBackupCurrent), legacyPayload);
  // Legacy key MUST remain intact for safe rollback
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceLegacy), legacyPayload);

  // Subsequent read is idempotent and prefers current key
  const second = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    backupKey: STORAGE_KEYS.workspaceBackupCurrent,
  });
  assert.equal(second.migrated, false);
  assert.equal(second.source, "current");
  assert.equal(second.raw, legacyPayload);
});

test("legacy migration ignores malformed JSON without overwriting target or deleting legacy", () => {
  const storage = createMemoryStorage({
    [STORAGE_KEYS.configLegacy]: "{broken-json",
  });

  const res = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.configCurrent,
    legacyKey: STORAGE_KEYS.configLegacy,
  });

  assert.equal(res.migrated, false);
  assert.equal(res.source, "invalid-legacy");
  assert.equal(res.raw, null);
  assert.equal(storage.getItem(STORAGE_KEYS.configCurrent), null);
  assert.equal(storage.getItem(STORAGE_KEYS.configLegacy), "{broken-json");
});

test("legacy migration returns none when storage is empty", () => {
  const storage = createMemoryStorage();
  const res = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.configCurrent,
    legacyKey: STORAGE_KEYS.configLegacy,
  });
  assert.equal(res.migrated, false);
  assert.equal(res.source, "none");
  assert.equal(res.raw, null);
});

test("safeCalc supports postfix percentage (240*15%) and preserves binary modulo (10%3)", () => {
  const pct = evaluateSafeMath("240*15%");
  assert.equal(pct.ok, true);
  if (pct.ok) assert.equal(pct.value, 36);

  const solo = evaluateSafeMath("50%");
  assert.equal(solo.ok, true);
  if (solo.ok) assert.equal(solo.value, 0.5);

  const mod = evaluateSafeMath("10%3");
  assert.equal(mod.ok, true);
  if (mod.ok) assert.equal(mod.value, 1);
});

test("version parity (0.6.0), Tauri dev port (1420), and permanent identifier are preserved", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
    version: string;
    homepage: string;
    scripts: Record<string, string>;
  };
  const tauriConf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as {
    productName: string;
    version: string;
    identifier: string;
    build: { beforeDevCommand: string; devUrl: string };
  };
  const cargoToml = readFileSync("src-tauri/Cargo.toml", "utf8");

  assert.equal(tauriConf.productName, "Saturnus Actio");
  assert.equal(pkg.version, "0.6.0");
  assert.equal(tauriConf.version, pkg.version);
  assert.match(cargoToml, new RegExp(`^version = "${pkg.version}"$`, "m"));
  assert.equal(tauriConf.identifier, "io.github.toliveiralima.orbit-actions");
  assert.equal(tauriConf.build.beforeDevCommand, "npm.cmd run dev:tauri");
  assert.equal(tauriConf.build.devUrl, "http://localhost:1420");
  assert.match(pkg.scripts["dev:tauri"] ?? "", /--port 1420/);
  assert.match(pkg.scripts.dev ?? "", /--port 3000/);
  assert.equal(pkg.homepage, "https://github.com/toliveiralima/orbit-actions");
});

test("active UI components import SaturnusLogo/SaturnusMark directly and avoid forbidden copy or dead repo URLs", () => {
  const consolidatedConsumers = [
    "src/components/AboutPanel.tsx",
    "src/components/DeveloperPanel.tsx",
    "src/components/SafeCenter.tsx",
    "src/components/OnboardingFlow.tsx",
    "src/components/SettingsShell.tsx",
  ];
  for (const filePath of consolidatedConsumers) {
    const content = readFileSync(filePath, "utf8");
    assert.match(content, /from "\.\/SaturnusLogo"/, `${filePath} should import directly from ./SaturnusLogo`);
    assert.doesNotMatch(content, /from "\.\/OrbitBrand(Logo|Mark)"/, `${filePath} should not import legacy wrapper`);
  }

  for (const filePath of [
    ...consolidatedConsumers,
    "src/components/SaturnusLogo.tsx",
    "src/locales/pt-BR.json",
    "src/locales/en-US.json",
  ]) {
    const content = readFileSync(filePath, "utf8");
    assert.doesNotMatch(content, /arcana/i, `${filePath} must never contain Arcana`);
    assert.doesNotMatch(
      content,
      /github\.com\/toliveiralima\/saturnus-actio/i,
      `${filePath} must not emit unconfirmed saturnus-actio GitHub URL`,
    );
  }

  const ptBR = readFileSync("src/locales/pt-BR.json", "utf8");
  assert.match(ptBR, /Saturnus Ring/);
});

test("legacy migration suppresses automatic re-import after authorized reset while keeping legacy intact", async () => {
  const {
    clearLegacyMigrationSuppression,
    getLegacyMigrationMarker,
    isValidWorkspaceCandidate,
    markLegacyMigrationSuppressed,
  } = await import("../src/core/legacyMigration");

  const legacyPayload = JSON.stringify({ version: 2, activeProfileId: "global", profiles: [{ id: "global" }] });
  const storage = createMemoryStorage({
    [STORAGE_KEYS.workspaceLegacy]: legacyPayload,
  });

  // 1. Initial migration imports legacy data and writes migrated marker.
  const first = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    backupKey: STORAGE_KEYS.workspaceBackupCurrent,
    recoveryKey: STORAGE_KEYS.workspaceRecovery,
    validate: isValidWorkspaceCandidate,
  });
  assert.equal(first.migrated, true);
  assert.equal(first.source, "legacy");
  assert.equal(getLegacyMigrationMarker(storage, STORAGE_KEYS.workspaceCurrent)?.status, "migrated");

  // 2. Authorized factory reset removes current & backup and records suppression tombstone.
  storage.removeItem(STORAGE_KEYS.workspaceCurrent);
  storage.removeItem(STORAGE_KEYS.workspaceBackupCurrent);
  assert.equal(markLegacyMigrationSuppressed(storage, STORAGE_KEYS.workspaceCurrent), true);

  // 3. Next launch MUST NOT re-import legacy data, yet legacy key remains intact for rollback!
  const afterReset = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    backupKey: STORAGE_KEYS.workspaceBackupCurrent,
    recoveryKey: STORAGE_KEYS.workspaceRecovery,
    validate: isValidWorkspaceCandidate,
  });
  assert.equal(afterReset.migrated, false);
  assert.equal(afterReset.source, "reset");
  assert.equal(afterReset.raw, null);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceCurrent), null);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceLegacy), legacyPayload);

  // 4. Explicit manual rollback/re-import clears suppression and allows reading legacy again.
  assert.equal(clearLegacyMigrationSuppression(storage, STORAGE_KEYS.workspaceCurrent), true);
  const reimported = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    validate: isValidWorkspaceCandidate,
  });
  assert.equal(reimported.migrated, true);
  assert.equal(reimported.source, "legacy");
});

test("legacy migration preserves corrupted current payload without overwriting with legacy", async () => {
  const { isValidOrbitConfigCandidate } = await import("../src/core/legacyMigration");
  const validLegacy = JSON.stringify({ schemaVersion: 1, slotCount: 8 });
  const storage = createMemoryStorage({
    [STORAGE_KEYS.configCurrent]: "{corrupted-current",
    [STORAGE_KEYS.configLegacy]: validLegacy,
  });

  const res = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.configCurrent,
    legacyKey: STORAGE_KEYS.configLegacy,
    recoveryKey: STORAGE_KEYS.configRecovery,
    validate: isValidOrbitConfigCandidate,
  });

  assert.equal(res.migrated, false);
  assert.equal(res.source, "invalid-current");
  assert.equal(res.raw, null);
  // Original corrupted payload is preserved untouched AND copied to recovery key.
  assert.equal(storage.getItem(STORAGE_KEYS.configCurrent), "{corrupted-current");
  assert.equal(storage.getItem(STORAGE_KEYS.configRecovery), "{corrupted-current");
  assert.equal(storage.getItem(STORAGE_KEYS.configLegacy), validLegacy);
});

test("legacy migration rejects structurally invalid objects and reports storage-unavailable", async () => {
  const { isValidOrbitConfigCandidate, isValidWorkspaceCandidate } = await import(
    "../src/core/legacyMigration"
  );

  // Empty object fails structural validation
  const badShape = createMemoryStorage({
    [STORAGE_KEYS.configLegacy]: JSON.stringify({ unrelated: true }),
    [STORAGE_KEYS.workspaceLegacy]: JSON.stringify({ foo: "bar" }),
  });

  assert.equal(
    readWithLegacyMigration(badShape, {
      targetKey: STORAGE_KEYS.configCurrent,
      legacyKey: STORAGE_KEYS.configLegacy,
      validate: isValidOrbitConfigCandidate,
    }).source,
    "invalid-legacy",
  );
  assert.equal(
    readWithLegacyMigration(badShape, {
      targetKey: STORAGE_KEYS.workspaceCurrent,
      legacyKey: STORAGE_KEYS.workspaceLegacy,
      validate: isValidWorkspaceCandidate,
    }).source,
    "invalid-legacy",
  );

  // Throwing storage reports storage-unavailable instead of none
  const brokenStorage: KeyValueStorageLike = {
    getItem: () => {
      throw new Error("Quota/SecurityError");
    },
    setItem: () => {
      throw new Error("Quota/SecurityError");
    },
    removeItem: () => {
      throw new Error("Quota/SecurityError");
    },
  };
  const unavailable = readWithLegacyMigration(brokenStorage, {
    targetKey: STORAGE_KEYS.configCurrent,
    legacyKey: STORAGE_KEYS.configLegacy,
  });
  assert.equal(unavailable.source, "storage-unavailable");
  assert.equal(unavailable.raw, null);
  assert.equal(unavailable.migrated, false);
});

test("centralized privacy sanitization strips private histories in native payload, export, and import", async () => {
  const {
    buildSafeExportPayload,
    createInitialWorkspaceState,
    previewImportedBackup,
    sanitizeWorkspaceForPersistence,
    serializeWorkspaceForPersistence,
  } = await import("../src/core/workspaceStore");

  const base = createInitialWorkspaceState();
  const withPrivateData = {
    ...base,
    promptHistory: [
      { id: "p1", title: "Secret", content: "Top secret prompt", createdAt: "2026-12-24T00:00:00Z" },
    ],
    clipboardHistory: [
      {
        id: "c1",
        title: "Clip",
        content: "Private clip",
        kind: "text" as const,
        pinned: false,
        updatedAt: "2026-12-24T00:00:00Z",
      },
    ],
  };

  // When privateMode is false, normal persistence preserves opt-in histories
  assert.equal(sanitizeWorkspaceForPersistence(withPrivateData).promptHistory.length, 1);
  assert.equal(sanitizeWorkspaceForPersistence(withPrivateData).clipboardHistory.length, 1);

  // When privateMode is true, centralized sanitizer strips both histories
  const privateState = {
    ...withPrivateData,
    privacy: { ...withPrivateData.privacy, privateMode: true },
  };
  const serialized = JSON.parse(serializeWorkspaceForPersistence(privateState)) as {
    promptHistory: unknown[];
    clipboardHistory: unknown[];
  };
  assert.deepEqual(serialized.promptHistory, []);
  assert.deepEqual(serialized.clipboardHistory, []);

  // Safe export always strips histories even when privateMode is false
  const exported = JSON.parse(buildSafeExportPayload({}, withPrivateData)) as {
    workspace: { promptHistory: unknown[]; clipboardHistory: unknown[] };
  };
  assert.deepEqual(exported.workspace.promptHistory, []);
  assert.deepEqual(exported.workspace.clipboardHistory, []);

  // Import preview strips any private histories injected in external backup files
  const preview = previewImportedBackup(
    JSON.stringify({
      saturnusBackupVersion: 2,
      workspace: withPrivateData,
    }),
  );
  assert.equal(preview.valid, true);
  assert.deepEqual(preview.parsedWorkspace?.promptHistory, []);
  assert.deepEqual(preview.parsedWorkspace?.clipboardHistory, []);

  // Static guard: SettingsWorkspaceApp must never bypass sanitization via raw JSON.stringify
  const appSource = readFileSync("src/components/SettingsWorkspaceApp.tsx", "utf8");
  assert.doesNotMatch(
    appSource,
    /saveNativeWorkspaceJson\s*\(\s*JSON\.stringify\(/,
    "SettingsWorkspaceApp must route native saves through serializeWorkspaceForPersistence",
  );
});

test("release workflow attaches every hashed artifact in SHA256SUMS.txt and launcher avoids force taskkill", () => {
  const releaseYml = readFileSync(".github/workflows/release-draft.yml", "utf8");
  assert.match(releaseYml, /\$exe\.FullName/, "Draft release must attach orbit-actions.exe to match SHA256SUMS.txt");
  assert.match(releaseYml, /check:budget/, "Draft release should verify frontend bundle budget");

  const bat = readFileSync("Abrir_Orbit_Actions.bat", "utf8");
  assert.doesNotMatch(bat, /taskkill/i, "Launcher must not force-kill running instance");
});

test("default ring action labels localize for en-US display without mutating custom labels", async () => {
  const { DEFAULT_ACTIONS, getLocalizedDefaultActionText } = await import(
    "../src/data/defaultActions"
  );
  // Persisted defaults remain pt-BR for schema compatibility
  assert.equal(DEFAULT_ACTIONS[0].label, "Copiar");
  assert.equal(DEFAULT_ACTIONS[1].label, "Buscar");

  // Display helper translates unmodified defaults only in en-US
  assert.deepEqual(
    getLocalizedDefaultActionText("Copiar", "Ctrl + C na seleção", "pt-BR"),
    { label: "Copiar", hint: "Ctrl + C na seleção" },
  );
  assert.deepEqual(
    getLocalizedDefaultActionText("Copiar", "Ctrl + C na seleção", "en-US"),
    { label: "Copy", hint: "Ctrl + C on selection" },
  );
  // Custom user labels are preserved untouched
  assert.deepEqual(
    getLocalizedDefaultActionText("Abrir Figma", "Meu workspace", "en-US"),
    { label: "Abrir Figma", hint: "Meu workspace" },
  );
  // Editor safe-center hint uses concise copy from external locale catalogs
  const radialMenuSource = readFileSync("src/components/RadialMenu.tsx", "utf8");
  assert.match(radialMenuSource, /t\.radial\.selectSlot/);
  const ptRadial = JSON.parse(readFileSync("src/locales/pt-BR.json", "utf8")) as {
    radial: { selectSlot: string };
  };
  const enRadial = JSON.parse(readFileSync("src/locales/en-US.json", "utf8")) as {
    radial: { selectSlot: string };
  };
  assert.equal(ptRadial.radial.selectSlot, "Escolha um slot");
  assert.equal(enRadial.radial.selectSlot, "Select a slot");
});




test("reset writes tombstone before deleting; marker failure preserves current and backup", async () => {
  const { clearMigratedStorage } = await import("../src/core/legacyMigration");
  const storage = createMemoryStorage({
    [STORAGE_KEYS.workspaceCurrent]: "current",
    [STORAGE_KEYS.workspaceBackupCurrent]: "backup",
    [STORAGE_KEYS.workspaceLegacy]: "legacy",
  });
  const failMarker = {
    ...storage,
    setItem: (key: string, value: string) => {
      if (key === STORAGE_KEYS.migrationState) throw new Error("QuotaExceeded");
      storage.setItem(key, value);
    },
  };
  assert.equal(clearMigratedStorage(failMarker, STORAGE_KEYS.workspaceCurrent, STORAGE_KEYS.workspaceBackupCurrent), false);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceCurrent), "current");
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceBackupCurrent), "backup");
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceLegacy), "legacy");
});

test("reset reports failure if backup removal fails and retains current data", async () => {
  const { clearMigratedStorage, getLegacyMigrationMarker } = await import("../src/core/legacyMigration");
  const storage = createMemoryStorage({
    [STORAGE_KEYS.workspaceCurrent]: "current",
    [STORAGE_KEYS.workspaceBackupCurrent]: "backup",
    [STORAGE_KEYS.workspaceLegacy]: "legacy",
  });
  const failRemove = {
    ...storage,
    removeItem: (key: string) => {
      if (key === STORAGE_KEYS.workspaceBackupCurrent) throw new Error("SecurityError");
      storage.removeItem(key);
    },
  };
  assert.equal(clearMigratedStorage(failRemove, STORAGE_KEYS.workspaceCurrent, STORAGE_KEYS.workspaceBackupCurrent), false);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceCurrent), "current");
  assert.equal(getLegacyMigrationMarker(storage, STORAGE_KEYS.workspaceCurrent)?.status, "reset");
  assert.equal(clearMigratedStorage(storage, STORAGE_KEYS.workspaceCurrent, STORAGE_KEYS.workspaceBackupCurrent), true);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceLegacy), "legacy");
});

test("unreadable migration marker fails closed instead of resurrecting legacy data", () => {
  const storage = createMemoryStorage({
    [STORAGE_KEYS.configLegacy]: JSON.stringify({ schemaVersion: 1 }),
    [STORAGE_KEYS.migrationState]: "{broken",
  });
  assert.equal(readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.configCurrent,
    legacyKey: STORAGE_KEYS.configLegacy,
  }).source, "storage-unavailable");
  assert.equal(storage.getItem(STORAGE_KEYS.configCurrent), null);
});

test("legacy private migration sanitizes both new copies without modifying rollback source", async () => {
  const { isValidWorkspaceCandidate } = await import("../src/core/legacyMigration");
  const privatePayload = JSON.stringify({
    version: 2, privacy: { privateMode: true },
    promptHistory: [{ id: "private", content: "secret" }],
    clipboardHistory: [{ id: "clip", content: "secret" }],
  });
  const storage = createMemoryStorage({ [STORAGE_KEYS.workspaceLegacy]: privatePayload });
  const result = readWithLegacyMigration(storage, {
    targetKey: STORAGE_KEYS.workspaceCurrent,
    legacyKey: STORAGE_KEYS.workspaceLegacy,
    backupKey: STORAGE_KEYS.workspaceBackupCurrent,
    validate: isValidWorkspaceCandidate,
    transformLegacy: (raw) => JSON.stringify({ ...JSON.parse(raw), promptHistory: [], clipboardHistory: [] }),
  });
  assert.equal(result.source, "legacy");
  assert.deepEqual(JSON.parse(result.raw ?? "{}").promptHistory, []);
  assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEYS.workspaceBackupCurrent) ?? "{}").clipboardHistory, []);
  assert.equal(storage.getItem(STORAGE_KEYS.workspaceLegacy), privatePayload);
});

test("backup preview rejects malformed collections and incompatible config or workspace", async () => {
  const { previewImportedBackup, createInitialWorkspaceState } = await import("../src/core/workspaceStore");
  for (const payload of [
    { config: true },
    { config: { schemaVersion: 99 } },
    { workspace: {} },
    { workspace: { version: 3, profiles: [] } },
    { workspace: { version: 2, clipboardSnippets: "broken" } },
    { workspace: { version: 2, automations: [{ id: "bad" }] } },
    { workspace: { version: 2, workspaces: [{ id: "bad", entries: [null] }] } },
    { workspace: { version: 2, profiles: [null] } },
    { config: { schemaVersion: 1 }, workspace: null },
  ]) {
    assert.equal(previewImportedBackup(JSON.stringify(payload)).valid, false, JSON.stringify(payload));
  }
  assert.equal(previewImportedBackup(JSON.stringify({ workspace: createInitialWorkspaceState() })).valid, true);
});

test("draft release builds the requested existing tag; CI locks Rust dependency resolution", () => {
  const release = readFileSync(".github/workflows/release-draft.yml", "utf8");
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  assert.match(release, /refs\/tags\/\{0\}/);
  assert.match(release, /--verify-tag/);
  for (const workflow of [release, ci]) {
    assert.match(workflow, /cargo clippy --locked/);
    assert.match(workflow, /cargo test --locked/);
  }
});
