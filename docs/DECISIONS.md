# Architecture & Engineering Decisions

## 1. Rebuild from Spec (Stage A)
- Because `original-upload` / `framed_camera.html` is not present in `sachie34/frame`, Stage A is explicitly labeled **rebuilt from spec, not the original**.

## 2. Zero-Dependency Single-File App
- All runtime UI, Canvas 2D analysis, Web Audio synthesis, inline SVG Pose Guides, `?test=1` harness, and `?bench=1` benchmark live inside `index.html` (plus `sw.js`, `manifest.webmanifest`, `native-bridge.js`, and `icon.svg`).
- No frameworks, no build step, no external network calls, no third-party libraries.

## 3. Merge Gate Enforcement
- No PR is merged into `main` without passing automated checks (`check-inline-js.mjs`, `check-manifest.mjs`, `check-sw-version.mjs`, and headless `?test=1`).
- Until `.github/workflows/checks.yml` and `.github/workflows/pages.yml` are manually added to GitHub, work proceeds cleanly on branches and open PRs.

## 4. Pose Guide Style (Original)
- 12 original inline-SVG mannequin silhouettes (`Her`, `Him`, `Couples`, `Friends` — 3 poses each) rendered with clean minimalist geometric strokes inside the target frame at adjustable opacity.

## 5. Browser Limit Honesty
- True RAW and 48MP ProRAW are impossible in standard mobile web browsers. FRAME labels capture as **Max quality PNG** and gracefully falls back on devices without `FaceDetector`, `DeviceOrientationEvent`, or `speechSynthesis`.
