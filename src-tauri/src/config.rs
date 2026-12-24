use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

const MAX_CUSTOM_ICON_BYTES: usize = 96_000;

const ALLOWED_ICON_PREFIXES: &[&str] = &[
    "data:image/png;base64,",
    "data:image/jpeg;base64,",
    "data:image/webp;base64,",
    "data:image/x-icon;base64,",
    "data:image/vnd.microsoft.icon;base64,",
    "data:image/svg+xml;base64,",
];

fn decode_base64_utf8(input: &str) -> Option<String> {
    if input.is_empty() || !input.len().is_multiple_of(4) {
        return None;
    }

    let mut out = Vec::with_capacity((input.len() / 4) * 3);
    let bytes = input.as_bytes();
    let (chunks, remainder) = bytes.as_chunks::<4>();
    if !remainder.is_empty() {
        return None;
    }
    for chunk in chunks {
        let mut vals = [0u8; 4];
        let mut pad = 0usize;
        for (i, &b) in chunk.iter().enumerate() {
            vals[i] = match b {
                b'A'..=b'Z' => b - b'A',
                b'a'..=b'z' => b - b'a' + 26,
                b'0'..=b'9' => b - b'0' + 52,
                b'+' => 62,
                b'/' => 63,
                b'=' if i >= 2 => {
                    pad += 1;
                    0
                }
                _ => return None,
            };
        }
        if pad == 2 && chunk[2] != b'=' {
            return None;
        }
        out.push((vals[0] << 2) | (vals[1] >> 4));
        if pad < 2 {
            out.push((vals[1] << 4) | (vals[2] >> 2));
        }
        if pad == 0 {
            out.push((vals[2] << 6) | vals[3]);
        }
    }

    String::from_utf8(out).ok()
}

fn has_inline_event_handler(lower_svg: &str) -> bool {
    let bytes = lower_svg.as_bytes();
    let len = bytes.len();
    let mut i = 0;
    while i + 3 < len {
        let is_boundary = i == 0
            || bytes[i - 1].is_ascii_whitespace()
            || matches!(bytes[i - 1], b'<' | b'/' | b'"' | b'\'');
        if is_boundary && bytes[i] == b'o' && bytes[i + 1] == b'n' {
            let mut j = i + 2;
            while j < len && bytes[j].is_ascii_alphabetic() {
                j += 1;
            }
            if j > i + 2 {
                let mut k = j;
                while k < len && bytes[k].is_ascii_whitespace() {
                    k += 1;
                }
                if k < len && bytes[k] == b'=' {
                    return true;
                }
            }
        }
        i += 1;
    }
    false
}

fn is_safe_static_svg(svg: &str) -> bool {
    let trimmed = svg.trim();
    if trimmed.is_empty() {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    if !lower.contains("<svg") || !lower.contains("</svg>") {
        return false;
    }

    const FORBIDDEN_SUBSTRINGS: &[&str] = &[
        "<script",
        "<foreignobject",
        "<iframe",
        "<object",
        "<embed",
        "<link",
        "<meta",
        "javascript:",
        "vbscript:",
        "data:text/html",
        "http://",
        "https://",
        "href=\"//",
        "href='//",
        "url(//",
        "url(\"//",
        "url('//",
    ];

    if FORBIDDEN_SUBSTRINGS.iter().any(|pat| lower.contains(pat)) {
        return false;
    }

    !has_inline_event_handler(&lower)
}

pub fn is_safe_custom_icon_data_url(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.is_empty()
        || trimmed.len() > MAX_CUSTOM_ICON_BYTES
        || trimmed.chars().any(char::is_control)
    {
        return false;
    }

    let Some(prefix) = ALLOWED_ICON_PREFIXES
        .iter()
        .find(|prefix| trimmed.starts_with(**prefix))
    else {
        return false;
    };

    let payload = &trimmed[prefix.len()..];
    if payload.is_empty()
        || !payload
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'='))
    {
        return false;
    }

    if *prefix == "data:image/svg+xml;base64," {
        let Some(decoded) = decode_base64_utf8(payload) else {
            return false;
        };
        return is_safe_static_svg(&decoded);
    }

    true
}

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
        .filter(|url| is_safe_custom_icon_data_url(url))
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

        self.appearance.theme = match self.appearance.theme.as_str() {
            "lunar" | "alchemy" | "light" | "system" | "high-contrast" => self.appearance.theme,
            _ => "lunar".to_string(),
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

        self.preferences.language = match self.preferences.language.as_str() {
            "en-US" => "en-US".to_string(),
            _ => "pt-BR".to_string(),
        };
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

const MAX_WORKSPACE_BYTES: usize = 512 * 1024;

pub fn resolve_workspace_path() -> PathBuf {
    resolve_config_path().with_file_name("workspace.json")
}

pub fn load_workspace_json_from_path(path: &Path) -> Option<String> {
    let raw = fs::read_to_string(path).ok()?;
    if raw.len() > MAX_WORKSPACE_BYTES {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&raw).ok()?;
    if !parsed.is_object() {
        return None;
    }
    Some(raw)
}

pub fn save_workspace_json_to_path(path: &Path, payload: &str) -> Result<(), String> {
    if payload.len() > MAX_WORKSPACE_BYTES {
        return Err("Workspace payload exceeds 512 KB limit.".to_string());
    }
    let parsed: serde_json::Value = serde_json::from_str(payload)
        .map_err(|e| format!("Invalid workspace JSON payload: {e}"))?;
    if !parsed.is_object() {
        return Err("Workspace JSON root must be an object.".to_string());
    }

    let Some(parent) = path.parent() else {
        return Err("Invalid workspace directory path".to_string());
    };
    fs::create_dir_all(parent).map_err(|e| format!("Failed to create workspace directory: {e}"))?;

    let tmp_path = path.with_extension("json.tmp");
    fs::write(&tmp_path, payload.as_bytes())
        .map_err(|e| format!("Failed to write temporary workspace file: {e}"))?;

    if fs::rename(&tmp_path, path).is_err() {
        if path.exists() {
            let _ = fs::remove_file(path);
        }
        if let Err(err) = fs::rename(&tmp_path, path) {
            let _ = fs::remove_file(&tmp_path);
            fs::write(path, payload.as_bytes()).map_err(|write_err| {
                format!("Failed to save workspace state: {err}; {write_err}")
            })?;
        }
    }

    Ok(())
}

pub fn clear_workspace_json_at_path(path: &Path) -> Result<(), String> {
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(format!("Failed to clear workspace file: {e}")),
    }
}

