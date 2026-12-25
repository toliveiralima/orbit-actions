use serde::Deserialize;
use std::path::Path;

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomActionRequest {
    #[allow(dead_code)]
    pub id: String,
    #[allow(dead_code)]
    pub native_action_id: Option<String>,
    #[serde(rename = "type")]
    pub action_type: String,
    pub target: String,
    #[serde(default)]
    pub parameters: String,
    #[serde(default = "default_true")]
    pub restore_focus: bool,
    #[serde(default = "default_true")]
    pub enabled: bool,
}

pub fn developer_link_target(destination: &str) -> Result<&'static str, String> {
    match destination {
        "portfolio" => Ok("https://toliveiralima.pages.dev/"),
        "github" => Ok("https://github.com/toliveiralima"),
        "email" => Ok("mailto:toliveiralima.dev@outlook.com"),
        "linkedin" => Ok("https://www.linkedin.com/in/thiagooliveiralima94/"),
        "source" => Ok("https://github.com/toliveiralima/orbit-actions"),
        "issues" => Ok("https://github.com/toliveiralima/orbit-actions/issues"),
        "license" => Ok("https://github.com/toliveiralima/orbit-actions/blob/main/LICENSE"),
        _ => Err("Destino de link externo não permitido.".to_string()),
    }
}

fn default_true() -> bool {
    true
}

pub fn validate_explicit_http_url(raw: &str) -> Result<String, String> {
    let trimmed = raw
        .trim()
        .trim_matches(|c: char| matches!(c, '<' | '>' | '"' | '\''));
    let token = trimmed.split_whitespace().next().unwrap_or("");
    let cleaned = token.trim_matches(|c: char| matches!(c, '<' | '>' | '"' | '\''));

    if cleaned.is_empty() || cleaned.chars().any(char::is_control) {
        return Err("URL vazia ou com caracteres inválidos.".to_string());
    }

    let lower = cleaned.to_ascii_lowercase();
    if lower.starts_with("https://") || lower.starts_with("http://") {
        let rest = if lower.starts_with("https://") {
            &cleaned[8..]
        } else {
            &cleaned[7..]
        };
        let host = rest.split(['/', '?', '#']).next().unwrap_or("");
        if !host.is_empty() && !host.contains(char::is_whitespace) {
            return Ok(cleaned.to_string());
        }
        return Err("Host da URL inválido.".to_string());
    }

    if lower.starts_with("www.") {
        let rest = &cleaned[4..];
        let host = rest.split(['/', '?', '#']).next().unwrap_or("");
        if !host.is_empty() && host.contains('.') && !host.ends_with('.') {
            return Ok(format!("https://{cleaned}"));
        }
    }

    Err("Apenas endereços http://, https:// ou www. são permitidos.".to_string())
}

pub fn resolve_safe_url_with_fallback(raw: &str, fallback: &str) -> String {
    if let Ok(valid) = validate_explicit_http_url(raw) {
        return valid;
    }
    validate_explicit_http_url(fallback).unwrap_or_else(|_| "https://www.google.com".to_string())
}

#[cfg(test)]
pub fn resolve_safe_url_from_clipboard(raw: &str) -> String {
    resolve_safe_url_with_fallback(raw, "https://www.google.com")
}

pub fn expand_safe_windows_env(raw_path: &str) -> String {
    let mut out = raw_path.trim().to_string();
    const ALLOWED_VARS: &[&str] = &["USERPROFILE", "APPDATA", "LOCALAPPDATA", "TEMP", "PUBLIC"];
    for var_name in ALLOWED_VARS {
        let pattern = format!("%{var_name}%");
        let lower_out = out.to_ascii_lowercase();
        let lower_pat = pattern.to_ascii_lowercase();
        if let Some(pos) = lower_out.find(&lower_pat) {
            if let Ok(val) = std::env::var(var_name) {
                out.replace_range(pos..pos + pattern.len(), &val);
            }
        }
    }
    out
}

