---
name: faiz-motion-showreel
description: >-
  Locked specification, design system, rendering pipeline, and mandatory QA checklist for
  Faiz Az-Zahra's portfolio showreel video (`public/motion/showreel.mp4` and
  `motion/FAIZ-SHOWREEL-EXTREME.mp4`). ALWAYS load and follow this skill before editing,
  re-rendering, or patching any part of the portfolio motion showreel so every visual element,
  color theme, typography alignment, 3D 12-project wall climax, and black fade-out remains
  100% consistent across revisions.
---

# Faiz Az-Zahra — Motion Showreel Production Standard

Use this skill whenever the user requests any edit, addition, or re-render of the portfolio showreel video (`motion/FAIZ-SHOWREEL-EXTREME.mp4` and `public/motion/showreel.mp4`).

---

## 1. Locked Visual & Editorial Invariants (NEVER Break or Regress)

Every single render of the showreel **MUST** preserve all of the following approved design decisions unless the user explicitly asks to change a specific one:

1. **Full-Bleed 16:9 Cinema (`1920×1080`, `30fps`, `41.25s`, 128 BPM)**:
   - **NO** black top/bottom letterbox bars (`.letterbox-top`, `.letterbox-bot`).
   - **NO** top/bottom HUD overlays (`FAIZ AZ-ZAHRA // SHOWREEL`, timecode, FPS labels).
2. **Unified Single Brand Color Theme Across ALL 12 Projects**:
   - Every project segment uses the exact same deep obsidian studio canvas (`#112430 → #0a141c → #060a0f`) and cyan-teal accents (`#0E7490` & `#38BDF8`) so real project screenshots pop consistently without jarring color jumps.
3. **Title Screen (`1.875s – 4.6875s`)**:
   - Kicker: `CREATIVE DESIGNER & DEVELOPER`
   - Main Title: `FAIZ AZ-ZAHRA`
   - Sub-title (outlined): **`PORTFOLIO 2026`** (NEVER `"SHOWREEL"` or `"SHOWCASE"`).
4. **Vertically Centered Left Project Metadata (`.proj-meta`)**:
   - Positioned at `left: 84px; top: 50%; max-width: 530px;` with `translate3d(..., -50%, 0)` so every project badge, title, and role stays **vertically centered** and aligned with the 3D showcase mockup on the right — NEVER anchored near the bottom edge where ultrawide cropping or web controls (`Sound On` / `Skip to Work`) could crowd it.
   - Titles longer than 15 characters scale down cleanly (`58px` vs `74px`), and right showcase cards stay at `width: 1140px; right: 76px;` so left text never collides with mockups.
5. **Project-Specific Approved Rules**:
   - **Blindpix (`09`)**: **NO** blue concentric rings (`#fx-prism`) overlapping the mockup.
   - **Taksi Barang (`03`) & Thrift Space (`04`)**: 3 bezel-less iPhone 15 Pro 3D mockups using the real vertical screens (`taksibarang1/2/3.png` and `Onboarding / Detail Produk / Payment.png`).
   - **HematCuy (`02`)**: Dual-screen reveal (`hematcuy1.png` → `hematcuy2.png`) with glowing cyan scanline.
   - **Next Design (`06`)**: Clean Figma selection bounding box (`1600 × 1200 • AUTO-LAYOUT`) + animated `Faiz` cursor.
   - **Jeruji Inspirasi (`07`)**: 7 vertical cyan-teal/obsidian shutter blades slicing open.
   - **Reesen (`10`)**: Curved glowing cyan flight-path SVG arc + aerodynamic bank.
6. **Climax — 3D Tilted Cinema Wall of ALL 12 Projects (`35.625s – 38.4375s`) — CRITICAL INVARIANT**:
   - **MUST** display all 12 projects arranged in 3 opposing parallax rows tilted in 3D perspective behind `12 PROJECTS` / `DESIGN • ENGINEERING • MOTION`.
   - **Why it previously vanished & how it is permanently locked**:
     - The Google Fonts `<link>` MUST be non-blocking (`media="print" onload="this.media='all'"`) and `mountWallSkeleton()` MUST mount `#wall-row-0..2` synchronously on script parse so a slow external font response can NEVER prevent `buildWallOfWork()` from populating `#wall-plane`.
     - Every render script MUST poll until `typeof window.preloadAllAssets === 'function'`, fail hard if `Runtime.evaluate` returns `exceptionDetails`, and assert `wallLoaded === 18` before capturing a single frame.
     - `#layer-wall` MUST NEVER use `display: none` (always keep `display: block !important; visibility: hidden/visible; opacity: 0/1; transform-style: flat !important;`).
     - `buildWallOfWork()` pre-downscales the 12 project images onto `520×366` `<canvas>` JPEG data URLs (~12 MB total VRAM instead of ~140 MB raw PNGs) and calls `img.decode()` so headless Chrome NEVER evicts their GPU textures.
