use std::sync::atomic::{AtomicBool, AtomicI32, AtomicU64, AtomicU8, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

pub const BUTTON_RIGHT_HOLD: u8 = 0;
pub const BUTTON_MIDDLE_CLICK: u8 = 1;
pub const BUTTON_XBUTTON1: u8 = 2;
pub const BUTTON_XBUTTON2: u8 = 3;
pub const MOVE_THROTTLE_MS: u64 = 16;

/// Deduplicates identical cursor coordinates and rate-limits cursor-move IPC emissions
/// during hold-drag (~60 Hz) to avoid saturating the main thread / WebView2 on low-power CPUs.
pub struct MoveThrottle {
    min_interval: Duration,
    last_sent: Option<Instant>,
    last_pos: Option<(i32, i32)>,
}

impl MoveThrottle {
    pub fn new(min_interval: Duration) -> Self {
        Self {
            min_interval,
            last_sent: None,
            last_pos: None,
        }
    }

    pub fn reset(&mut self) {
        self.last_sent = None;
        self.last_pos = None;
    }

    pub fn should_emit(&mut self, x: i32, y: i32, now: Instant) -> bool {
        if self.last_pos == Some((x, y)) {
            return false;
        }
        if let Some(prev) = self.last_sent {
            if now.saturating_duration_since(prev) < self.min_interval {
                return false;
            }
        }
        self.last_sent = Some(now);
        self.last_pos = Some((x, y));
        true
    }
}

static MOUSE_ENABLED: AtomicBool = AtomicBool::new(true);
static SUSPENDED: AtomicBool = AtomicBool::new(false);
static OVERLAY_ACTIVE: AtomicBool = AtomicBool::new(false);
static WHEEL_INTERCEPT_ENABLED: AtomicBool = AtomicBool::new(true);
static EXCLUDED_APPS: Mutex<Vec<String>> = Mutex::new(Vec::new());
static MOUSE_BUTTON_MODE: AtomicU8 = AtomicU8::new(BUTTON_RIGHT_HOLD);
static HOLD_THRESHOLD_MS: AtomicU64 = AtomicU64::new(240);
static DRAG_TOLERANCE_PX: AtomicI32 = AtomicI32::new(10);

pub fn set_suspended(suspended: bool) {
    SUSPENDED.store(suspended, Ordering::SeqCst);
}

pub fn is_suspended() -> bool {
    SUSPENDED.load(Ordering::SeqCst)
}

pub fn set_overlay_active(active: bool) {
    OVERLAY_ACTIVE.store(active, Ordering::SeqCst);
}

#[cfg(test)]
pub fn is_overlay_active() -> bool {
    OVERLAY_ACTIVE.load(Ordering::SeqCst)
}

pub fn set_dial_wheel_enabled(enabled: bool) {
    WHEEL_INTERCEPT_ENABLED.store(enabled, Ordering::SeqCst);
}

#[cfg(test)]
pub fn is_dial_wheel_enabled() -> bool {
    WHEEL_INTERCEPT_ENABLED.load(Ordering::SeqCst)
}

/// Extracts signed vertical scroll delta from Win32 `MSLLHOOKSTRUCT.mouseData` high word.
/// Positive values indicate scrolling up (away from user); negative values indicate scrolling down.
pub fn extract_wheel_delta(mouse_data: u32) -> i16 {
    ((mouse_data >> 16) as u16) as i16
}

/// Strict safety gate for Orbit Dial: wheel events are intercepted ONLY while the radial overlay
/// is actively visible, the feature is enabled, and activation is not suspended.
pub fn should_intercept_wheel(overlay_active: bool, wheel_enabled: bool, suspended: bool) -> bool {
    overlay_active && wheel_enabled && !suspended
}

pub fn set_excluded_apps(apps: Vec<String>) {
    let cleaned: Vec<String> = apps
        .into_iter()
        .map(|s| s.trim().to_ascii_lowercase())
        .filter(|s| !s.is_empty())
        .take(128)
        .collect();
    if let Ok(mut guard) = EXCLUDED_APPS.lock() {
        *guard = cleaned;
    }
}

pub fn is_process_excluded_in(process_name: &str, excluded: &[String]) -> bool {
    let norm = process_name.trim().to_ascii_lowercase();
    if norm.is_empty() {
        return false;
    }
    let stem = norm.strip_suffix(".exe").unwrap_or(&norm);
    excluded.iter().any(|item| {
        let e = item.trim().to_ascii_lowercase();
        if e.is_empty() {
            return false;
        }
        let e_stem = e.strip_suffix(".exe").unwrap_or(&e);
        e == norm || e_stem == stem
    })
}

pub fn is_foreground_app_excluded() -> bool {
    let Some(proc_name) = get_foreground_process_name() else {
        return false;
    };
    let Ok(guard) = EXCLUDED_APPS.lock() else {
        return false;
    };
    is_process_excluded_in(&proc_name, &guard)
}

/// Checks whether mouse movement since `WM_RBUTTONDOWN` stays within the hold drag tolerance.
pub fn within_drag_tolerance(dx: i32, dy: i32, max_px: i32) -> bool {
    dx.abs() <= max_px && dy.abs() <= max_px
}

pub fn parse_mouse_button(mode: &str) -> u8 {
    match mode {
        "middle-click" => BUTTON_MIDDLE_CLICK,
        "xbutton1" => BUTTON_XBUTTON1,
        "xbutton2" => BUTTON_XBUTTON2,
        _ => BUTTON_RIGHT_HOLD,
    }
}

pub fn clamp_hold_threshold_ms(ms: u64) -> u64 {
    ms.clamp(120, 600)
}

pub fn clamp_drag_tolerance_px(px: i32) -> i32 {
    px.clamp(4, 32)
}

pub fn configure_mouse_activation(
    enabled: bool,
    button: &str,
    hold_threshold_ms: u64,
    drag_tolerance_px: i32,
) {
    MOUSE_ENABLED.store(enabled, Ordering::SeqCst);
    MOUSE_BUTTON_MODE.store(parse_mouse_button(button), Ordering::SeqCst);
    HOLD_THRESHOLD_MS.store(clamp_hold_threshold_ms(hold_threshold_ms), Ordering::SeqCst);
    DRAG_TOLERANCE_PX.store(clamp_drag_tolerance_px(drag_tolerance_px), Ordering::SeqCst);
}

#[cfg(windows)]
mod win {
    use std::sync::atomic::{AtomicBool, AtomicI32, AtomicU32, AtomicU64, Ordering};
    use std::sync::{mpsc, OnceLock};
    use std::time::{Duration, Instant};

    use windows_sys::Win32::Foundation::{CloseHandle, LPARAM, LRESULT, POINT, WPARAM};
    use windows_sys::Win32::System::Threading::{
        GetCurrentThreadId, OpenProcess, QueryFullProcessImageNameW,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        SendInput, INPUT, INPUT_0, INPUT_MOUSE, MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP,
        MOUSEINPUT, MOUSE_EVENT_FLAGS,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CallNextHookEx, DispatchMessageW, GetCursorPos, GetForegroundWindow, GetMessageW,
        GetWindowThreadProcessId, PostThreadMessageW, SetWindowsHookExW, TranslateMessage,
        UnhookWindowsHookEx, MSG, MSLLHOOKSTRUCT, WH_MOUSE_LL, WM_MBUTTONDOWN, WM_MBUTTONUP,
        WM_MOUSEMOVE, WM_MOUSEWHEEL, WM_QUIT, WM_RBUTTONDOWN, WM_RBUTTONUP, WM_XBUTTONDOWN,
        WM_XBUTTONUP,
    };

    use super::{
        extract_wheel_delta, should_intercept_wheel, within_drag_tolerance, MoveThrottle,
        BUTTON_MIDDLE_CLICK, BUTTON_RIGHT_HOLD, BUTTON_XBUTTON1, BUTTON_XBUTTON2,
        DRAG_TOLERANCE_PX, HOLD_THRESHOLD_MS, MOUSE_BUTTON_MODE, MOUSE_ENABLED, MOVE_THROTTLE_MS,
        OVERLAY_ACTIVE, SUSPENDED, WHEEL_INTERCEPT_ENABLED,
    };

    const LLMHF_INJECTED: u32 = 0x01;
    const ORBIT_INJECTED_TAG: usize = 0x4F52_4249;

    enum WorkerMsg {
        Start { gen_id: u64, x: i32, y: i32 },
        OpenImmediate { x: i32, y: i32 },
        Move { x: i32, y: i32 },
        Wheel { delta: i32 },
        ReplayDown,
        ReplayClick,
        Release { x: i32, y: i32 },
    }

    type WheelCallback = Box<dyn Fn(i32) + Send + Sync + 'static>;

    static IS_DOWN: AtomicBool = AtomicBool::new(false);
    static OPENED_BY_HOLD: AtomicBool = AtomicBool::new(false);
    static PASSTHROUGH_DRAG: AtomicBool = AtomicBool::new(false);
    static GENERATION: AtomicU64 = AtomicU64::new(0);
    static DOWN_X: AtomicI32 = AtomicI32::new(0);
    static DOWN_Y: AtomicI32 = AtomicI32::new(0);
    static HOOK_THREAD_ID: AtomicU32 = AtomicU32::new(0);
    static WORKER_TX: OnceLock<mpsc::Sender<WorkerMsg>> = OnceLock::new();
    static DIAL_WHEEL_CB: OnceLock<WheelCallback> = OnceLock::new();

    pub fn set_dial_wheel_callback<F>(cb: F)
    where
        F: Fn(i32) + Send + Sync + 'static,
    {
        let _ = DIAL_WHEEL_CB.set(Box::new(cb));
    }

    pub fn stop_right_hold_listener() {
        let tid = HOOK_THREAD_ID.swap(0, Ordering::SeqCst);
        if tid != 0 {
            // SAFETY: Posting `WM_QUIT` to the recorded hook thread ID wakes `GetMessageW`
            // so the hook thread exits its loop and calls `UnhookWindowsHookEx` cleanly.
            unsafe {
                PostThreadMessageW(tid, WM_QUIT, 0, 0);
            }
        }
    }

    pub fn is_holding() -> bool {
        IS_DOWN.load(Ordering::SeqCst) || OPENED_BY_HOLD.load(Ordering::SeqCst)
    }

    pub fn current_cursor_pos() -> Option<(f64, f64)> {
        let mut pt = POINT { x: 0, y: 0 };
        let ok = unsafe { GetCursorPos(&mut pt) };
        if ok != 0 {
            Some((pt.x as f64, pt.y as f64))
        } else {
            None
        }
    }

    /// Queries only the executable basename (e.g. `code.exe`) of the active foreground window.
    /// Uses least-privilege `PROCESS_QUERY_LIMITED_INFORMATION` and never reads window text.
    pub fn get_foreground_process_name() -> Option<String> {
        // SAFETY: `GetForegroundWindow` and `GetWindowThreadProcessId` take valid pointers and
        // return null/0 when no foreground window is available.
        let hwnd = unsafe { GetForegroundWindow() };
        if hwnd.is_null() {
            return None;
        }
        let mut pid: u32 = 0;
        unsafe {
            GetWindowThreadProcessId(hwnd, &mut pid);
        }
        if pid == 0 {
            return None;
        }
        // SAFETY: Opens the target process with least-privilege query access and closes the handle
        // before returning.
        let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid) };
        if handle.is_null() {
            return None;
        }
        let mut buf = [0u16; 512];
        let mut len = buf.len() as u32;
        let ok = unsafe { QueryFullProcessImageNameW(handle, 0, buf.as_mut_ptr(), &mut len) };
        unsafe {
            CloseHandle(handle);
        }
        if ok == 0 || len == 0 {
            return None;
        }
        let full = String::from_utf16_lossy(&buf[..len as usize]);
        full.rsplit(['\\', '/'])
            .next()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToString::to_string)
    }

    fn send_mouse_flags(flags_list: &[MOUSE_EVENT_FLAGS]) {
        let inputs: Vec<INPUT> = flags_list
            .iter()
            .map(|&flags| INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 {
                    mi: MOUSEINPUT {
                        dx: 0,
                        dy: 0,
                        mouseData: 0,
                        dwFlags: flags,
                        time: 0,
                        dwExtraInfo: ORBIT_INJECTED_TAG,
                    },
                },
            })
            .collect();

        if !inputs.is_empty() {
            unsafe {
                SendInput(
                    inputs.len() as u32,
                    inputs.as_ptr(),
                    std::mem::size_of::<INPUT>() as i32,
                );
            }
        }
    }

    unsafe extern "system" fn low_level_mouse_proc(
        n_code: i32,
        w_param: WPARAM,
        l_param: LPARAM,
    ) -> LRESULT {
        if n_code >= 0 && l_param != 0 {
            let info = &*(l_param as *const MSLLHOOKSTRUCT);
            if (info.flags & LLMHF_INJECTED) == 0 && info.dwExtraInfo != ORBIT_INJECTED_TAG {
                let msg = w_param as u32;
                if msg == WM_MOUSEWHEEL {
                    let active = OVERLAY_ACTIVE.load(Ordering::SeqCst);
                    let enabled = WHEEL_INTERCEPT_ENABLED.load(Ordering::SeqCst);
                    let suspended = SUSPENDED.load(Ordering::SeqCst);
                    if should_intercept_wheel(active, enabled, suspended) {
                        let delta = extract_wheel_delta(info.mouseData) as i32;
                        if delta != 0 {
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::Wheel { delta });
                            }
                        }
                        return 1;
                    }
                    return CallNextHookEx(std::ptr::null_mut(), n_code, w_param, l_param);
                }

                if !MOUSE_ENABLED.load(Ordering::SeqCst) || SUSPENDED.load(Ordering::SeqCst) {
                    return CallNextHookEx(std::ptr::null_mut(), n_code, w_param, l_param);
                }

                let mode = MOUSE_BUTTON_MODE.load(Ordering::SeqCst);

                if msg == WM_MOUSEMOVE {
                    if IS_DOWN.load(Ordering::SeqCst) && !PASSTHROUGH_DRAG.load(Ordering::SeqCst) {
                        if OPENED_BY_HOLD.load(Ordering::SeqCst) {
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::Move {
                                    x: info.pt.x,
                                    y: info.pt.y,
                                });
                            }
                        } else if mode == BUTTON_RIGHT_HOLD {
                            let dx = info.pt.x - DOWN_X.load(Ordering::SeqCst);
                            let dy = info.pt.y - DOWN_Y.load(Ordering::SeqCst);
                            let tol = DRAG_TOLERANCE_PX.load(Ordering::SeqCst);
                            if !within_drag_tolerance(dx, dy, tol) {
                                PASSTHROUGH_DRAG.store(true, Ordering::SeqCst);
                                GENERATION.fetch_add(1, Ordering::SeqCst);
                                if let Some(tx) = WORKER_TX.get() {
                                    let _ = tx.send(WorkerMsg::ReplayDown);
                                }
                            }
                        }
                    }
                    return CallNextHookEx(std::ptr::null_mut(), n_code, w_param, l_param);
                }

                match mode {
                    BUTTON_RIGHT_HOLD => {
                        if msg == WM_RBUTTONDOWN {
                            let x = info.pt.x;
                            let y = info.pt.y;
                            DOWN_X.store(x, Ordering::SeqCst);
                            DOWN_Y.store(y, Ordering::SeqCst);
                            OPENED_BY_HOLD.store(false, Ordering::SeqCst);
                            PASSTHROUGH_DRAG.store(false, Ordering::SeqCst);
                            IS_DOWN.store(true, Ordering::SeqCst);
                            let gen_id = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::Start { gen_id, x, y });
                            }
                            // Swallow WM_RBUTTONDOWN; replayed via SendInput only on short click or drag.
                            return 1;
                        } else if msg == WM_RBUTTONUP {
                            IS_DOWN.store(false, Ordering::SeqCst);
                            GENERATION.fetch_add(1, Ordering::SeqCst);
                            if PASSTHROUGH_DRAG.swap(false, Ordering::SeqCst) {
                                return CallNextHookEx(
                                    std::ptr::null_mut(),
                                    n_code,
                                    w_param,
                                    l_param,
                                );
                            }
                            if OPENED_BY_HOLD.swap(false, Ordering::SeqCst) {
                                if let Some(tx) = WORKER_TX.get() {
                                    let _ = tx.send(WorkerMsg::Release {
                                        x: info.pt.x,
                                        y: info.pt.y,
                                    });
                                }
                                return 1;
                            }
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::ReplayClick);
                            }
                            return 1;
                        }
                    }
                    BUTTON_MIDDLE_CLICK => {
                        if msg == WM_MBUTTONDOWN {
                            PASSTHROUGH_DRAG.store(false, Ordering::SeqCst);
                            IS_DOWN.store(true, Ordering::SeqCst);
                            OPENED_BY_HOLD.store(true, Ordering::SeqCst);
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::OpenImmediate {
                                    x: info.pt.x,
                                    y: info.pt.y,
                                });
                            }
                            return 1;
                        } else if msg == WM_MBUTTONUP && IS_DOWN.swap(false, Ordering::SeqCst) {
                            if OPENED_BY_HOLD.swap(false, Ordering::SeqCst) {
                                if let Some(tx) = WORKER_TX.get() {
                                    let _ = tx.send(WorkerMsg::Release {
                                        x: info.pt.x,
                                        y: info.pt.y,
                                    });
                                }
                            }
                            return 1;
                        }
                    }
                    BUTTON_XBUTTON1 | BUTTON_XBUTTON2 => {
                        let expected_xbtn: u16 = if mode == BUTTON_XBUTTON1 { 1 } else { 2 };
                        let xbtn = ((info.mouseData >> 16) & 0xFFFF) as u16;
                        if xbtn == expected_xbtn {
                            if msg == WM_XBUTTONDOWN {
                                PASSTHROUGH_DRAG.store(false, Ordering::SeqCst);
                                IS_DOWN.store(true, Ordering::SeqCst);
                                OPENED_BY_HOLD.store(true, Ordering::SeqCst);
                                if let Some(tx) = WORKER_TX.get() {
                                    let _ = tx.send(WorkerMsg::OpenImmediate {
                                        x: info.pt.x,
                                        y: info.pt.y,
                                    });
                                }
                                return 1;
                            } else if msg == WM_XBUTTONUP && IS_DOWN.swap(false, Ordering::SeqCst) {
                                if OPENED_BY_HOLD.swap(false, Ordering::SeqCst) {
                                    if let Some(tx) = WORKER_TX.get() {
                                        let _ = tx.send(WorkerMsg::Release {
                                            x: info.pt.x,
                                            y: info.pt.y,
                                        });
                                    }
                                }
                                return 1;
                            }
                        }
                    }
                    _ => {}
                }
            }
        }
        CallNextHookEx(std::ptr::null_mut(), n_code, w_param, l_param)
    }

    pub fn start_right_hold_listener<FOpen, FMove, FRelease>(
        on_hold_open: FOpen,
        on_hold_move: FMove,
        on_hold_release: FRelease,
    ) where
        FOpen: Fn(f64, f64) + Send + 'static,
        FMove: Fn(f64, f64) + Send + 'static,
        FRelease: Fn(f64, f64) + Send + 'static,
    {
        let (tx, rx) = mpsc::channel::<WorkerMsg>();
        if WORKER_TX.set(tx).is_err() {
            eprintln!("[orbit-actions] right-button hold listener already initialized");
            return;
        }

        std::thread::spawn(move || {
            let mut pending: Option<(u64, i32, i32)> = None;
            let mut move_throttle = MoveThrottle::new(Duration::from_millis(MOVE_THROTTLE_MS));
            loop {
                let next = match pending {
                    Some((gen_id, x, y)) => {
                        let threshold_ms = HOLD_THRESHOLD_MS.load(Ordering::SeqCst);
                        match rx.recv_timeout(Duration::from_millis(threshold_ms)) {
                            Ok(msg) => Some(msg),
                            Err(mpsc::RecvTimeoutError::Timeout) => {
                                if IS_DOWN.load(Ordering::SeqCst)
                                    && !PASSTHROUGH_DRAG.load(Ordering::SeqCst)
                                    && GENERATION.load(Ordering::SeqCst) == gen_id
                                {
                                    OPENED_BY_HOLD.store(true, Ordering::SeqCst);
                                    on_hold_open(x as f64, y as f64);
                                }
                                pending = None;
                                continue;
                            }
                            Err(mpsc::RecvTimeoutError::Disconnected) => break,
                        }
                    }
                    None => match rx.recv() {
                        Ok(msg) => Some(msg),
                        Err(_) => break,
                    },
                };

                if let Some(msg) = next {
                    match msg {
                        WorkerMsg::Start { gen_id, x, y } => {
                            crate::actions::capture_foreground_target();
                            move_throttle.reset();
                            pending = Some((gen_id, x, y));
                        }
                        WorkerMsg::OpenImmediate { x, y } => {
                            crate::actions::capture_foreground_target();
                            move_throttle.reset();
                            pending = None;
                            on_hold_open(x as f64, y as f64);
                        }
                        WorkerMsg::Move { x, y } => {
                            if move_throttle.should_emit(x, y, Instant::now()) {
                                on_hold_move(x as f64, y as f64);
                            }
                        }
                        WorkerMsg::Wheel { delta } => {
                            if let Some(cb) = DIAL_WHEEL_CB.get() {
                                cb(delta);
                            }
                        }
                        WorkerMsg::ReplayDown => {
                            move_throttle.reset();
                            pending = None;
                            send_mouse_flags(&[MOUSEEVENTF_RIGHTDOWN]);
                        }
                        WorkerMsg::ReplayClick => {
                            move_throttle.reset();
                            pending = None;
                            send_mouse_flags(&[MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP]);
                        }
                        WorkerMsg::Release { x, y } => {
                            move_throttle.reset();
                            pending = None;
                            on_hold_release(x as f64, y as f64);
                        }
                    }
                }
            }
        });

        std::thread::spawn(|| {
            // SAFETY: `GetCurrentThreadId` has no preconditions and returns the Win32 TID of this thread.
            let tid = unsafe { GetCurrentThreadId() };
            HOOK_THREAD_ID.store(tid, Ordering::SeqCst);

            // SAFETY: Installing a process-global `WH_MOUSE_LL` hook on a dedicated message-loop
            // thread with a valid `extern "system"` callback (`low_level_mouse_proc`). The hook is
            // explicitly unhooked via `UnhookWindowsHookEx` when `GetMessageW` receives `WM_QUIT`.
            unsafe {
                let hook = SetWindowsHookExW(
                    WH_MOUSE_LL,
                    Some(low_level_mouse_proc),
                    std::ptr::null_mut(),
                    0,
                );
                if hook.is_null() {
                    HOOK_THREAD_ID.store(0, Ordering::SeqCst);
                    eprintln!("[orbit-actions] failed to install WH_MOUSE_LL hook");
                    return;
                }
                let mut msg: MSG = std::mem::zeroed();
                while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                    TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
                UnhookWindowsHookEx(hook);
                HOOK_THREAD_ID.store(0, Ordering::SeqCst);
            }
        });
    }
}

