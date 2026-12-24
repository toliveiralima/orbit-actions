export const STORAGE_KEYS = {
  configCurrent: "saturnus_actio_web_demo_config_v1",
  configLegacy: "orbit_actions_web_demo_config_v1",
  configRecovery: "saturnus_actio_web_demo_config_v1_recovery",
  workspaceCurrent: "saturnus_actio_workspace_state_v2",
  workspaceLegacy: "orbit_actions_workspace_state_v2",
  workspaceBackupCurrent: "saturnus_actio_workspace_backup_v2",
  workspaceBackupLegacy: "orbit_actions_workspace_backup_v2",
  workspaceRecovery: "saturnus_actio_workspace_state_v2_recovery",
  migrationState: "saturnus_actio_migration_state_v1",
} as const;

export interface KeyValueStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LegacyMigrationSource =
  | "current"
  | "legacy"
  | "none"
  | "reset"
  | "invalid-current"
  | "invalid-legacy"
  | "storage-unavailable";

export interface LegacyMigrationResult {
  raw: string | null;
  migrated: boolean;
  source: LegacyMigrationSource;
}

export interface MigrationMarkerRecord {
  status: "migrated" | "reset";
  at: string;
  schemaVersion: 1;
  legacyKey?: string;
}

export function parseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isValidOrbitConfigCandidate(parsed: Record<string, unknown>): boolean {
  return parsed.schemaVersion === 1 &&
    (!("slots" in parsed) || (Array.isArray(parsed.slots) && parsed.slots.every(isRecord))) &&
    ["activation", "appearance", "preferences"].every((key) => !(key in parsed) || isRecord(parsed[key]));
}

export function isValidWorkspaceCandidate(parsed: Record<string, unknown>): boolean {
  if ("version" in parsed && parsed.version !== 2) return false;
  // Accept older partial records, but never merge malformed collections or nested objects.
  const collections = [
    "profiles", "automations", "workspaces", "promptProjects", "promptHistory",
    "customPromptTemplates", "customLibraryActions", "ringSnapshots",
    "clipboardSnippets", "clipboardHistory", "customAiDestinations",
  ];
  for (const key of collections) {
    if (key in parsed && (!Array.isArray(parsed[key]) || !parsed[key].every(isRecord))) return false;
  }
  for (const key of ["gestures", "dial", "privacy", "accessibility", "appearanceExtras", "localInsights"]) {
    if (key in parsed && !isRecord(parsed[key])) return false;
  }
  for (const [key, nested] of [["automations", "steps"], ["workspaces", "entries"], ["profiles", "slots"]]) {
    const items = parsed[key];
    if (Array.isArray(items) && !items.every((item) =>
      isRecord(item) && (key === "profiles" && !(nested in item) ||
        Array.isArray(item[nested]) && item[nested].every(isRecord)))) return false;
  }
  for (const key of ["favoriteActionTargets", "recentActionTargets"]) {
    if (key in parsed && (!Array.isArray(parsed[key]) || !parsed[key].every((item) => typeof item === "string"))) return false;
  }
  if (isRecord(parsed.privacy) && "excludedApps" in parsed.privacy &&
    (!Array.isArray(parsed.privacy.excludedApps) || !parsed.privacy.excludedApps.every((item) => typeof item === "string"))) return false;
  if (parsed.version === 2) return true;
  if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) return true;
  if (Array.isArray(parsed.automations)) return true;
  if (Array.isArray(parsed.workspaces)) return true;
  if (parsed.privacy !== null && typeof parsed.privacy === "object" && !Array.isArray(parsed.privacy)) {
    return true;
  }
  if (parsed.language === "pt-BR" || parsed.language === "en-US") return true;
  if (typeof parsed.activeProfileId === "string" && parsed.activeProfileId.trim().length > 0) {
    return true;
  }
  return false;
}

function readMigrationMarkerMap(storage: KeyValueStorageLike): Record<string, MigrationMarkerRecord> {
  const raw = storage.getItem(STORAGE_KEYS.migrationState);
  const map: Record<string, MigrationMarkerRecord> = Object.create(null);
  if (raw === null) return map;
  const parsed = parseJsonObject(raw);
  if (!parsed) throw new Error("Invalid migration marker storage");
  for (const [key, value] of Object.entries(parsed)) {
    if (!isRecord(value) || (value.status !== "migrated" && value.status !== "reset") ||
      value.schemaVersion !== 1 || typeof value.at !== "string") {
      throw new Error("Invalid migration marker record");
    }
    map[key] = {
      status: value.status,
      at: value.at,
      schemaVersion: 1,
      ...(typeof value.legacyKey === "string" ? { legacyKey: value.legacyKey } : {}),
    };
  }
  return map;
}