pub fn parse_shortcut_chord(shortcut: &str) -> Result<(Vec<u16>, u16), String> {
    const VK_BACK: u16 = 0x08;
    const VK_TAB: u16 = 0x09;
    const VK_RETURN: u16 = 0x0D;
    const VK_SHIFT: u16 = 0x10;
    const VK_CONTROL: u16 = 0x11;
    const VK_MENU: u16 = 0x12;
    const VK_ESCAPE: u16 = 0x1B;
    const VK_SPACE: u16 = 0x20;
    const VK_PRIOR: u16 = 0x21;
    const VK_NEXT: u16 = 0x22;
    const VK_END: u16 = 0x23;
    const VK_HOME: u16 = 0x24;
    const VK_LEFT: u16 = 0x25;
    const VK_UP: u16 = 0x26;
    const VK_RIGHT: u16 = 0x27;
    const VK_DOWN: u16 = 0x28;
    const VK_INSERT: u16 = 0x2D;
    const VK_DELETE: u16 = 0x2E;
    const VK_LWIN: u16 = 0x5B;
    const VK_APPS: u16 = 0x5D;
    const VK_VOLUME_MUTE: u16 = 0xAD;
    const VK_VOLUME_DOWN: u16 = 0xAE;
    const VK_VOLUME_UP: u16 = 0xAF;
    const VK_MEDIA_NEXT_TRACK: u16 = 0xB0;
    const VK_MEDIA_PREV_TRACK: u16 = 0xB1;
    const VK_MEDIA_PLAY_PAUSE: u16 = 0xB3;
    const VK_OEM_PLUS: u16 = 0xBB;
    const VK_OEM_COMMA: u16 = 0xBC;
    const VK_OEM_MINUS: u16 = 0xBD;
    const VK_OEM_PERIOD: u16 = 0xBE;

    let trimmed = shortcut.trim();
    if trimmed.is_empty() || trimmed.chars().any(char::is_control) {
        return Err("Atalho de teclado vazio ou inválido.".to_string());
    }

    let mut modifiers: Vec<u16> = Vec::new();
    let mut primary_key: Option<u16> = None;

    for raw_part in trimmed.split('+') {
        let token = raw_part.trim();
        if token.is_empty() {
            continue;
        }
        let lower = token.to_ascii_lowercase();
        match lower.as_str() {
            "ctrl" | "control" | "commandorcontrol" => {
                if !modifiers.contains(&VK_CONTROL) {
                    modifiers.push(VK_CONTROL);
                }
            }
            "alt" | "option" => {
                if !modifiers.contains(&VK_MENU) {
                    modifiers.push(VK_MENU);
                }
            }
            "shift" => {
                if !modifiers.contains(&VK_SHIFT) {
                    modifiers.push(VK_SHIFT);
                }
            }
            "win" | "meta" | "super" => {
                if !modifiers.contains(&VK_LWIN) {
                    modifiers.push(VK_LWIN);
                }
            }
            _ => {
                if primary_key.is_some() {
                    return Err(format!(
                        "Atalho possui múltiplas teclas principais: {shortcut}"
                    ));
                }
                let vk = match lower.as_str() {
                    "space" | "espaço" | "espaco" => VK_SPACE,
                    "enter" | "return" => VK_RETURN,
                    "esc" | "escape" => VK_ESCAPE,
                    "tab" => VK_TAB,
                    "backspace" => VK_BACK,
                    "insert" => VK_INSERT,
                    "del" | "delete" => VK_DELETE,
                    "home" => VK_HOME,
                    "end" => VK_END,
                    "pageup" | "pgup" => VK_PRIOR,
                    "pagedown" | "pgdn" => VK_NEXT,
                    "left" | "arrowleft" => VK_LEFT,
                    "up" | "arrowup" => VK_UP,
                    "right" | "arrowright" => VK_RIGHT,
                    "down" | "arrowdown" => VK_DOWN,
                    "menu" | "contextmenu" => VK_APPS,
                    "volumemute" | "audiovolumemute" | "mute" => VK_VOLUME_MUTE,
                    "volumedown" | "audiovolumedown" => VK_VOLUME_DOWN,
                    "volumeup" | "audiovolumeup" => VK_VOLUME_UP,
                    "medianexttrack" | "medianext" => VK_MEDIA_NEXT_TRACK,
                    "mediaprevtrack" | "mediaprev" => VK_MEDIA_PREV_TRACK,
                    "mediaplaypause" | "playpause" => VK_MEDIA_PLAY_PAUSE,
                    "plus" | "=" => VK_OEM_PLUS,
                    "minus" | "-" => VK_OEM_MINUS,
                    "," => VK_OEM_COMMA,
                    "." => VK_OEM_PERIOD,
                    _ if lower.starts_with('f') => {
                        let num: u16 = lower[1..]
                            .parse()
                            .map_err(|_| format!("Tecla desconhecida no atalho: {token}"))?;
                        if (1..=12).contains(&num) {
                            0x70 + (num - 1)
                        } else {
                            return Err(format!(
                                "Tecla de função fora do intervalo F1-F12: {token}"
                            ));
                        }
                    }
                    _ if token.len() == 1 => {
                        let b = token.as_bytes()[0].to_ascii_uppercase();
                        if b.is_ascii_uppercase() || b.is_ascii_digit() {
                            u16::from(b)
                        } else {
                            return Err(format!("Tecla não suportada no atalho: {token}"));
                        }
                    }
                    _ => return Err(format!("Tecla não suportada no atalho: {token}")),
                };
                primary_key = Some(vk);
            }
        }
    }

    let key = primary_key.ok_or_else(|| "Atalho precisa de uma tecla principal.".to_string())?;
    Ok((modifiers, key))
}

