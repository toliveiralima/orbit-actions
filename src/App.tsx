import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { RadialMenu } from "./components/RadialMenu";
import type { OrbitActionId } from "./data/defaultActions";

const isTauriRuntime = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function App() {
  const [openToken, setOpenToken] = useState(0);
  const [releaseToken, setReleaseToken] = useState(0);

  const hideOverlay = useCallback(async () => {
    if (isTauriRuntime()) {
      await invoke("hide_overlay").catch(() => undefined);
    }
  }, []);

  const executeAction = useCallback(async (actionId: OrbitActionId) => {
    if (isTauriRuntime()) {
      await invoke<string>("execute_poc_action", { actionId }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        void hideOverlay();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hideOverlay]);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    let active = true;
    const unlistenPromises = [
      listen("orbit://opened", () => {
        if (active) setOpenToken((n) => n + 1);
      }),
      listen("orbit://hold-released", () => {
        if (active) setReleaseToken((n) => n + 1);
      }),
    ];

    return () => {
      active = false;
      void Promise.all(unlistenPromises).then((fns) => {
        for (const unlisten of fns) {
          unlisten();
        }
      });
    };
  }, []);

  return (
    <main data-theme="lunar">
      <RadialMenu
        silent={false}
        openToken={openToken}
        releaseToken={releaseToken}
        onExecute={executeAction}
        onCancel={() => void hideOverlay()}
      />
    </main>
  );
}
