use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

const MAX_CUSTOM_ICON_BYTES: usize = 512_000;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct RingActionConfig {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub native_action_id: Option<String>,
    pub label: String,
    pub hint: String,
    #[serde(rename = "type")]
    pub action_type: String,
    pub icon: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub custom_icon_data_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub custom_icon_name: Option<String>,
    pub target: String,
    pub parameters: String,
    pub restore_focus: bool,
    pub require_confirmation: bool,
    pub enabled: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub locked: Option<bool>,
}

impl Default for RingActionConfig {
    fn default() -> Self {
        Self {
            id: "slot-1".to_string(),
            native_action_id: None,
            label: "Posição livre".to_string(),
            hint: "Clique para configurar".to_string(),
            action_type: "empty".to_string(),
            icon: "empty".to_string(),
            custom_icon_data_url: None,
            custom_icon_name: None,
            target: String::new(),
            parameters: String::new(),
            restore_focus: false,
            require_confirmation: false,
            enabled: true,
            locked: None,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct ActivationConfig {
    pub method: String,
    pub global_shortcut: String,
    pub mouse_button: String,
    pub hold_threshold_ms: u64,
    pub drag_tolerance_px: i32,
    pub cancel_on_safe_center: bool,
    pub cancel_on_escape: bool,
    pub cancel_on_outside_click: bool,
}

impl Default for ActivationConfig {
    fn default() -> Self {
        Self {
            method: "both".to_string(),
            global_shortcut: "Ctrl+Alt+Space".to_string(),
            mouse_button: "right-hold".to_string(),
            hold_threshold_ms: 240,
            drag_tolerance_px: 10,
            cancel_on_safe_center: true,
            cancel_on_escape: true,
            cancel_on_outside_click: true,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct AppearanceConfig {
    pub theme: String,
    pub silent: bool,
    pub reduced_motion: bool,
    pub show_labels: bool,
    pub opacity: f64,
    pub preview_scale: u16,
}

impl Default for AppearanceConfig {
    fn default() -> Self {
        Self {
            theme: "lunar".to_string(),
            silent: false,
            reduced_motion: false,
            show_labels: true,
            opacity: 1.0,
            preview_scale: 100,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct PreferencesConfig {
    pub start_with_windows: bool,
    pub show_onboarding_on_first_run: bool,
    pub onboarding_completed: bool,
    pub language: String,
}

impl Default for PreferencesConfig {
    fn default() -> Self {
        Self {
            start_with_windows: false,
            show_onboarding_on_first_run: true,
            onboarding_completed: false,
            language: "pt-BR".to_string(),
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct OrbitConfig {
    pub schema_version: u32,
    pub slot_count: u8,
    pub slots: Vec<RingActionConfig>,
    pub slot_archive: HashMap<String, RingActionConfig>,
    pub activation: ActivationConfig,
    pub appearance: AppearanceConfig,
    pub preferences: PreferencesConfig,
}

impl Default for OrbitConfig {
    fn default() -> Self {
        Self {
            schema_version: 1,
            slot_count: 8,
            slots: default_slots(),
            slot_archive: HashMap::new(),
            activation: ActivationConfig::default(),
            appearance: AppearanceConfig::default(),
            preferences: PreferencesConfig::default(),
        }
    }
}

pub fn default_empty_slot(index: usize) -> RingActionConfig {
    RingActionConfig {
        id: format!("slot-{}", index + 1),
        ..RingActionConfig::default()
    }
}

pub fn default_slots() -> Vec<RingActionConfig> {
    vec![
        RingActionConfig {
            id: "copy".to_string(),
            native_action_id: Some("copy".to_string()),
            label: "Copiar".to_string(),
            hint: "Ctrl + C na seleção".to_string(),
            action_type: "keyboard-shortcut".to_string(),
            icon: "copy".to_string(),
            target: "Ctrl+C".to_string(),
            restore_focus: true,
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "search".to_string(),
            native_action_id: Some("search".to_string()),
            label: "Buscar".to_string(),
            hint: "Localizar na janela".to_string(),
            action_type: "global-search".to_string(),
            icon: "search".to_string(),
            target: "Janela ativa (Ctrl+F) ou Pesquisa do Windows".to_string(),
            parameters: "fallback:Win+S".to_string(),
            restore_focus: true,
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "capture".to_string(),
            native_action_id: Some("capture".to_string()),
            label: "Capturar".to_string(),
            hint: "Recorte de tela".to_string(),
            action_type: "system-tool".to_string(),
            icon: "capture".to_string(),
            target: "snipping-tool".to_string(),
            parameters: "ms-screenclip:".to_string(),
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "new-note".to_string(),
            native_action_id: Some("new-note".to_string()),
            label: "Nova nota".to_string(),
            hint: "Bloco de Notas".to_string(),
            action_type: "system-tool".to_string(),
            icon: "new-note".to_string(),
            target: "notepad".to_string(),
            parameters: "notepad.exe".to_string(),
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "paste".to_string(),
            native_action_id: Some("paste".to_string()),
            label: "Colar".to_string(),
            hint: "Ctrl + V no local".to_string(),
            action_type: "keyboard-shortcut".to_string(),
            icon: "paste".to_string(),
            target: "Ctrl+V".to_string(),
            restore_focus: true,
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "folder".to_string(),
            native_action_id: Some("folder".to_string()),
            label: "Pasta".to_string(),
            hint: "Abrir Downloads".to_string(),
            action_type: "open-directory".to_string(),
            icon: "folder".to_string(),
            target: "%USERPROFILE%\\Downloads".to_string(),
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "undo".to_string(),
            native_action_id: Some("undo".to_string()),
            label: "Desfazer".to_string(),
            hint: "Ctrl + Z na janela".to_string(),
            action_type: "keyboard-shortcut".to_string(),
            icon: "undo".to_string(),
            target: "Ctrl+Z".to_string(),
            restore_focus: true,
            ..RingActionConfig::default()
        },
        RingActionConfig {
            id: "open-link".to_string(),
            native_action_id: Some("open-link".to_string()),
            label: "Abrir link".to_string(),
            hint: "URL copiada ou Web".to_string(),
            action_type: "open-url".to_string(),
            icon: "open-link".to_string(),
            target: "clipboard".to_string(),
            parameters: "fallback:https://www.google.com".to_string(),
            ..RingActionConfig::default()
        },
    ]
}

fn sanitize_slot(
    mut slot: RingActionConfig,
    index: usize,
    fallback: Option<&RingActionConfig>,
) -> RingActionConfig {
    let valid_type = matches!(
        slot.action_type.as_str(),
        "open-url"
            | "keyboard-shortcut"
            | "system-tool"
            | "open-directory"
            | "custom-command"
            | "global-search"
            | "empty"
    );
    if !valid_type {
        return fallback
            .cloned()
            .unwrap_or_else(|| default_empty_slot(index));
    }

    if slot.id.trim().is_empty() {
        slot.id = fallback
            .map(|s| s.id.clone())
            .unwrap_or_else(|| format!("slot-{}", index + 1));
    }

    let valid_icon = slot
        .custom_icon_data_url
        .as_deref()
        .map(str::trim)
        .filter(|url| {
            !url.is_empty()
                && url.len() <= MAX_CUSTOM_ICON_BYTES
                && url.starts_with("data:image/")
                && !url.chars().any(char::is_control)
        })
        .map(ToString::to_string);

    if valid_icon.is_none() {
        slot.custom_icon_data_url = None;
        slot.custom_icon_name = None;
    } else {
        slot.custom_icon_data_url = valid_icon;
    }

    slot
}

impl OrbitConfig {
    pub fn sanitized(mut self) -> Self {
        self.schema_version = 1;

        self.slot_count = match self.slot_count {
            4 | 6 | 8 => self.slot_count,
            _ => 8,
        };

        let defaults = default_slots();
        let target_len = usize::from(self.slot_count);
        let mut clean_slots = Vec::with_capacity(target_len);

        for i in 0..target_len {
            let fallback = defaults.get(i);
            let slot = if i < self.slots.len() {
                sanitize_slot(self.slots[i].clone(), i, fallback)
            } else {
                fallback.cloned().unwrap_or_else(|| default_empty_slot(i))
            };
            clean_slots.push(slot);
        }
        self.slots = clean_slots;

        let mut clean_archive = HashMap::new();
        for (key, slot) in self.slot_archive {
            if let Ok(idx) = key.parse::<usize>() {
                if idx < 8 {
                    clean_archive.insert(key, sanitize_slot(slot, idx, defaults.get(idx)));
                }
            }
        }
        self.slot_archive = clean_archive;

        if !matches!(
            self.activation.method.as_str(),
            "keyboard" | "mouse" | "both"
        ) {
            self.activation.method = "both".to_string();
        }
        if !matches!(
            self.activation.mouse_button.as_str(),
            "right-hold" | "middle-click" | "xbutton1" | "xbutton2"
        ) {
            self.activation.mouse_button = "right-hold".to_string();
        }
        if self.activation.global_shortcut.trim().is_empty() {
            self.activation.global_shortcut = "Ctrl+Alt+Space".to_string();
        }
        self.activation.hold_threshold_ms = self.activation.hold_threshold_ms.clamp(120, 600);
        self.activation.drag_tolerance_px = self.activation.drag_tolerance_px.clamp(4, 32);

        self.appearance.theme = if self.appearance.theme == "alchemy" {
            "alchemy".to_string()
        } else {
            "lunar".to_string()
        };
        let raw_opacity = if self.appearance.opacity.is_finite() {
            self.appearance.opacity.clamp(0.1, 1.0)
        } else {
            1.0
        };
        self.appearance.opacity = (raw_opacity * 100.0).round() / 100.0;
        self.appearance.preview_scale = match self.appearance.preview_scale {
            100 | 125 | 150 => self.appearance.preview_scale,
            _ => 100,
        };

        self.preferences.language = "pt-BR".to_string();
        self
    }
}

pub fn resolve_config_path() -> PathBuf {
    if let Ok(appdata) = std::env::var("APPDATA") {
        let trimmed = appdata.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed)
                .join("OrbitActions")
                .join("config.json");
        }
    }
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        let trimmed = local.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed)
                .join("OrbitActions")
                .join("config.json");
        }
    }
    std::env::temp_dir()
        .join("OrbitActions")
        .join("config.json")
}

pub fn load_config_from_path(path: &Path) -> OrbitConfig {
    let Ok(raw) = fs::read_to_string(path) else {
        return OrbitConfig::default();
    };
    let Ok(parsed) = serde_json::from_str::<OrbitConfig>(&raw) else {
        return OrbitConfig::default();
    };
    if parsed.schema_version != 1 {
        return OrbitConfig::default();
    }
    parsed.sanitized()
}

pub fn save_config_to_path(path: &Path, config: OrbitConfig) -> Result<OrbitConfig, String> {
    let sanitized = config.sanitized();
    let Some(parent) = path.parent() else {
        return Err("Invalid config directory path".to_string());
    };
    fs::create_dir_all(parent).map_err(|e| format!("Failed to create config directory: {e}"))?;

    let payload = serde_json::to_string_pretty(&sanitized)
        .map_err(|e| format!("Failed to serialize configuration: {e}"))?;

    let tmp_path = path.with_extension("json.tmp");
    fs::write(&tmp_path, payload.as_bytes())
        .map_err(|e| format!("Failed to write temporary config file: {e}"))?;

    if fs::rename(&tmp_path, path).is_err() {
        if path.exists() {
            let _ = fs::remove_file(path);
        }
        if let Err(err) = fs::rename(&tmp_path, path) {
            let _ = fs::remove_file(&tmp_path);
            fs::write(path, payload.as_bytes())
                .map_err(|write_err| format!("Failed to save configuration: {err}; {write_err}"))?;
        }
    }

    Ok(sanitized)
}

pub fn load_config_from_disk() -> OrbitConfig {
    load_config_from_path(&resolve_config_path())
}

pub fn save_config_to_disk(config: OrbitConfig) -> Result<OrbitConfig, String> {
    save_config_to_path(&resolve_config_path(), config)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_preserves_eight_clockwise_actions() {
        let cfg = OrbitConfig::default();
        assert_eq!(cfg.schema_version, 1);
        assert_eq!(cfg.slot_count, 8);
        let ids: Vec<&str> = cfg.slots.iter().map(|s| s.id.as_str()).collect();
        assert_eq!(
            ids,
            vec![
                "copy",
                "search",
                "capture",
                "new-note",
                "paste",
                "folder",
                "undo",
                "open-link"
            ]
        );
        assert_eq!(cfg.activation.global_shortcut, "Ctrl+Alt+Space");
        assert_eq!(cfg.activation.hold_threshold_ms, 240);
        assert_eq!(cfg.activation.drag_tolerance_px, 10);
        assert_eq!(cfg.appearance.theme, "lunar");
    }

    #[test]
    fn sanitized_clamps_bounds_and_rejects_unsafe_custom_icons() {
        let mut cfg = OrbitConfig {
            slot_count: 5,
            activation: ActivationConfig {
                hold_threshold_ms: 50,
                drag_tolerance_px: 99,
                method: "voice".to_string(),
                mouse_button: "invalid".to_string(),
                ..Default::default()
            },
            appearance: AppearanceConfig {
                theme: "neon".to_string(),
                opacity: 0.01,
                preview_scale: 200,
                ..Default::default()
            },
            ..Default::default()
        };
        cfg.slots[0].custom_icon_data_url = Some("javascript:alert(1)".to_string());
        cfg.slots[1].custom_icon_data_url = Some("data:image/png;base64,AAAA".to_string());

        let clean = cfg.sanitized();
        assert_eq!(clean.slot_count, 8);
        assert_eq!(clean.activation.hold_threshold_ms, 120);
        assert_eq!(clean.activation.drag_tolerance_px, 32);
        assert_eq!(clean.activation.method, "both");
        assert_eq!(clean.activation.mouse_button, "right-hold");
        assert_eq!(clean.appearance.theme, "lunar");
        assert_eq!(clean.appearance.opacity, 0.1);
        assert_eq!(clean.appearance.preview_scale, 100);
        assert_eq!(clean.slots[0].custom_icon_data_url, None);
        assert_eq!(
            clean.slots[1].custom_icon_data_url.as_deref(),
            Some("data:image/png;base64,AAAA")
        );
    }

    #[test]
    fn save_and_load_round_trip_and_corrupt_fallback() {
        let dir =
            std::env::temp_dir().join(format!("orbit_actions_cfg_test_{}", std::process::id()));
        let file = dir.join("config.json");

        let mut cfg = OrbitConfig {
            slot_count: 6,
            appearance: AppearanceConfig {
                theme: "alchemy".to_string(),
                silent: true,
                opacity: 0.75,
                ..Default::default()
            },
            activation: ActivationConfig {
                hold_threshold_ms: 320,
                ..Default::default()
            },
            ..Default::default()
        };
        cfg.slots.truncate(6);

        let saved = save_config_to_path(&file, cfg).expect("save config should succeed");
        assert_eq!(saved.slot_count, 6);

        let loaded = load_config_from_path(&file);
        assert_eq!(loaded.slot_count, 6);
        assert_eq!(loaded.appearance.theme, "alchemy");
        assert!(loaded.appearance.silent);
        assert_eq!(loaded.appearance.opacity, 0.75);
        assert_eq!(loaded.activation.hold_threshold_ms, 320);

        fs::write(&file, "{broken json").expect("write corrupt fixture");
        let fallback = load_config_from_path(&file);
        assert_eq!(fallback.slot_count, 8);
        assert_eq!(fallback.appearance.theme, "lunar");

        let _ = fs::remove_dir_all(&dir);
    }
}
