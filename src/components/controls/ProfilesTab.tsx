import { useState } from "react";
import { createDefaultSlots } from "../../core/configStore";
import type { OrbitConfigV1 } from "../../core/types";
import type { OrbitWorkspaceState, RingProfile } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";
import { OrbitConfirmModal } from "../OrbitConfirmModal";
import { RadialMenu } from "../RadialMenu";

interface ProfilesTabProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string, undoAction?: () => void) => void;
  onSelectProfile: (profileId: string) => void;
}

export function ProfilesTab({
  config,
  workspace,
  onUpdateWorkspace,
  onSelectProfile,
}: ProfilesTabProps) {
  const { l } = useLanguage();
  const [inspectedProfileId, setInspectedProfileId] = useState(workspace.activeProfileId);
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileExe, setNewProfileExe] = useState("");
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editExe, setEditExe] = useState("");
  const [editInherit, setEditInherit] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<RingProfile | null>(null);

  const inspectedProfile =
    workspace.profiles.find((p) => p.id === inspectedProfileId) ?? workspace.profiles[0];

  const handleCreateProfile = () => {
    const name = newProfileName.trim();
    if (!name) return;
    const id = `prof-${Date.now()}`;
    const created: RingProfile = {
      id,
      name,
      category: newProfileExe.trim() ? "app" : "manual",
      executables: newProfileExe
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      description: l("Perfil personalizado criado localmente.", "Custom profile created locally."),
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 8,
      slots: createDefaultSlots(),
      pinnedUniversalSlotIds: ["copy", "paste"],
    };
    onUpdateWorkspace(
      { ...workspace, profiles: [...workspace.profiles, created] },
      l(`Perfil "${name}" criado.`, `Profile "${name}" created.`),
    );
    setInspectedProfileId(id);
    setNewProfileName("");
    setNewProfileExe("");
  };

  const handleDuplicateProfile = (profile: RingProfile) => {
    const copy: RingProfile = {
      ...profile,
      id: `prof-${Date.now()}`,
      name: `${profile.name} (${l("cópia", "copy")})`,
      slots: profile.slots.map((s) => ({ ...s })),
    };
    onUpdateWorkspace(
      { ...workspace, profiles: [...workspace.profiles, copy] },
      l(`Perfil duplicado como "${copy.name}".`, `Profile duplicated as "${copy.name}".`),
    );
    setInspectedProfileId(copy.id);
  };

  const startEditing = (profile: RingProfile) => {
    setEditingProfileId(profile.id);
    setEditName(profile.name);
    setEditDesc(profile.description);
    setEditExe(profile.executables.join(", "));
    setEditInherit(profile.inheritFromGlobal);
  };

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingProfileId) return;
    const trimmedName = editName.trim();
    if (!trimmedName) return;
    const executables = editExe
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateWorkspace(
      {
        ...workspace,
        profiles: workspace.profiles.map((p) =>
          p.id === editingProfileId
            ? {
                ...p,
                name: trimmedName,
                description: editDesc.trim() || p.description,
                executables,
                category: p.id === "global" ? "global" : executables.length > 0 ? "app" : "manual",
                inheritFromGlobal: p.id === "global" ? false : editInherit,
              }
            : p,
        ),
      },
      l(`Perfil "${trimmedName}" atualizado.`, `Profile "${trimmedName}" updated.`),
    );
    setEditingProfileId(null);
  };

  const handleToggleEnabled = (profile: RingProfile) => {
    if (profile.id === "global") return;
    const nextEnabled = !profile.enabled;
    onUpdateWorkspace(
      {
        ...workspace,
        profiles: workspace.profiles.map((p) =>
          p.id === profile.id ? { ...p, enabled: nextEnabled } : p,
        ),
      },
      nextEnabled
        ? l(`Perfil "${profile.name}" ativado.`, `Profile "${profile.name}" enabled.`)
        : l(`Perfil "${profile.name}" desativado.`, `Profile "${profile.name}" disabled.`),
    );
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete || pendingDelete.id === "global") {
      setPendingDelete(null);
      return;
    }
    const target = pendingDelete;
    const prevProfiles = workspace.profiles;
    const prevActiveId = workspace.activeProfileId;
    const nextProfiles = prevProfiles.filter((p) => p.id !== target.id);
    const nextActiveId = prevActiveId === target.id ? "global" : prevActiveId;

    onUpdateWorkspace(
      {
        ...workspace,
        profiles: nextProfiles,
        activeProfileId: nextActiveId,
      },
      l(`Perfil "${target.name}" excluído.`, `Profile "${target.name}" deleted.`),
      () => {
        onUpdateWorkspace(
          {
            ...workspace,
            profiles: prevProfiles,
            activeProfileId: prevActiveId,
          },
          l(`Perfil "${target.name}" restaurado.`, `Profile "${target.name}" restored.`),
        );
      },
    );

    if (inspectedProfileId === target.id) {
      setInspectedProfileId(nextActiveId);
    }
    if (editingProfileId === target.id) {
      setEditingProfileId(null);
    }
    if (prevActiveId === target.id) {
      onSelectProfile("global");
    }
    setPendingDelete(null);
  };

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Lista de perfis por aplicativo", "Per-app profile list")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">{l("Perfis por contexto", "Context profiles")}</h2>
            <p className="panel-desc">
              {l(
                `${workspace.profiles.length} perfis prontos com herança do perfil global e ações universais fixadas.`,
                `${workspace.profiles.length} ready-to-use profiles with global inheritance and pinned universal actions.`,
              )}
            </p>
          </div>
        </div>

        <div className="toggle-row" style={{ paddingTop: 2 }}>
          <div className="toggle-copy">
            <span className="toggle-title" id="profiles-tab-toggle-1">
              {l("Troca automática conforme aplicativo ativo", "Auto-switch by active application")}
            </span>
            <span className="toggle-desc">
              {l(
                "Muda o anel automaticamente ao alternar entre navegador, VS Code, Excel e outros apps.",
                "Automatically switches the ring when moving between browser, VS Code, Excel, and other apps.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="profiles-tab-toggle-1"
            className="switch"
            aria-checked={workspace.autoSwitchProfiles}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                autoSwitchProfiles: !workspace.autoSwitchProfiles,
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row" style={{ paddingTop: 2 }}>
          <div className="toggle-copy">
            <span className="toggle-title" id="profiles-tab-toggle-2">
              {l("Pausar automaticamente em tela cheia", "Auto-pause in fullscreen")}
            </span>
            <span className="toggle-desc">
              {l(
                "Evita interferir em jogos, vídeos ou apresentações em fullscreen.",
                "Prevents interference during fullscreen games, videos, or presentations.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="profiles-tab-toggle-2"
            className="switch"
            aria-checked={workspace.fullscreenPause}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                fullscreenPause: !workspace.fullscreenPause,
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="item-list" style={{ maxHeight: 360, overflowY: "auto" }}>
          {workspace.profiles.map((profile) => (
            <div
              key={profile.id}
              className="item-row"
              data-active={inspectedProfile?.id === profile.id}
              style={{ opacity: profile.enabled ? 1 : 0.65 }}
            >
              <button
                type="button"
                className="item-row-main"
                style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer" }}
                onClick={() => setInspectedProfileId(profile.id)}
              >
                <div className="item-row-copy">
                  <span className="item-row-title">
                    {profile.name}
                    {workspace.activeProfileId === profile.id ? ` · ${l("Ativo", "Active")}` : ""}
                    {!profile.enabled ? ` · ${l("Pausado", "Paused")}` : ""}
                  </span>
                  <span className="item-row-sub">
                    {profile.executables.length > 0
                      ? profile.executables.join(", ")
                      : l("Global / seleção manual", "Global / manual selection")}{" "}
                    · {profile.slotCount} {l("posições", "slots")}
                  </span>
                </div>
              </button>
              <div className="item-row-actions">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => onSelectProfile(profile.id)}
                >
                  {l("Usar", "Use")}
                </button>
              </div>
            </div>
          ))}
        </div>

        <hr className="hairline-divider" style={{ margin: "4px 0" }} />

        <div className="field-row">
          <input
            id="profiles-tab-field-1"
            className="input"
            placeholder={l("Nome do novo perfil...", "New profile name...")}
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
          />
          <div className="ring-reorder-group">
            <input
              id="profiles-tab-field-2"
              className="input input--mono"
              style={{ flex: 1 }}
              placeholder={l("Ex.: blender.exe", "e.g., blender.exe")}
              value={newProfileExe}
              onChange={(e) => setNewProfileExe(e.target.value)}
            />
            <button type="button" className="btn btn--sm" onClick={handleCreateProfile}>
              {l("+ Criar", "+ Create")}
            </button>
          </div>
        </div>
      </section>

      {inspectedProfile && (
        <section className="panel form-stack" aria-label={l("Prévia da roda do perfil", "Profile ring preview")}>
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">
                {l(`Roda de ${inspectedProfile.name}`, `${inspectedProfile.name} Ring`)}
              </h2>
              <p className="panel-desc">{inspectedProfile.description}</p>
            </div>
            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => startEditing(inspectedProfile)}
              >
                {l("Editar", "Edit")}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => handleDuplicateProfile(inspectedProfile)}
              >
                {l("Duplicar", "Duplicate")}
              </button>
              {inspectedProfile.id !== "global" && (
                <button
                  type="button"
                  className="btn btn--sm lib-danger-text"
                  onClick={() => setPendingDelete(inspectedProfile)}
                >
                  {l("Excluir", "Delete")}
                </button>
              )}
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onSelectProfile(inspectedProfile.id)}
              >
                {l("Ativar no editor", "Activate in editor")}
              </button>
            </div>
          </div>

          {editingProfileId === inspectedProfile.id && (
            <form className="notice form-stack" onSubmit={handleSaveEdit}>
              <span className="notice-title">
                {l("Editar detalhes do perfil", "Edit profile details")}
              </span>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="prof-edit-name">
                    {l("Nome", "Name")}
                  </label>
                  <input
                    id="prof-edit-name"
                    className="input"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                {inspectedProfile.id !== "global" && (
                  <div className="field">
                    <label className="field-label" htmlFor="prof-edit-exe">
                      {l("Executáveis", "Executables")}
                    </label>
                    <input
                      id="prof-edit-exe"
                      className="input input--mono"
                      placeholder="code.exe, notepad.exe"
                      value={editExe}
                      onChange={(e) => setEditExe(e.target.value)}
                    />
                  </div>
                )}
              </div>
              <div className="field">
                <label className="field-label" htmlFor="prof-edit-desc">
                  {l("Descrição", "Description")}
                </label>
                <input
                  id="prof-edit-desc"
                  className="input"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>
              {inspectedProfile.id !== "global" && (
                <label className="checkbox-row">
                  <input
                    id="profiles-tab-field-3"
                    type="checkbox"
                    checked={editInherit}
                    onChange={(e) => setEditInherit(e.target.checked)}
                  />
                  <span>
                    {l(
                      "Herdar ações universais do perfil global",
                      "Inherit universal actions from global profile",
                    )}
                  </span>
                </label>
              )}
              <div className="ring-reorder-group">
                <button type="submit" className="btn btn--primary btn--sm">
                  {l("Salvar perfil", "Save profile")}
                </button>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => setEditingProfileId(null)}
                >
                  {l("Cancelar", "Cancel")}
                </button>
              </div>
            </form>
          )}

          {inspectedProfile.id !== "global" && (
            <div className="toggle-row" style={{ paddingTop: 0 }}>
              <div className="toggle-copy">
                <span className="toggle-title" id="profiles-tab-toggle-3">
                  {l("Perfil ativo para troca automática", "Profile enabled for auto-switch")}
                </span>
                <span className="toggle-desc">
                  {l(
                    "Quando desativado, permanece salvo sem ser selecionado automaticamente.",
                    "When disabled, stays saved without being auto-selected.",
                  )}
                </span>
              </div>
              <button
                type="button"
                role="switch"
            aria-labelledby="profiles-tab-toggle-3"
                className="switch"
                aria-checked={inspectedProfile.enabled}
                onClick={() => handleToggleEnabled(inspectedProfile)}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          )}

          <div className="ring-canvas-well">
            <RadialMenu
              variant="editor"
              silent={config.appearance.silent}
              theme={config.appearance.theme}
              showLabels={config.appearance.showLabels}
              opacity={config.appearance.opacity}
              openToken={0}
              slots={inspectedProfile.slots}
              slotCount={inspectedProfile.slotCount}
              onCancel={() => undefined}
            />
          </div>

          <div className="meta-inline">
            <span>
              {l("Categoria", "Category")}: {inspectedProfile.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {l("Herança do global", "Global inheritance")}:{" "}
              {inspectedProfile.inheritFromGlobal
                ? l("Ativada", "Enabled")
                : l("Independente", "Independent")}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {l("Ações fixas universais", "Pinned universal actions")}:{" "}
              {inspectedProfile.pinnedUniversalSlotIds.join(", ") || l("Nenhuma", "None")}
            </span>
          </div>
        </section>
      )}

      <OrbitConfirmModal
        open={pendingDelete !== null}
        tone="danger"
        title={
          pendingDelete
            ? l(`Excluir perfil "${pendingDelete.name}"?`, `Delete profile "${pendingDelete.name}"?`)
            : ""
        }
        description={l(
          "O perfil será removido localmente. Você pode desfazer imediatamente pelo aviso exibido após a exclusão.",
          "This profile will be removed locally. You can undo immediately from the notice shown after deletion.",
        )}
        confirmLabel={l("Excluir perfil", "Delete profile")}
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