pub fn load_workspace_json_from_disk() -> Option<String> {
    load_workspace_json_from_path(&resolve_workspace_path())
}

pub fn save_workspace_json_to_disk(payload: &str) -> Result<(), String> {
    save_workspace_json_to_path(&resolve_workspace_path(), payload)
}

pub fn clear_workspace_json_on_disk() -> Result<(), String> {
    clear_workspace_json_at_path(&resolve_workspace_path())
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
    fn custom_icon_validator_allows_static_svg_and_blocks_active_or_disallowed_icons() {
        // Static SVG: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>
        let safe_svg = "data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiPjxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjgiLz48L3N2Zz4=";
        assert!(is_safe_custom_icon_data_url(safe_svg));

        // Malicious SVG: <svg><script>alert(1)</script></svg>
        let script_svg =
            "data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+";
        assert!(!is_safe_custom_icon_data_url(script_svg));

        // Event handler SVG: <svg onload="alert(1)"></svg>
        let onload_svg = "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=";
        assert!(!is_safe_custom_icon_data_url(onload_svg));

        // External URL SVG: <svg><image href="https://evil.example/x.png"/></svg>
        let ext_svg = "data:image/svg+xml;base64,PHN2Zz48aW1hZ2UgaHJlZj0iaHR0cHM6Ly9ldmlsLmV4YW1wbGUveC5wbmciLz48L3N2Zz4=";
        assert!(!is_safe_custom_icon_data_url(ext_svg));

        // Disallowed MIME (gif) and non-base64 payload
        assert!(!is_safe_custom_icon_data_url(
            "data:image/gif;base64,R0lGODlhAQABAIAAAAUEBA=="
        ));
        assert!(!is_safe_custom_icon_data_url(
            "data:image/svg+xml,<svg></svg>"
        ));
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

    #[test]
    fn sanitized_preserves_v4_themes_and_languages() {
        for theme in ["lunar", "alchemy", "light", "system", "high-contrast"] {
            let cfg = OrbitConfig {
                appearance: AppearanceConfig {
                    theme: theme.to_string(),
                    ..Default::default()
                },
                preferences: PreferencesConfig {
                    language: "en-US".to_string(),
                    ..Default::default()
                },
                ..Default::default()
            };
            let clean = cfg.sanitized();
            assert_eq!(clean.appearance.theme, theme);
            assert_eq!(clean.preferences.language, "en-US");
        }
    }

    #[test]
    fn workspace_json_persists_validates_and_clears() {
        let dir =
            std::env::temp_dir().join(format!("orbit_actions_ws_test_{}", std::process::id()));
        let file = dir.join("workspace.json");

        assert!(save_workspace_json_to_path(&file, "[1,2,3]").is_err());
        assert!(save_workspace_json_to_path(&file, "{broken").is_err());

        let sample = r#"{"version":4,"language":"en-US","suspended":false}"#;
        save_workspace_json_to_path(&file, sample).expect("save valid workspace");
        let loaded = load_workspace_json_from_path(&file).expect("load saved workspace");
        assert_eq!(loaded, sample);

        clear_workspace_json_at_path(&file).expect("clear workspace");
        assert!(load_workspace_json_from_path(&file).is_none());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn clear_workspace_json_handles_missing_and_io_error() {
        let dir = std::env::temp_dir().join(format!(
            "orbit_actions_ws_clear_test_{}",
            std::process::id()
        ));
        fs::create_dir_all(&dir).expect("create temp test dir");

        let file = dir.join("workspace.json");
        fs::write(&file, "{}").expect("write workspace fixture");
        assert!(clear_workspace_json_at_path(&file).is_ok());
        assert!(!file.exists());

        // Missing file must return Ok(())
        assert!(clear_workspace_json_at_path(&file).is_ok());

        // Directory path triggers a real I/O error instead of NotFound
        let sub_dir = dir.join("not_a_file");
        fs::create_dir_all(&sub_dir).expect("create subdir fixture");
        assert!(clear_workspace_json_at_path(&sub_dir).is_err());

        let _ = fs::remove_dir_all(&dir);
    }
}
