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

#[cfg(test)]
mod tests {
    use super::clamp_overlay_origin;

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
}
