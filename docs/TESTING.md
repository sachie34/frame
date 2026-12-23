# Manual Device Testing Script

Use this checklist on **Android Chrome** and **iPhone Safari** after each release part.

## Core Checks
1. **Camera Permission:** Open the HTTPS URL, tap `DEMO` → live camera, accept permission, confirm the feed fills the screen.
2. **Orientation Permission (iOS):** Confirm tilt indicator responds after granting motion/orientation permission.
3. **Torch & Zoom Support:** Verify zoom buttons (`0.5x`, `1x`, `2x`, `4x`) and torch toggle gracefully hide or explain if unsupported.
4. **Notch & Safe-Area Layout:** Check top/bottom UI bars against notches, Dynamic Island, and home indicators (`100dvh`, safe-area insets).
5. **Audio After First Tap:** Confirm Web Audio cues/chimes work after the first user interaction and respect the Sound toggle.
6. **Download / Share Behavior:** Capture a photo, open the editor, save/share, and confirm the PNG downloads or opens the native share sheet.
7. **Offline Mode After Install:** Install to the Home Screen, enable Airplane Mode, reopen FRAME, and confirm demo scenes and the editor still load.
8. **2-Minute Battery & Heat Check:** Run live framing for 2 minutes and note any noticeable stutter, overheating, or rapid battery drain.