pub fn is_unc_path(raw: &str) -> bool {
    let trimmed = raw.trim().trim_matches('"').trim();
    trimmed.starts_with(r"\\") || trimmed.starts_with("//")
}

pub fn validate_and_split_custom_command(
    target: &str,
    parameters: &str,
) -> Result<(String, Vec<String>), String> {
    const BLOCKED_SHELLS: &[&str] = &[
        "cmd",
        "cmd.exe",
        "powershell",
        "powershell.exe",
        "pwsh",
        "pwsh.exe",
        "wscript",
        "wscript.exe",
        "cscript",
        "cscript.exe",
        "mshta",
        "mshta.exe",
        "conhost",
        "conhost.exe",
        "rundll32",
        "rundll32.exe",
        "regsvr32",
        "regsvr32.exe",
    ];
    const BLOCKED_SCRIPT_EXTS: &[&str] = &[
        "bat", "cmd", "ps1", "vbs", "vbe", "js", "jse", "wsf", "wsh", "hta", "scr", "pif",
    ];
    const SHELL_META: &[char] = &['&', '|', ';', '>', '<', '`', '$', '^'];

    let clean_target = target.trim().trim_matches('"').trim();
    if clean_target.is_empty() || clean_target.len() > 260 {
        return Err("Informe um executável válido (até 260 caracteres).".to_string());
    }
    if is_unc_path(clean_target) {
        return Err(
            "Caminhos de rede UNC (\\\\servidor\\compartilhamento) são bloqueados por segurança."
                .to_string(),
        );
    }
    if clean_target.chars().any(char::is_control)
        || clean_target.chars().any(|c| SHELL_META.contains(&c))
    {
        return Err(
            "Caminho do executável contém caracteres bloqueados por segurança.".to_string(),
        );
    }

    let target_path = Path::new(clean_target);
    let file_name = target_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(clean_target)
        .to_ascii_lowercase();
    if BLOCKED_SHELLS.contains(&file_name.as_str()) {
        return Err(
            "Interpretadores de shell e launchers indiretos (cmd, powershell, pwsh, wscript, mshta, rundll32, regsvr32) são bloqueados por segurança."
                .to_string(),
        );
    }
    if let Some(ext) = target_path.extension().and_then(|e| e.to_str()) {
        let lower_ext = ext.to_ascii_lowercase();
        if BLOCKED_SCRIPT_EXTS.contains(&lower_ext.as_str()) {
            return Err(format!(
                "Scripts e atalhos executáveis (.{lower_ext}) são bloqueados por segurança."
            ));
        }
    }

    let clean_params = parameters.trim();
    if clean_params.chars().any(char::is_control)
        || clean_params.chars().any(|c| SHELL_META.contains(&c))
    {
        return Err("Parâmetros contêm metacaracteres de shell bloqueados.".to_string());
    }

    let mut args = Vec::new();
    let mut current = String::new();
    let mut in_quotes = false;
    for ch in clean_params.chars() {
        match ch {
            '"' => {
                in_quotes = !in_quotes;
            }
            c if c.is_whitespace() && !in_quotes => {
                if !current.is_empty() {
                    args.push(std::mem::take(&mut current));
                }
            }
            c => current.push(c),
        }
    }
    if in_quotes {
        return Err("Aspas não fechadas nos parâmetros do comando.".to_string());
    }
    if !current.is_empty() {
        args.push(current);
    }

    Ok((clean_target.to_string(), args))
}