#[cfg(not(windows))]
mod win {
    pub fn is_holding() -> bool {
        false
    }

    pub fn current_cursor_pos() -> Option<(f64, f64)> {
        None
    }

    pub fn get_foreground_process_name() -> Option<String> {
        None
    }

    pub fn set_dial_wheel_callback<F>(_cb: F)
    where
        F: Fn(i32) + Send + Sync + 'static,
    {
    }

    pub fn start_right_hold_listener<FOpen, FMove, FRelease>(
        _on_hold_open: FOpen,
        _on_hold_move: FMove,
        _on_hold_release: FRelease,
    ) where
        FOpen: Fn(f64, f64) + Send + 'static,
        FMove: Fn(f64, f64) + Send + 'static,
        FRelease: Fn(f64, f64) + Send + 'static,
    {
    }
    pub fn stop_right_hold_listener() {}
}

pub use win::{
    current_cursor_pos, get_foreground_process_name, is_holding, set_dial_wheel_callback,
    start_right_hold_listener, stop_right_hold_listener,
};

#[cfg(test)]
mod tests {
    use super::{
        clamp_drag_tolerance_px, clamp_hold_threshold_ms, parse_mouse_button,
        within_drag_tolerance, MoveThrottle, BUTTON_MIDDLE_CLICK, BUTTON_RIGHT_HOLD,
        BUTTON_XBUTTON1, BUTTON_XBUTTON2, MOVE_THROTTLE_MS,
    };
    use std::time::{Duration, Instant};

