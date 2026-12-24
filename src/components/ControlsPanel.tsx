import { useState } from "react";
import type { OrbitConfigV1, PlatformCapabilities } from "../core/types";
import type { OrbitWorkspaceState } from "../core/workspaceStore";
import { useLanguage } from "../locales/LanguageContext";
import { GesturesTab } from "./controls/GesturesTab";
import { MouseKeyboardTab } from "./controls/MouseKeyboardTab";
import { OrbitDialTab } from "./controls/OrbitDialTab";
import { ProfilesTab } from "./controls/ProfilesTab";
import { OrbitTabs } from "./OrbitTabs";

type ControlsTab = "triggers" | "profiles" | "gestures" | "dial";

interface ControlsPanelProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  initialTab?: ControlsTab;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onSelectProfile: (profileId: string) => void;
  onOpenPrivacy: () => void;
}

export function ControlsPanel({
  config,
  workspace,
  capabilities,
  initialTab = "triggers",
  onUpdateConfig,
  onUpdateWorkspace,
  onSelectProfile,
  onOpenPrivacy,
}: ControlsPanelProps) {
  const { l } = useLanguage();
  const [tab, setTab] = useState<ControlsTab>(initialTab);

  return (
    <div>
      <OrbitTabs
        ariaLabel={l("Subáreas de Controles", "Controls sections")}
        activeId={tab}
        onSelect={setTab}
        items={[
          { id: "triggers", label: l("Mouse e Teclado", "Mouse & Keyboard") },
          { id: "profiles", label: l(`Perfis (${workspace.profiles.length})`, `Profiles (${workspace.profiles.length})`) },
          { id: "gestures", label: l("Gestos (8 direções)", "Gestures (8 directions)") },
          { id: "dial", label: "Saturnus Ring" },
        ]}
      />

      {tab === "triggers" && (
        <MouseKeyboardTab
          config={config}
          workspace={workspace}
          capabilities={capabilities}
          onUpdateConfig={onUpdateConfig}
          onUpdateWorkspace={onUpdateWorkspace}
          onOpenPrivacy={onOpenPrivacy}
        />
      )}

      {tab === "profiles" && (
        <ProfilesTab
          config={config}
          workspace={workspace}
          onUpdateWorkspace={onUpdateWorkspace}
          onSelectProfile={onSelectProfile}
        />
      )}

      {tab === "gestures" && (
        <GesturesTab workspace={workspace} onUpdateWorkspace={onUpdateWorkspace} />
      )}

      {tab === "dial" && (
        <OrbitDialTab workspace={workspace} onUpdateWorkspace={onUpdateWorkspace} />
      )}
    </div>
  );
}