pub fn validate_ring_action(req: &CustomActionRequest) -> Result<(), String> {
    if !req.enabled {
        return Err("Ação desabilitada.".to_string());
    }

    match req.action_type.as_str() {
        "empty" => Err("Posição livre sem ação configurada.".to_string()),
        "open-url" => {
            let trimmed = req.target.trim();
            if trimmed.eq_ignore_ascii_case("clipboard") {
                Ok(())
            } else {
                validate_explicit_http_url(trimmed).map(|_| ())
            }
        }
        "keyboard-shortcut" => parse_shortcut_chord(&req.target).map(|_| ()),
        "system-tool" => match req.target.trim() {
            "notepad" | "snipping-tool" | "file-explorer" | "calculator" | "task-manager" => Ok(()),
            other => Err(format!("Ferramenta do sistema não permitida: {other}")),
        },
        "open-directory" => {
            let expanded = expand_safe_windows_env(&req.target);
            if is_unc_path(&expanded) {
                return Err(
                    "Caminhos de rede UNC (\\\\servidor\\compartilhamento) são bloqueados por segurança."
                        .to_string(),
                );
            }
            if Path::new(&expanded).is_dir() || req.native_action_id.as_deref() == Some("folder") {
                Ok(())
            } else {
                Err(format!("Diretório não encontrado: {expanded}"))
            }
        }
        "global-search" => Ok(()),
        "custom-command" => {
            validate_and_split_custom_command(&req.target, &req.parameters).map(|_| ())
        }
        other => Err(format!("Tipo de ação não suportado: {other}")),
    }
}

pub fn validate_safe_open_file_path(raw: &str) -> Result<String, String> {
    const BLOCKED_FILE_EXTS: &[&str] = &[
        "exe", "bat", "cmd", "ps1", "vbs", "vbe", "js", "jse", "wsf", "wsh", "hta", "scr", "pif",
        "msi", "msp", "com", "cpl", "dll", "reg", "lnk", "inf",
    ];
    let clean = raw.trim().trim_matches('"').trim();
    if clean.is_empty() || clean.len() > 260 || clean.chars().any(char::is_control) {
        return Err("Informe um caminho de arquivo válido (até 260 caracteres).".to_string());
    }
    let expanded = expand_safe_windows_env(clean);
    if is_unc_path(&expanded) {
        return Err(
            "Caminhos de rede UNC (\\\\servidor\\compartilhamento) são bloqueados por segurança."
                .to_string(),
        );
    }
    let path = Path::new(&expanded);
    if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
        let lower_ext = ext.to_ascii_lowercase();
        if BLOCKED_FILE_EXTS.contains(&lower_ext.as_str()) {
            return Err(format!(
                "Extensão de arquivo bloqueada por segurança: .{lower_ext}"
            ));
        }
    }
    if !path.is_file() {
        return Err(format!("Arquivo não encontrado: {expanded}"));
    }
    Ok(expanded)
}

#[cfg(windows)]
mod platform {
    use std::path::{Path, PathBuf};
    use std::process::Command;
    use std::sync::atomic::{AtomicIsize, Ordering};
    use std::thread;
    use std::time::Duration;

