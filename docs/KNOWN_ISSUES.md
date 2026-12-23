# Known Issues & Unverified Items

## Environment Blockers
1. **GitHub Actions Workflows Missing (`403 Forbidden`)**: The GitHub MCP token lacks the `workflow` scope, so `.github/workflows/checks.yml` and `.github/workflows/pages.yml` must be pasted into GitHub manually.
2. **No Headless Browser in Chat Environment**: `?test=1` and `tools/check-*.mjs` have not yet been executed automatically in CI. All test metrics remain **NOT VERIFIED** until CI or a local browser runs them.

## NOT VERIFIED (Requires Real Device)
- `getUserMedia` camera switching (front/rear), permission denial UX, and resume after backgrounding on Android Chrome & iPhone Safari.
- `DeviceOrientationEvent.requestPermission()` flow on iOS Safari for Tilt indicator and Sweep Scan.
- `speechSynthesis` voice cues in Shoot-for-a-Friend mode on mobile Safari/Chrome.
- Offline standalone install via **Add to Home Screen** and `sw.js` cache updates.
- Capacitor native bridge (`native-bridge.js`) save/share and haptics inside Android Studio / Xcode.