    #[test]
    fn move_throttle_deduplicates_and_rate_limits_cursor_updates() {
        let mut throttle = MoveThrottle::new(Duration::from_millis(MOVE_THROTTLE_MS));
        let t0 = Instant::now();

        assert!(throttle.should_emit(100, 100, t0));
        // Duplicate coordinate even after interval is ignored
        assert!(!throttle.should_emit(100, 100, t0 + Duration::from_millis(20)));
        // Different coordinate within interval is throttled
        assert!(!throttle.should_emit(105, 100, t0 + Duration::from_millis(5)));
        // Different coordinate after interval is emitted
        assert!(throttle.should_emit(110, 100, t0 + Duration::from_millis(16)));
        // After reset, same coordinate is accepted again immediately
        throttle.reset();
        assert!(throttle.should_emit(110, 100, t0 + Duration::from_millis(17)));
    }

    #[test]
    fn accepts_small_jitter_within_tolerance() {
        assert!(within_drag_tolerance(0, 0, 10));
        assert!(within_drag_tolerance(10, -10, 10));
    }

    #[test]
    fn cancels_hold_when_right_dragging() {
        assert!(!within_drag_tolerance(11, 0, 10));
        assert!(!within_drag_tolerance(-4, 15, 10));
    }

    #[test]
    fn handles_exact_negative_boundary() {
        assert!(within_drag_tolerance(-10, 10, 10));
        assert!(!within_drag_tolerance(-11, 0, 10));
    }

