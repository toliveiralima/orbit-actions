import { useCallback, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { RadialMenu } from "./components/RadialMenu";
import type { OrbitActionId } from "./data/defaultActions";

const isTauriRuntime = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function App() {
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

    const onBlur = () => {
      void hideOverlay();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onBlur);
    };
  }, [hideOverlay]);

  return (
    <main data-theme="lunar">
      <RadialMenu
        silent={false}
        onExecute={executeAction}
        onCancel={() => void hideOverlay()}
      />
    </main>
  );
}
