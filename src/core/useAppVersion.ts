import { getVersion } from "@tauri-apps/api/app";
import { useEffect, useState } from "react";
import packageMetadata from "../../package.json";
import { isTauriRuntime } from "./platformAdapter";

export interface AppVersion {
  version: string;
  error: string | null;
}

export function useAppVersion(): AppVersion {
  const [version, setVersion] = useState(packageMetadata.version);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    let active = true;
    void getVersion().then(
      (nativeVersion) => {
        if (active) setVersion(nativeVersion);
      },
      (reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error ? reason.message : String(reason),
          );
        }
      },
    );

    return () => {
      active = false;
    };
  }, []);

  return { version, error };
}