    #[test]
    fn parses_mouse_button_modes_and_clamps_thresholds() {
        assert_eq!(parse_mouse_button("right-hold"), BUTTON_RIGHT_HOLD);
        assert_eq!(parse_mouse_button("middle-click"), BUTTON_MIDDLE_CLICK);
        assert_eq!(parse_mouse_button("xbutton1"), BUTTON_XBUTTON1);
        assert_eq!(parse_mouse_button("xbutton2"), BUTTON_XBUTTON2);
        assert_eq!(parse_mouse_button("unknown"), BUTTON_RIGHT_HOLD);

        assert_eq!(clamp_hold_threshold_ms(50), 120);
        assert_eq!(clamp_hold_threshold_ms(240), 240);
        assert_eq!(clamp_hold_threshold_ms(900), 600);

        assert_eq!(clamp_drag_tolerance_px(1), 4);
        assert_eq!(clamp_drag_tolerance_px(10), 10);
        assert_eq!(clamp_drag_tolerance_px(100), 32);
    }

    #[test]
    fn matches_excluded_process_names_case_insensitively() {
        let excluded = vec!["valorant.exe".to_string(), "obs64".to_string()];
        assert!(super::is_process_excluded_in("VALORANT.EXE", &excluded));
        assert!(super::is_process_excluded_in("valorant", &excluded));
        assert!(super::is_process_excluded_in("obs64.exe", &excluded));
        assert!(!super::is_process_excluded_in("code.exe", &excluded));
        assert!(!super::is_process_excluded_in("", &excluded));
    }