    use windows_sys::Win32::Foundation::{HANDLE, HWND};
    use windows_sys::Win32::System::DataExchange::{
        CloseClipboard, GetClipboardData, OpenClipboard,
    };
    use windows_sys::Win32::System::Memory::{GlobalLock, GlobalUnlock};
    use windows_sys::Win32::System::Threading::{AttachThreadInput, GetCurrentThreadId};
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        GetAsyncKeyState, SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYBD_EVENT_FLAGS,
        KEYEVENTF_KEYUP, VK_CONTROL, VK_LWIN, VK_MENU, VK_SHIFT,
    };
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowThreadProcessId, IsWindow,
        SetForegroundWindow, SW_SHOWNORMAL,
    };

    use super::{
        expand_safe_windows_env, is_unc_path, parse_shortcut_chord, resolve_safe_url_with_fallback,
        validate_and_split_custom_command, validate_explicit_http_url, CustomActionRequest,
    };

    const CF_UNICODETEXT: u32 = 13;
    const MAX_CLIPBOARD_U16: usize = 4096;

    static TARGET_HWND: AtomicIsize = AtomicIsize::new(0);

    struct ClipboardGuard;
    impl Drop for ClipboardGuard {
        fn drop(&mut self) {
            // SAFETY: Constructed only immediately after `OpenClipboard` succeeded.
            unsafe {
                CloseClipboard();
            }
        }
    }

    struct GlobalLockGuard(HANDLE);
    impl Drop for GlobalLockGuard {
        fn drop(&mut self) {
            // SAFETY: Constructed only immediately after `GlobalLock` returned a non-null pointer.
            unsafe {
                GlobalUnlock(self.0);
            }
        }
    }

    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn window_class_name(hwnd: HWND) -> String {
        if hwnd.is_null() {
            return String::new();
        }
        let mut buf = [0u16; 128];
        let len = unsafe { GetClassNameW(hwnd, buf.as_mut_ptr(), buf.len() as i32) };
        if len > 0 {
            String::from_utf16_lossy(&buf[..len as usize])
        } else {
            String::new()
        }
    }

    pub fn capture_foreground_target() {
        let fg = unsafe { GetForegroundWindow() };
        if fg.is_null() || unsafe { IsWindow(fg) } == 0 {
            return;
        }

        let mut pid: u32 = 0;
        unsafe {
            GetWindowThreadProcessId(fg, &mut pid);
        }
        if pid == std::process::id() {
            return;
        }

        let class_name = window_class_name(fg);
        let prev = TARGET_HWND.load(Ordering::SeqCst) as HWND;
        let prev_valid = !prev.is_null() && unsafe { IsWindow(prev) } != 0;
        if prev_valid && (class_name == "Shell_TrayWnd" || class_name == "NotifyIconOverflowWindow")
        {
            return;
        }

        TARGET_HWND.store(fg as isize, Ordering::SeqCst);
    }

    fn is_desktop_shell_window(hwnd: HWND) -> bool {
        if hwnd.is_null() || unsafe { IsWindow(hwnd) } == 0 {
            return true;
        }
        let cls = window_class_name(hwnd);
        cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd"
    }

    fn restore_target_focus() -> HWND {
        let target = TARGET_HWND.load(Ordering::SeqCst) as HWND;
        if target.is_null() || unsafe { IsWindow(target) } == 0 {
            return std::ptr::null_mut();
        }

        unsafe {
            SetForegroundWindow(target);
            if GetForegroundWindow() != target {
                let cur_fg = GetForegroundWindow();
                let cur_tid = GetCurrentThreadId();
                let fg_tid = if !cur_fg.is_null() {
                    GetWindowThreadProcessId(cur_fg, std::ptr::null_mut())
                } else {
                    0
                };
                if fg_tid != 0 && cur_tid != fg_tid {
                    AttachThreadInput(cur_tid, fg_tid, 1);
                    SetForegroundWindow(target);
                    AttachThreadInput(cur_tid, fg_tid, 0);
                }
            }
        }
        target
    }

    fn wait_for_modifiers_released() {
        for _ in 0..15 {
            let alt_down = unsafe { (GetAsyncKeyState(i32::from(VK_MENU)) as u16 & 0x8000) != 0 };
            if !alt_down {
                break;
            }
            thread::sleep(Duration::from_millis(15));
        }
    }

    fn send_key(vk: u16, flags: KEYBD_EVENT_FLAGS) {
        let input = INPUT {
            r#type: INPUT_KEYBOARD,
            Anonymous: INPUT_0 {
                ki: KEYBDINPUT {
                    wVk: vk,
                    wScan: 0,
                    dwFlags: flags,
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        };
        unsafe {
            SendInput(1, &input, std::mem::size_of::<INPUT>() as i32);
        }
    }

    fn send_chord(modifiers: &[u16], key: u16) {
        for &m in modifiers {
            send_key(m, 0);
        }
        thread::sleep(Duration::from_millis(12));
        send_key(key, 0);
        thread::sleep(Duration::from_millis(12));
        send_key(key, KEYEVENTF_KEYUP);
        thread::sleep(Duration::from_millis(12));
        for &m in modifiers.iter().rev() {
            send_key(m, KEYEVENTF_KEYUP);
        }
    }

    pub(super) fn shell_open(target: &str) -> Result<(), String> {
        let open_w = to_wide("open");
        let target_w = to_wide(target);
        let res = unsafe {
            ShellExecuteW(
                std::ptr::null_mut(),
                open_w.as_ptr(),
                target_w.as_ptr(),
                std::ptr::null(),
                std::ptr::null(),
                SW_SHOWNORMAL,
            )
        };
        if (res as isize) > 32 {
            Ok(())
        } else {
            Err(format!(
                "ShellExecuteW failed for '{target}' (code {})",
                res as isize
            ))
        }
    }

    fn read_clipboard_text() -> Option<String> {
        if unsafe { OpenClipboard(std::ptr::null_mut()) } == 0 {
            return None;
        }
        let _clip = ClipboardGuard;

        let handle = unsafe { GetClipboardData(CF_UNICODETEXT) };
        if handle.is_null() {
            return None;
        }

        let ptr = unsafe { GlobalLock(handle) } as *const u16;
        if ptr.is_null() {
            return None;
        }
        let _lock = GlobalLockGuard(handle);

        let mut len = 0usize;
        while len < MAX_CLIPBOARD_U16 {
            let ch = unsafe { *ptr.add(len) };
            if ch == 0 {
                break;
            }
            len += 1;
        }
        let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
        Some(String::from_utf16_lossy(slice))
    }

    fn resolve_downloads_folder() -> String {
        if let Ok(profile) = std::env::var("USERPROFILE") {
            let downloads = PathBuf::from(&profile).join("Downloads");
            if downloads.is_dir() {
                return downloads.to_string_lossy().into_owned();
            }
            let home = PathBuf::from(&profile);
            if home.is_dir() {
                return home.to_string_lossy().into_owned();
            }
        }
        "explorer.exe".to_string()
    }

    pub fn perform_ring_action(req: &CustomActionRequest) -> Result<(), String> {
        if !req.enabled {
            return Err("Ação desabilitada.".to_string());
        }

        match req.action_type.as_str() {
            "empty" => Err("Posição livre sem ação configurada.".to_string()),
            "open-url" => {
                let trimmed = req.target.trim();
                let url = if trimmed.eq_ignore_ascii_case("clipboard") {
                    let fallback = req
                        .parameters
                        .trim()
                        .strip_prefix("fallback:")
                        .unwrap_or("https://www.google.com");
                    let raw = read_clipboard_text().unwrap_or_default();
                    resolve_safe_url_with_fallback(&raw, fallback)
                } else {
                    validate_explicit_http_url(trimmed)?
                };
                shell_open(&url)
            }
            "keyboard-shortcut" => {
                let (mods, key) = parse_shortcut_chord(&req.target)?;
                if req.restore_focus {
                    restore_target_focus();
                    thread::sleep(Duration::from_millis(55));
                }
                wait_for_modifiers_released();
                send_chord(&mods, key);
                Ok(())
            }
            "system-tool" => match req.target.trim() {
                "notepad" => shell_open("notepad.exe"),
                "snipping-tool" => {
                    thread::sleep(Duration::from_millis(80));
                    if shell_open("ms-screenclip:").is_err() {
                        wait_for_modifiers_released();
                        send_chord(&[VK_LWIN, VK_SHIFT], b'S' as u16);
                    }
                    Ok(())
                }
                "file-explorer" => shell_open("explorer.exe"),
                "calculator" => shell_open("calc.exe"),
                "task-manager" => shell_open("taskmgr.exe"),
                other => Err(format!("Ferramenta do sistema não permitida: {other}")),
            },
            "open-directory" => {
                let expanded = expand_safe_windows_env(&req.target);
                if is_unc_path(&expanded) {
                    return Err(
                        "Caminhos de rede UNC (\\\\servidor\\compartilhamento) são bloqueados por segurança."
                            .to_string(),
                    );
                }
                if Path::new(&expanded).is_dir() {
                    shell_open(&expanded)
                } else if req.native_action_id.as_deref() == Some("folder") {
                    let fallback = resolve_downloads_folder();
                    shell_open(&fallback)
                } else {
                    Err(format!("Diretório não encontrado: {expanded}"))
                }
            }
            "global-search" => {
                let target = if req.restore_focus {
                    restore_target_focus()
                } else {
                    std::ptr::null_mut()
                };
                thread::sleep(Duration::from_millis(55));
                wait_for_modifiers_released();
                if req.restore_focus && !is_desktop_shell_window(target) {
                    send_chord(&[VK_CONTROL], b'F' as u16);
                } else {
                    send_chord(&[VK_LWIN], b'S' as u16);
                }
                Ok(())
            }
            "custom-command" => {
                let (program, args) =
                    validate_and_split_custom_command(&req.target, &req.parameters)?;
                Command::new(&program)
                    .args(&args)
                    .spawn()
                    .map(|_| ())
                    .map_err(|e| format!("Não foi possível iniciar '{program}': {e}"))
            }
            other => Err(format!("Tipo de ação não suportado: {other}")),
        }
    }

    pub fn open_developer_link(destination: &str) -> Result<(), String> {
        shell_open(super::developer_link_target(destination)?)
    }

    pub fn open_safe_file(raw: &str) -> Result<(), String> {
        let validated = super::validate_safe_open_file_path(raw)?;
        shell_open(&validated)
    }
}

#[cfg(not(windows))]
mod platform {
    use super::CustomActionRequest;

    pub fn capture_foreground_target() {}

    pub fn perform_ring_action(_req: &CustomActionRequest) -> Result<(), String> {
        Ok(())
    }

    pub fn open_developer_link(_destination: &str) -> Result<(), String> {
        Err("A abertura externa de links só está disponível no Windows.".to_string())
    }

    pub fn open_safe_file(raw: &str) -> Result<(), String> {
        let _ = super::validate_safe_open_file_path(raw)?;
        Err("A abertura de arquivos só está disponível no Windows.".to_string())
    }
}

pub use platform::{
    capture_foreground_target, open_developer_link, open_safe_file, perform_ring_action,
};

#[cfg(test)]
mod tests {
    use super::{
        developer_link_target, expand_safe_windows_env, parse_shortcut_chord,
        resolve_safe_url_from_clipboard, resolve_safe_url_with_fallback,
        validate_and_split_custom_command, validate_explicit_http_url,
    };

    #[test]
    fn developer_links_are_limited_to_official_destinations() {
        assert_eq!(
            developer_link_target("portfolio").unwrap(),
            "https://toliveiralima.pages.dev/"
        );
        assert_eq!(
            developer_link_target("linkedin").unwrap(),
            "https://www.linkedin.com/in/thiagooliveiralima94/"
        );
        assert_eq!(
            developer_link_target("email").unwrap(),
            "mailto:toliveiralima.dev@outlook.com"
        );
        assert!(developer_link_target("https://example.com").is_err());
        assert!(developer_link_target("portfolio?next=https://example.com").is_err());
    }

    #[test]
    fn accepts_valid_http_and_https_urls() {
        assert_eq!(
            resolve_safe_url_from_clipboard("https://example.com/project"),
            "https://example.com/project"
        );
        assert_eq!(
            resolve_safe_url_from_clipboard("  \"http://example.com/docs?q=1\"  "),
            "http://example.com/docs?q=1"
        );
    }

    #[test]
    fn upgrades_www_host_to_https() {
        assert_eq!(
            resolve_safe_url_from_clipboard("<www.rust-lang.org/learn>"),
            "https://www.rust-lang.org/learn"
        );
    }

    #[test]
    fn rejects_non_http_schemes_and_falls_back_safely() {
        assert_eq!(
            resolve_safe_url_from_clipboard("javascript:alert(1)"),
            "https://www.google.com"
        );
        assert_eq!(
            resolve_safe_url_from_clipboard("file:///C:/Windows/System32/cmd.exe"),
            "https://www.google.com"
        );
        assert_eq!(
            resolve_safe_url_from_clipboard("texto qualquer copiado"),
            "https://www.google.com"
        );
        assert_eq!(
            resolve_safe_url_from_clipboard(""),
            "https://www.google.com"
        );
        assert!(validate_explicit_http_url("javascript:alert(1)").is_err());
        assert_eq!(
            resolve_safe_url_with_fallback("nope", "https://duckduckgo.com"),
            "https://duckduckgo.com"
        );
    }

    #[test]
    fn parses_shortcut_chords_and_rejects_invalid_keys() {
        let (mods, key) = parse_shortcut_chord("Ctrl+Shift+S").expect("valid chord");
        assert_eq!(mods, vec![0x11, 0x10]);
        assert_eq!(key, b'S' as u16);

        let (mods2, key2) = parse_shortcut_chord("Win+Alt+F4").expect("valid chord");
        assert_eq!(mods2, vec![0x5B, 0x12]);
        assert_eq!(key2, 0x73);

        assert!(parse_shortcut_chord("Ctrl+Alt").is_err());
        assert!(parse_shortcut_chord("").is_err());
    }

    #[test]
    fn blocks_shell_interpreters_and_metacharacters_in_custom_commands() {
        assert!(validate_and_split_custom_command("cmd.exe", "/c calc").is_err());
        assert!(
            validate_and_split_custom_command(r"C:\Windows\System32\powershell.exe", "").is_err()
        );
        assert!(
            validate_and_split_custom_command("rundll32.exe", "shell32.dll,Control_RunDLL")
                .is_err()
        );
        assert!(validate_and_split_custom_command("conhost.exe", "calc.exe").is_err());
        assert!(validate_and_split_custom_command(r"C:\scripts\run.bat", "").is_err());
        assert!(validate_and_split_custom_command(r"C:\scripts\run.ps1", "").is_err());
        assert!(validate_and_split_custom_command(r"C:\scripts\run.vbs", "").is_err());
        assert!(validate_and_split_custom_command(r"\\attacker\share\tool.exe", "").is_err());
        assert!(validate_and_split_custom_command("notepad.exe", "notes.txt && calc.exe").is_err());

        let (prog, args) =
            validate_and_split_custom_command("editor.exe", "--open \"C:\\Example\\Workspace\"")
                .expect("valid custom command");
        assert_eq!(prog, "editor.exe");
        assert_eq!(args, vec!["--open", "C:\\Example\\Workspace"]);
    }

    #[test]
    fn blocks_unc_paths_in_open_directory() {
        use super::{validate_ring_action, CustomActionRequest};

        let unc_dir = CustomActionRequest {
            id: "a-unc".to_string(),
            native_action_id: None,
            action_type: "open-directory".to_string(),
            target: r"\\fileserver\public".to_string(),
            parameters: String::new(),
            restore_focus: false,
            enabled: true,
        };
        assert!(validate_ring_action(&unc_dir).is_err());
    }

    #[test]
    fn expands_known_windows_env_vars() {
        let expanded = expand_safe_windows_env("%TEMP%\\orbit");
        assert!(!expanded.contains("%TEMP%"));
    }

    #[test]
    fn validates_ring_action_synchronously() {
        use super::{validate_ring_action, CustomActionRequest};

        let valid_url = CustomActionRequest {
            id: "a1".to_string(),
            native_action_id: None,
            action_type: "open-url".to_string(),
            target: "https://example.com/project".to_string(),
            parameters: String::new(),
            restore_focus: false,
            enabled: true,
        };
        assert!(validate_ring_action(&valid_url).is_ok());

        let missing_dir = CustomActionRequest {
            id: "a2".to_string(),
            native_action_id: None,
            action_type: "open-directory".to_string(),
            target: r"C:\OrbitActions_NonExistent_Dir_12345".to_string(),
            parameters: String::new(),
            restore_focus: false,
            enabled: true,
        };
        assert!(validate_ring_action(&missing_dir).is_err());

        let blocked_cmd = CustomActionRequest {
            id: "a3".to_string(),
            native_action_id: None,
            action_type: "custom-command".to_string(),
            target: "cmd.exe".to_string(),
            parameters: "/c dir".to_string(),
            restore_focus: false,
            enabled: true,
        };
        assert!(validate_ring_action(&blocked_cmd).is_err());
    }

    #[test]
    fn parses_media_and_volume_virtual_keys() {
        assert_eq!(parse_shortcut_chord("VolumeMute"), Ok((vec![], 0xAD)));
        assert_eq!(parse_shortcut_chord("VolumeDown"), Ok((vec![], 0xAE)));
        assert_eq!(parse_shortcut_chord("VolumeUp"), Ok((vec![], 0xAF)));
        assert_eq!(parse_shortcut_chord("MediaPlayPause"), Ok((vec![], 0xB3)));
    }

    #[test]
    fn validates_safe_open_file_paths() {
        use super::validate_safe_open_file_path;

        let dir = std::env::temp_dir().join(format!(
            "orbit_actions_open_file_test_{}",
            std::process::id()
        ));
        std::fs::create_dir_all(&dir).expect("create temp dir");
        let txt = dir.join("notes.txt");
        let ps1 = dir.join("script.ps1");
        let exe = dir.join("app.exe");
        std::fs::write(&txt, "ok").expect("write txt");
        std::fs::write(&ps1, "Write-Host 1").expect("write ps1");
        std::fs::write(&exe, "MZ").expect("write exe");

        assert!(validate_safe_open_file_path(&txt.to_string_lossy()).is_ok());
        assert!(validate_safe_open_file_path(&ps1.to_string_lossy()).is_err());
        assert!(validate_safe_open_file_path(&exe.to_string_lossy()).is_err());
        assert!(validate_safe_open_file_path(r"\\server\share\notes.txt").is_err());
        assert!(validate_safe_open_file_path(&dir.to_string_lossy()).is_err());
        assert!(validate_safe_open_file_path(&dir.join("missing.txt").to_string_lossy()).is_err());

        let _ = std::fs::remove_dir_all(&dir);
    }
}