function writeMigrationMarker(
  storage: KeyValueStorageLike,
  targetKey: string,
  record: MigrationMarkerRecord,
): boolean {
  try {
    const map = readMigrationMarkerMap(storage);
    map[targetKey] = record;
    storage.setItem(STORAGE_KEYS.migrationState, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function getLegacyMigrationMarker(
  storage: KeyValueStorageLike,
  targetKey: string,
): MigrationMarkerRecord | null {
  const map = readMigrationMarkerMap(storage);
  return map[targetKey] ?? null;
}

/**
 * Records an explicit factory reset / voluntary clear so legacy Orbit Actions
 * keys remain preserved for rollback without being automatically re-imported.
 */
export function markLegacyMigrationSuppressed(
  storage: KeyValueStorageLike,
  targetKey: string,
): boolean {
  return writeMigrationMarker(storage, targetKey, {
    status: "reset",
    at: new Date().toISOString(),
    schemaVersion: 1,
  });
}

/** Persist the reset tombstone before deleting current data. Never delete legacy/recovery keys. */
export function clearMigratedStorage(
  storage: KeyValueStorageLike,
  targetKey: string,
  backupKey?: string,
): boolean {
  try {
    if (!markLegacyMigrationSuppressed(storage, targetKey)) return false;
    // Keep the current state intact if removing the backup fails.
    if (backupKey) storage.removeItem(backupKey);
    storage.removeItem(targetKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears a previous reset marker so an explicit user-triggered rollback/re-import
 * can read legacy data again.
 */
export function clearLegacyMigrationSuppression(
  storage: KeyValueStorageLike,
  targetKey: string,
): boolean {
  try {
    const map = readMigrationMarkerMap(storage);
    if (!(targetKey in map)) return true;
    delete map[targetKey];
    if (Object.keys(map).length === 0) {
      storage.removeItem(STORAGE_KEYS.migrationState);
    } else {
      storage.setItem(STORAGE_KEYS.migrationState, JSON.stringify(map));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Non-destructive, idempotent read-and-migrate helper.
 * Copies valid legacy Orbit Actions JSON payloads to Saturnus Actio keys while:
 * - Keeping legacy keys intact so rollback remains completely safe.
 * - Never re-importing legacy data after an authorized reset marker is recorded.
 * - Never overwriting corrupted current payloads (copies them to recoveryKey when provided).
 * - Distinguishing empty storage, reset, invalid current/legacy payloads, and unavailable storage.
 */
export function readWithLegacyMigration(
  storage: KeyValueStorageLike,
  options: {
    targetKey: string;
    legacyKey: string;
    backupKey?: string;
    recoveryKey?: string;
    validate?: (parsed: Record<string, unknown>) => boolean;
    transformLegacy?: (raw: string) => string;
  },
): LegacyMigrationResult {
  const isValid = (raw: string): boolean => {
    const parsed = parseJsonObject(raw);
    if (!parsed) return false;
    return options.validate ? options.validate(parsed) : true;
  };

  try {
    const current = storage.getItem(options.targetKey);
    if (current !== null) {
      if (isValid(current)) {
        return { raw: current, migrated: false, source: "current" };
      }

      if (options.recoveryKey) {
        try {
          if (storage.getItem(options.recoveryKey) === null) {
            storage.setItem(options.recoveryKey, current);
          }
        } catch {
          // Best-effort preservation; never overwrite targetKey with legacy data.
        }
      }

      return { raw: null, migrated: false, source: "invalid-current" };
    }

    const marker = getLegacyMigrationMarker(storage, options.targetKey);
    if (marker?.status === "reset") {
      return { raw: null, migrated: false, source: "reset" };
    }

    const legacy = storage.getItem(options.legacyKey);
    if (!legacy) {
      return { raw: null, migrated: false, source: "none" };
    }

    if (!isValid(legacy)) {
      return { raw: null, migrated: false, source: "invalid-legacy" };
    }

    const migratedRaw = options.transformLegacy ? options.transformLegacy(legacy) : legacy;
    if (!isValid(migratedRaw)) return { raw: null, migrated: false, source: "invalid-legacy" };
    if (options.backupKey && !storage.getItem(options.backupKey)) {
      storage.setItem(options.backupKey, migratedRaw);
    }

    storage.setItem(options.targetKey, migratedRaw);
    writeMigrationMarker(storage, options.targetKey, {
      status: "migrated",
      at: new Date().toISOString(),
      schemaVersion: 1,
      legacyKey: options.legacyKey,
    });
    return { raw: migratedRaw, migrated: true, source: "legacy" };
  } catch {
    return { raw: null, migrated: false, source: "storage-unavailable" };
  }
}
