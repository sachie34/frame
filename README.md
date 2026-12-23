# FRAME — AI Aesthetic Camera

FRAME is a mobile-first, zero-dependency, 100% offline-capable web camera app that analyzes your live camera feed in real time, highlights the best composition with a yellow target box, and coaches you in plain language until the shot is ready. After capture, a built-in editor adds film looks, frames, and a Photo Report.

Everything runs on-device: no account, no server, no uploads.

## Repository Status

This repository was initialized with the project structure, documentation, check scripts, and GitHub Actions workflows. The core app files (`index.html` / `framed_camera.html`, `sw.js`, `manifest.webmanifest`, `native-bridge.js`, and `icons/`) still need to be added before **Part 0: Foundation** begins.

## Target Structure

- `/index.html` — The single-file app (HTML5, CSS3, vanilla ES6+, Canvas 2D, inline SVG, Web Audio)
- `/sw.js` — Service worker for offline caching (cache version must be bumped whenever `index.html` changes)
- `/manifest.webmanifest` — PWA install manifest
- `/native-bridge.js` — Optional Capacitor bridge for native Android/iOS features
- `/icons/` — PWA icons (192, 512, maskable 512, apple-touch 180)
- `/tests/` — `?test=1` harness notes, sample synthetic images, and benchmark sample data
- `/bench/` — Ground-truth benchmark docs and sample JSON format
- `/tools/` — Dev-only check scripts (not required to run the app)
- `/docs/` — `CHANGELOG.md`, `ARCHITECTURE.md`, `TESTING.md`
- `/.github/workflows/` — CI checks (`checks.yml`) and GitHub Pages deployment (`pages.yml`)
- `PRIVACY.md` — Plain-language privacy policy

## Running Locally

No build step is required. Serve the repository root over `http://localhost` (required for camera permissions and Service Workers):

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js
npx serve .
```

Open `http://localhost:8080` in your browser. Append `?test=1` for the automated algorithm test suite or `?bench=1` for the human-taste benchmark (once Part 0 is merged).

## Deploying (GitHub Pages)

1. Go to **Settings → Pages** in this GitHub repository.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Every merge to `main` triggers `.github/workflows/pages.yml` and deploys the site root over HTTPS.

## Running Checks Locally

```bash
node tools/check-inline-js.mjs
node tools/check-manifest.mjs
node tools/check-sw-version.mjs
```

## License

An existing `LICENSE` file is already present in the repository root. Please confirm whether to keep it as-is.
