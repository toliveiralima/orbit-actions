/// Checks whether mouse movement since `WM_RBUTTONDOWN` stays within the hold drag tolerance.
pub fn within_drag_tolerance(dx: i32, dy: i32, max_px: i32) -> bool {
    dx.abs() <= max_px && dy.abs() <= max_px
}

#[cfg(windows)]
mod win {
    use std::sync::atomic::{AtomicBool, AtomicI32, AtomicU64, Ordering};
    use std::sync::{mpsc, OnceLock};
    use std::time::Duration;

    use windows_sys::Win32::Foundation::{LPARAM, LRESULT, POINT, WPARAM};
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        SendInput, INPUT, INPUT_0, INPUT_MOUSE, MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP,
        MOUSEINPUT, MOUSE_EVENT_FLAGS,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CallNextHookEx, DispatchMessageW, GetCursorPos, GetMessageW, SetWindowsHookExW,
        TranslateMessage, UnhookWindowsHookEx, MSG, MSLLHOOKSTRUCT, WH_MOUSE_LL, WM_MOUSEMOVE,
        WM_RBUTTONDOWN, WM_RBUTTONUP,
    };

    use super::within_drag_tolerance;

    const HOLD_THRESHOLD_MS: u64 = 240;
    const DRAG_TOLERANCE_PX: i32 = 10;
    const LLMHF_INJECTED: u32 = 0x01;
    const ORBIT_INJECTED_TAG: usize = 0x4F52_4249;

    enum WorkerMsg {
        Start { gen_id: u64, x: i32, y: i32 },
        Move { x: i32, y: i32 },
        ReplayDown,
        ReplayClick,
        Release { x: i32, y: i32 },
    }

    static IS_DOWN: AtomicBool = AtomicBool::new(false);
    static OPENED_BY_HOLD: AtomicBool = AtomicBool::new(false);
    static PASSTHROUGH_DRAG: AtomicBool = AtomicBool::new(false);
    static GENERATION: AtomicU64 = AtomicU64::new(0);
    static DOWN_X: AtomicI32 = AtomicI32::new(0);
    static DOWN_Y: AtomicI32 = AtomicI32::new(0);
    static WORKER_TX: OnceLock<mpsc::Sender<WorkerMsg>> = OnceLock::new();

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
                } else if msg == WM_MOUSEMOVE {
                    if IS_DOWN.load(Ordering::SeqCst) && !PASSTHROUGH_DRAG.load(Ordering::SeqCst) {
                        if OPENED_BY_HOLD.load(Ordering::SeqCst) {
                            if let Some(tx) = WORKER_TX.get() {
                                let _ = tx.send(WorkerMsg::Move {
                                    x: info.pt.x,
                                    y: info.pt.y,
                                });
                            }
                        } else {
                            let dx = info.pt.x - DOWN_X.load(Ordering::SeqCst);
                            let dy = info.pt.y - DOWN_Y.load(Ordering::SeqCst);
                            if !within_drag_tolerance(dx, dy, DRAG_TOLERANCE_PX) {
                                PASSTHROUGH_DRAG.store(true, Ordering::SeqCst);
                                GENERATION.fetch_add(1, Ordering::SeqCst);
                                if let Some(tx) = WORKER_TX.get() {
                                    let _ = tx.send(WorkerMsg::ReplayDown);
                                }
                            }
                        }
                    }
                } else if msg == WM_RBUTTONUP {
                    IS_DOWN.store(false, Ordering::SeqCst);
                    GENERATION.fetch_add(1, Ordering::SeqCst);
                    if PASSTHROUGH_DRAG.swap(false, Ordering::SeqCst) {
                        return CallNextHookEx(std::ptr::null_mut(), n_code, w_param, l_param);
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
            loop {
                let next = match pending {
                    Some((gen_id, x, y)) => {
                        match rx.recv_timeout(Duration::from_millis(HOLD_THRESHOLD_MS)) {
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
                            pending = Some((gen_id, x, y));
                        }
                        WorkerMsg::Move { x, y } => {
                            on_hold_move(x as f64, y as f64);
                        }
                        WorkerMsg::ReplayDown => {
                            pending = None;
                            send_mouse_flags(&[MOUSEEVENTF_RIGHTDOWN]);
                        }
                        WorkerMsg::ReplayClick => {
                            pending = None;
                            send_mouse_flags(&[MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP]);
                        }
                        WorkerMsg::Release { x, y } => {
                            pending = None;
                            on_hold_release(x as f64, y as f64);
                        }
                    }
                }
            }
        });

        std::thread::spawn(|| unsafe {
            let hook = SetWindowsHookExW(
                WH_MOUSE_LL,
                Some(low_level_mouse_proc),
                std::ptr::null_mut(),
                0,
            );
            if hook.is_null() {
                eprintln!("[orbit-actions] failed to install WH_MOUSE_LL hook");
                return;
            }
            let mut msg: MSG = std::mem::zeroed();
            while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
            UnhookWindowsHookEx(hook);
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
}

pub use win::{current_cursor_pos, is_holding, start_right_hold_listener};

#[cfg(test)]
mod tests {
    use super::within_drag_tolerance;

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
}
