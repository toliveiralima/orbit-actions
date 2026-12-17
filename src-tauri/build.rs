fn main() {
    // Rebuild embedded Windows resources when only the artwork changes.
    println!("cargo:rerun-if-changed=icons");
    tauri_build::build()
}
