pub fn resolve_safe_url_from_clipboard(raw: &str) -> String {
    const FALLBACK_URL: &str = "https://www.google.com";

    let trimmed = raw
        .trim()
        .trim_matches(|c: char| matches!(c, '<' | '>' | '"' | '\''));
    let token = trimmed.split_whitespace().next().unwrap_or("");
    let cleaned = token.trim_matches(|c: char| matches!(c, '<' | '>' | '"' | '\''));

    if cleaned.is_empty() || cleaned.chars().any(char::is_control) {
        return FALLBACK_URL.to_string();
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
            return cleaned.to_string();
        }
        return FALLBACK_URL.to_string();
    }

    if lower.starts_with("www.") {
        let rest = &cleaned[4..];
        let host = rest.split(['/', '?', '#']).next().unwrap_or("");
        if !host.is_empty() && host.contains('.') && !host.ends_with('.') {
            return format!("https://{cleaned}");
        }
    }

    FALLBACK_URL.to_string()
}

#[cfg(windows)]
mod platform {
    use std::path::PathBuf;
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

    use super::resolve_safe_url_from_clipboard;

    const CF_UNICODETEXT: u32 = 13;
    const MAX_CLIPBOARD_U16: usize = 4096;

    static TARGET_HWND: AtomicIsize = AtomicIsize::new(0);

    struct ClipboardGuard;
    impl Drop for ClipboardGuard {
        fn drop(&mut self) {
            unsafe {
                CloseClipboard();
            }
        }
    }

    struct GlobalLockGuard(HANDLE);
    impl Drop for GlobalLockGuard {
        fn drop(&mut self) {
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

    fn shell_open(target: &str) -> Result<(), String> {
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

    pub fn perform_action(action_id: &str) -> Result<(), String> {
        match action_id {
            "copy" => {
                restore_target_focus();
                thread::sleep(Duration::from_millis(55));
                wait_for_modifiers_released();
                send_chord(&[VK_CONTROL], b'C' as u16);
                Ok(())
            }
            "paste" => {
                restore_target_focus();
                thread::sleep(Duration::from_millis(55));
                wait_for_modifiers_released();
                send_chord(&[VK_CONTROL], b'V' as u16);
                Ok(())
            }
            "undo" => {
                restore_target_focus();
                thread::sleep(Duration::from_millis(55));
                wait_for_modifiers_released();
                send_chord(&[VK_CONTROL], b'Z' as u16);
                Ok(())
            }
            "search" => {
                let target = restore_target_focus();
                thread::sleep(Duration::from_millis(55));
                wait_for_modifiers_released();
                if is_desktop_shell_window(target) {
                    send_chord(&[VK_LWIN], b'S' as u16);
                } else {
                    send_chord(&[VK_CONTROL], b'F' as u16);
                }
                Ok(())
            }
            "capture" => {
                thread::sleep(Duration::from_millis(80));
                if shell_open("ms-screenclip:").is_err() {
                    wait_for_modifiers_released();
                    send_chord(&[VK_LWIN, VK_SHIFT], b'S' as u16);
                }
                Ok(())
            }
            "new-note" => shell_open("notepad.exe"),
            "folder" => {
                let path = resolve_downloads_folder();
                shell_open(&path)
            }
            "open-link" => {
                let raw = read_clipboard_text().unwrap_or_default();
                let url = resolve_safe_url_from_clipboard(&raw);
                shell_open(&url)
            }
            _ => Err(format!("Unsupported action: {action_id}")),
        }
    }
}

#[cfg(not(windows))]
mod platform {
    pub fn capture_foreground_target() {}

    pub fn perform_action(_action_id: &str) -> Result<(), String> {
        Ok(())
    }
}

pub use platform::{capture_foreground_target, perform_action};

#[cfg(test)]
mod tests {
    use super::resolve_safe_url_from_clipboard;

    #[test]
    fn accepts_valid_http_and_https_urls() {
        assert_eq!(
            resolve_safe_url_from_clipboard("https://github.com/toliveiralima/orbit-actions"),
            "https://github.com/toliveiralima/orbit-actions"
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
    }
}
