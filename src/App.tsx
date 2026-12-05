import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { RadialMenu } from "./components/RadialMenu";
import type { OrbitActionId } from "./data/defaultActions";

interface CursorPayload {
  x: number;
  y: number;
}

interface AppearancePayload {
  theme: "lunar" | "alchemy";
  silent: boolean;
}

export interface ReleaseEvent {
  token: number;
  x: number;
  y: number;
}

const isTauriRuntime = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function App() {
  const [openToken, setOpenToken] = useState(0);
  const [pointerPos, setPointerPos] = useState<CursorPayload | null>(null);
  const [releaseEvent, setReleaseEvent] = useState<ReleaseEvent | null>(null);
  const [appearance, setAppearance] = useState<AppearancePayload>({
    theme: "lunar",
    silent: false,
  });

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
    let releaseSeq = 0;
    const unlistenPromises = [
      listen("orbit://opened", () => {
        if (!active) return;
        setPointerPos(null);
        setOpenToken((n) => n + 1);
      }),
      listen<AppearancePayload>("orbit://appearance", (event) => {
        if (!active) return;
        setAppearance(event.payload);
      }),
      listen<CursorPayload>("orbit://cursor-move", (event) => {
        if (!active) return;
        setPointerPos(event.payload);
      }),
      listen<CursorPayload>("orbit://hold-released", (event) => {
        if (!active) return;
        releaseSeq += 1;
        setReleaseEvent({
          token: releaseSeq,
          x: event.payload.x,
          y: event.payload.y,
        });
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
    <main data-theme={appearance.theme} onContextMenu={(e) => e.preventDefault()}>
      <RadialMenu
        silent={appearance.silent}
        openToken={openToken}
        pointerPos={pointerPos}
        releaseEvent={releaseEvent}
        onExecute={executeAction}
        onCancel={() => void hideOverlay()}
      />
    </main>
  );
}