7. **Finale Outro (`38.4375s – 41.25s`) & Cinema Fade-to-Black**:
   - Displays `READY TO COLLABORATE` / `LET'S WORK TOGETHER.` / contact info.
   - **MUST** end with a smooth pure-black `#000000` full-screen fade-out veil (`#outro-black-fade`) over the final `1.05s` (`40.20s → 41.13s`), holding pure black at `41.15s–41.25s`.
8. **Beat-Synced 48kHz Stereo Audio (`128 BPM`)**:
   - All cuts land on exact 128 BPM beats (`BEAT = 60 / 128 = 0.46875s`), muxed with the synthesized 48kHz stereo track (`AAC 256k` master, `AAC 128k` web).

---

## 2. Canonical Source Files & Render Pipeline

Source scripts are stored permanently in this skill's `scripts/` folder:
- Scene template: `.agents/skills/faiz-motion-showreel/scripts/extreme_scene.html`
- Full 2-process parallel renderer + audio synth: `.agents/skills/faiz-motion-showreel/scripts/render_extreme.mjs`

### Outputs Produced Together (Always Update BOTH)
1. **Master Archival File** (gitignored locally in `/motion/`):
   `motion/FAIZ-SHOWREEL-EXTREME.mp4` (`1920×1080`, `30fps`, `crf 16`, `AAC 256k`)
2. **Web Streaming File** (committed & served on `/portfolio`):
   `public/motion/showreel.mp4` (`1920×1080`, `30fps`, `crf 24`, `-maxrate 3500k`, `-movflags +faststart`, `AAC 128k`)
3. **Cache Buster**: Increment `?v=N` on `<video id="work-showreel-video" src="/motion/showreel.mp4?v=N">` in `portfolio.html` and run `npm.cmd run build`.

### Headless Chrome Stability Rules (Windows)
- Always run **at most 2 separate Chrome processes** on distinct `--remote-debugging-port` values and isolated `--user-data-dir` temp directories (never 4 tabs in 1 Chrome process, which deadlocks Windows headless GPU readback).
- Never apply full-screen CSS `filter: blur(...)` on `#camera-rig` (causes Chromium GPU compositor stalls).
- Keep a `15000ms` CDP command timeout guard so workers cannot hang silently.

---

## 3. Mandatory Post-Render Visual QA Checklist (DO NOT SKIP!)

After **EVERY** render or patch, BEFORE claiming the video is done or pushing to GitHub, extract and visually inspect **ALL 5 key frames** from `public/motion/showreel.mp4` using `ffmpeg` + `read_file`:

```powershell
$out = "C:\Users\Faizzz\AppData\Local\Temp\showreel_qa"
New-Item -ItemType Directory -Force -Path $out | Out-Null
$vid = "d:\Faiz Az-Zahra Website\public\motion\showreel.mp4"
ffmpeg -y -ss 2.60  -i $vid -frames:v 1 "$out\01-title.jpg"    -loglevel error
ffmpeg -y -ss 15.20 -i $vid -frames:v 1 "$out\02-thrift.jpg"   -loglevel error
ffmpeg -y -ss 27.40 -i $vid -frames:v 1 "$out\03-blindpix.jpg" -loglevel error
ffmpeg -y -ss 37.00 -i $vid -frames:v 1 "$out\04-wall12.jpg"   -loglevel error
ffmpeg -y -ss 41.15 -i $vid -frames:v 1 "$out\05-endblack.jpg" -loglevel error
```

Verify every single item by viewing all 5 frames:
- [ ] **`01-title.jpg` (`2.60s`)**: Shows `FAIZ AZ-ZAHRA` + `PORTFOLIO 2026`, full-bleed, zero HUD/letterbox bars.
- [ ] **`02-thrift.jpg` (`15.20s`)**: Unified obsidian + cyan-teal background; `THRIFT SPACE` title vertically centered on left; 3 iPhones crisp on right; zero clipping.
- [ ] **`03-blindpix.jpg` (`27.40s`)**: Clean Blindpix showcase with **ZERO blue concentric rings**.
- [ ] **`04-wall12.jpg` (`37.00s`)**: **ALL 12 project tiles clearly visible** in 3 tilted 3D rows behind `12 PROJECTS • DESIGN • ENGINEERING • MOTION` (if the background around `12 PROJECTS` is dark/empty, FAIL and fix before shipping!).
- [ ] **`05-endblack.jpg` (`41.15s`)**: Solid pure `#000000` fade-to-black closing frame.
