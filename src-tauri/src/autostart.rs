pub fn format_autostart_command(exe_path: &str) -> String {
    format!("\"{exe_path}\" --autostart")
}

pub fn is_autostart_launch<I, S>(args: I) -> bool
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    args.into_iter().any(|arg| arg.as_ref() == "--autostart")
}

#[cfg(windows)]
mod platform {
    use std::sync::atomic::{AtomicUsize, Ordering};

    use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS};
    use windows_sys::Win32::System::Threading::CreateMutexW;
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    use super::format_autostart_command;

    const RUN_KEY_PATH: &str = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";
    const VALUE_NAME: &str = "OrbitActions";
    static INSTANCE_MUTEX: AtomicUsize = AtomicUsize::new(0);

    pub fn acquire_single_instance() -> bool {
        let name: Vec<u16> = "Local\\OrbitActions_SingleInstance\0"
            .encode_utf16()
            .collect();
        // SAFETY: `name` is a valid NUL-terminated UTF-16 buffer for the duration of the call;
        // `CreateMutexW` accepts a null security-attributes pointer and returns either null or
        // a valid kernel handle owned by this process.
        let handle = unsafe { CreateMutexW(std::ptr::null(), 0, name.as_ptr()) };
        if handle.is_null() {
            return true;
        }
        // SAFETY: `GetLastError` reads the calling thread's last Win32 error code with no preconditions.
        let err = unsafe { GetLastError() };
        if err == ERROR_ALREADY_EXISTS {
            // SAFETY: `handle` is non-null and owned by this process; closing it releases our duplicate handle.
            unsafe {
                CloseHandle(handle);
            }
            return false;
        }
        INSTANCE_MUTEX.store(handle as usize, Ordering::SeqCst);
        true
    }

    pub fn is_enabled() -> bool {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let Ok(run_key) = hkcu.open_subkey(RUN_KEY_PATH) else {
            return false;
        };
        let value: Result<String, _> = run_key.get_value(VALUE_NAME);
        matches!(value, Ok(v) if !v.trim().is_empty())
    }

    pub fn set_enabled(enabled: bool) -> Result<(), String> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let (run_key, _) = hkcu
            .create_subkey(RUN_KEY_PATH)
            .map_err(|e| format!("Failed to open Run key: {e}"))?;

        if enabled {
            let exe_path = std::env::current_exe()
                .map_err(|e| format!("Failed to resolve executable path: {e}"))?;
            let cmd = format_autostart_command(&exe_path.to_string_lossy());
            run_key
                .set_value(VALUE_NAME, &cmd)
                .map_err(|e| format!("Failed to save autostart value: {e}"))?;
        } else {
            match run_key.delete_value(VALUE_NAME) {
                Ok(()) => {}
                Err(err) if err.kind() == std::io::ErrorKind::NotFound => {}
                Err(err) => return Err(format!("Failed to remove autostart value: {err}")),
            }
        }
        Ok(())
    }
}

#[cfg(not(windows))]
mod platform {
    pub fn acquire_single_instance() -> bool {
        true
    }

    pub fn is_enabled() -> bool {
        false
    }

    pub fn set_enabled(_enabled: bool) -> Result<(), String> {
        Ok(())
    }
}

pub use platform::{acquire_single_instance, is_enabled, set_enabled};

#[cfg(test)]
mod tests {
    use super::{format_autostart_command, is_autostart_launch};

    #[test]
    fn quotes_executable_path_with_spaces() {
        let cmd = format_autostart_command(r"C:\Program Files\Orbit Actions\orbit-actions.exe");
        assert_eq!(
            cmd,
            "\"C:\\Program Files\\Orbit Actions\\orbit-actions.exe\" --autostart"
        );
    }

    #[test]
    fn detects_autostart_cli_flag() {
        assert!(is_autostart_launch(["orbit-actions.exe", "--autostart"]));
        assert!(!is_autostart_launch(["orbit-actions.exe"]));
        assert!(!is_autostart_launch(Vec::<String>::new()));
    }
}
