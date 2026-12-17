# Orbit Actions branding

This document records the approved Orbit Actions and developer identity assets used by the desktop app. The portfolio is the source of truth for both marks.

## Official sources

- Portfolio: <https://toliveiralima.pages.dev/>
- Orbit Actions logo source: [`src/assets/brand/orbit-actions.png`](../src/assets/brand/orbit-actions.png), copied unchanged from the portfolio's approved project artwork.
- Developer wordmark source: [`src/assets/brand/toliveiralima-wordmark.svg`](../src/assets/brand/toliveiralima-wordmark.svg), copied unchanged from the portfolio's approved dark wordmark.
- Transparent UI variants: [`orbit-actions-transparent.png`](../src/assets/brand/orbit-actions-transparent.png), [`orbit-actions-icon-transparent.png`](../src/assets/brand/orbit-actions-icon-transparent.png), and [`toliveiralima-wordmark-transparent.svg`](../src/assets/brand/toliveiralima-wordmark-transparent.svg). These are display derivatives; the originals above remain untouched.
- Reference crop (archive only): [`src-tauri/icons/orbit-actions-icon-source.png`](../src-tauri/icons/orbit-actions-icon-source.png), a square crop of the Saturn emblem from the approved 1536 × 512 PNG. Its source rectangle is `(77, 57, 400, 400)`; no paths, geometry, or colors were redrawn.

The portfolio contains no original vector artwork for the Orbit Actions logo and no alternate light-surface developer wordmark. Do not describe the raster artwork as a vector or synthesize an alternate logo. Use transparent derivatives on all surfaces, including the Windows tray, executable and installer.

## Transparent UI variants

Regenerate display variants from the untouched official sources. For PNGs, map near-black background pixels (`max(R, G, B) <= 10`) to alpha `0`, keep interior foreground pixels (`max >= 238` for neutral white text, `max >= 242` for violet/lavender artwork) 100% opaque with their exact original RGB values, and unpremultiply intermediate anti-aliased edge pixels against pure black so there is no dark halo on Lunar or Alchemy surfaces. For the SVG wordmark, remove only its full-canvas black `<rect>` from the derivative. Never overwrite the source assets. Use transparent CSS backgrounds on the images. Keep the original crop for reference only.

## Color and typography

- Orbit Actions artwork: absolute black `#000000`, white `#FFFFFF`, and the original violet Saturn artwork (the most common exact violet pixel in the approved raster is `#7B50F7`). Use the artwork itself as the color authority.
- Developer wordmark: black `#000000`, white `#FFFFFF`, violet `.dev` accent `#A78BFA`, and secondary violet `#C4B5FD`, as specified by the portfolio.
- Both themes show the native panel color behind the artwork.
- Product surfaces continue to use the Lunar and Alchemy tokens in [`DESIGN.md`](../DESIGN.md); the personal wordmark remains secondary to Orbit Actions.
- The Lunar theme follows the portfolio dark palette. Use black for the canvas, `#121212` and `#1A1A1A` for surfaces, `#333333` for borders, `#A78BFA` for actions and `#C4B5FD` for focus. Alchemy retains its gold palette.
- Geist for content and JetBrains Mono for navigation, primary actions, links and metadata are served offline from [public/fonts](../public/fonts). The two Latin variable fonts and OFL notices come from the same Fontsource packages as the portfolio.

## Generated app icons

The Tauri CLI generated the platform bundle assets from the 400 × 400 transparent derivative:

- PNG: 16, 20, 24, 32, 48, 64, 128, 256, 512, and 1024 px.
- Tauri defaults: `32x32.png`, `64x64.png`, `128x128.png`, `128x128@2x.png`, `icon.png`, `icon.ico`, and `icon.icns`.

The 32 px, 128 px, and ICO resources are configured for the current Windows bundle. The system tray uses Tauri's default window icon, so it receives the same artwork. The project currently targets Windows; Android, iOS, and Store-only exports are not shipped.

Regenerate from the repository root using a temporary output folder to avoid unrelated mobile and Store assets.

```powershell
$source = 'src/assets/brand/orbit-actions-icon-transparent.png'
$dest = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
npm.cmd exec -- tauri icon $source --output $dest
if ($LASTEXITCODE) { throw 'Icon generation failed' }
npm.cmd exec -- tauri icon $source --png 16,20,24,32,48,64,128,256,512,1024 --output $dest
if ($LASTEXITCODE) { throw 'PNG generation failed' }
Get-ChildItem $dest -File | Where-Object Name -Match '^(icon\.(png|ico|icns)|\d+x\d+(@2x)?\.png)$' | Copy-Item -Destination src-tauri/icons
Copy-Item src-tauri/icons/icon.ico public/favicon.ico
Copy-Item src-tauri/icons/32x32.png public/icons/32x32.png
npm.cmd test
```

After building the Windows x64 NSIS bundle, run `node scripts/check-windows-icons.mjs` from the repository root. It checks for every ICO frame in the application and installer. The Rust build script tracks the icons folder so that incremental builds refresh embedded resources. Both NSIS installer and uninstaller reference the same ICO.

Check 16, 20 and 24 px exports on light and dark surfaces before packaging. Larger sizes are raster upscales of the approved crop.

## Usage

- Use the full Orbit Actions artwork in app branding, About, the developer project section, README, and documentation.
- Use the crop of the original Saturn emblem for compact app surfaces such as the radial center, onboarding, tray, and native application icon.
- README files use the full transparent logo in dark mode and the Saturn symbol on light backgrounds to avoid white text on white.
- Display the transparent developer SVG at up to 208 px wide. Preserve its proportions and violet suffix.
- Personal links must point to `https://toliveiralima.pages.dev/`, `https://github.com/toliveiralima`, the portfolio-confirmed LinkedIn profile, or the published professional email. `toliveiralima.dev` is the visual brand name, not a website URL.
- Keep external navigation local-first and restricted to the approved destinations. Do not add analytics, remote images, or CDN dependencies.