    #[test]
    fn suspension_flag_toggles_cleanly() {
        super::set_suspended(true);
        assert!(super::is_suspended());
        super::set_suspended(false);
        assert!(!super::is_suspended());
    }

    #[test]
    fn wheel_delta_and_intercept_gate_behave_safely() {
        assert_eq!(super::extract_wheel_delta(120u32 << 16), 120);
        assert_eq!(
            super::extract_wheel_delta((-120i16 as u16 as u32) << 16),
            -120
        );
        assert_eq!(super::extract_wheel_delta(0), 0);

        // Strictly intercepts ONLY when overlay is visible, enabled, and not suspended
        assert!(super::should_intercept_wheel(true, true, false));
        assert!(!super::should_intercept_wheel(false, true, false));
        assert!(!super::should_intercept_wheel(true, false, false));
        assert!(!super::should_intercept_wheel(true, true, true));

        super::set_overlay_active(false);
        assert!(!super::is_overlay_active());
        super::set_overlay_active(true);
        assert!(super::is_overlay_active());
        super::set_overlay_active(false);

        super::set_dial_wheel_enabled(false);
        assert!(!super::is_dial_wheel_enabled());
        super::set_dial_wheel_enabled(true);
        assert!(super::is_dial_wheel_enabled());
    }
}
