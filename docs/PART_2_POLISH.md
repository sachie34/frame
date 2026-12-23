# Stage B Part 2 — Workflows, Release Readiness, and Polish

**Branch:** `part-2-polish` (branched from `part-1-library` @ `e3bcd85`)  
**Service Worker:** `frame-v1.4.0`

## Scope
1. **Manual CI & GitHub Pages Workflow Templates**
   - Document `.github/workflows/checks.yml` and `.github/workflows/pages.yml` here so they can be added manually in the GitHub UI (since the current MCP token lacks `workflow` scope).
2. **Offline / PWA Audit**
   - All assets precached under `frame-v1.4.0`: `./`, `./index.html`, `./manifest.webmanifest`, `./native-bridge.js`, `./icon.svg`.
3. **Final Pre-Merge Verification Checklist**
   - Merge PR #1 → #2 → #3 → #4 → #5 only after `checks.yml` passes on each PR.
   - Verify `?test=1` harness and `?bench=1` human-taste benchmark in a real browser.
   - Confirm IndexedDB Library persistence, local multi-image Import, and Cull triage (`K`/`D`/`S`/`Z`).

## `.github/workflows/checks.yml` (paste in GitHub UI)
```yaml
name: FRAME Checks
on:
  pull_request:
  push:
    branches: [main]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Verify required files exist
        run: |
          test -f index.html
          test -f sw.js
          test -f manifest.webmanifest
          test -f native-bridge.js
          test -f icon.svg
      - name: Syntax-check sw.js and native-bridge.js
        run: |
          node --check sw.js
          node --check native-bridge.js
```

## `.github/workflows/pages.yml` (paste in GitHub UI)
```yaml
name: Deploy FRAME to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - id: deployment
        uses: actions/deploy-pages@v4
```
