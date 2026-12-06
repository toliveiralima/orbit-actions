/// Computes the top-left physical origin `(x, y)` for the radial overlay
/// centered on `(cursor_x, cursor_y)`, clamped within the target monitor's
/// physical bounds plus `margin` without moving the user's cursor.
#[allow(clippy::too_many_arguments)]
pub fn clamp_overlay_origin(
    cursor_x: f64,
    cursor_y: f64,
    overlay_w: i32,
    overlay_h: i32,
    mon_x: i32,
    mon_y: i32,
    mon_w: i32,
    mon_h: i32,
    margin: i32,
) -> (i32, i32) {
    let ideal_x = (cursor_x - (overlay_w as f64) / 2.0).round() as i32;
    let ideal_y = (cursor_y - (overlay_h as f64) / 2.0).round() as i32;

    let min_x = mon_x + margin;
    let min_y = mon_y + margin;
    let max_x = (mon_x + mon_w - overlay_w - margin).max(min_x);
    let max_y = (mon_y + mon_h - overlay_h - margin).max(min_y);

    (ideal_x.clamp(min_x, max_x), ideal_y.clamp(min_y, max_y))
}

/// Maps physical screen coordinates `(screen_x, screen_y)` into logical
/// coordinates relative to the overlay window's top-left origin.
pub fn screen_to_overlay_logical(
    screen_x: f64,
    screen_y: f64,
    origin_x: i32,
    origin_y: i32,
    scale: f64,
) -> (f64, f64) {
    let safe_scale = if scale > 0.0 { scale } else { 1.0 };
    (
        (screen_x - f64::from(origin_x)) / safe_scale,
        (screen_y - f64::from(origin_y)) / safe_scale,
    )
}

#[cfg(test)]
mod tests {
    use super::{clamp_overlay_origin, screen_to_overlay_logical};

    #[test]
    fn centers_on_primary_monitor() {
        let pos = clamp_overlay_origin(960.0, 540.0, 400, 400, 0, 0, 1920, 1080, 8);
        assert_eq!(pos, (760, 340));
    }

    #[test]
    fn clamps_right_and_bottom_edges() {
        let pos = clamp_overlay_origin(1910.0, 1070.0, 400, 400, 0, 0, 1920, 1080, 8);
        assert_eq!(pos, (1512, 672));
    }

    #[test]
    fn clamps_top_left_corner() {
        let pos = clamp_overlay_origin(10.0, 12.0, 400, 400, 0, 0, 1920, 1080, 8);
        assert_eq!(pos, (8, 8));
    }

    #[test]
    fn supports_secondary_monitor_with_negative_x() {
        let pos = clamp_overlay_origin(-100.0, 500.0, 400, 400, -1920, 0, 1920, 1080, 8);
        assert_eq!(pos, (-408, 300));
    }

    #[test]
    fn supports_high_dpi_scaled_overlay() {
        // 400 logical px at 150% DPI = 600 physical px
        let pos = clamp_overlay_origin(1900.0, 1050.0, 600, 600, 0, 0, 1920, 1080, 12);
        assert_eq!(pos, (1308, 468));
    }

    #[test]
    fn converts_screen_coords_to_logical_overlay() {
        assert_eq!(
            screen_to_overlay_logical(960.0, 540.0, 760, 340, 1.0),
            (200.0, 200.0)
        );
        assert_eq!(
            screen_to_overlay_logical(1060.0, 640.0, 760, 340, 1.5),
            (200.0, 200.0)
        );
    }
}
