# FRAME Progress Log

> **Provenance:** Stage A is **rebuilt from spec, not the original** `framed_camera.html`.

| Step | Branch | PR | Tag | Status | Test Numbers / Notes |
|---|---|---|---|---|---|
| Repo Setup | `repo-setup` | #1 | — | done (awaiting workflows + merge) | Folder structure, docs, `tools/` check scripts |
| Part 0 Baseline | `part-0-foundation` | #2 | — | done (awaiting workflows + merge) | Baseline v1.0 + 0B `?test=1` + 0C `?bench=1` + 0D feedback stats |
| Stage A1–A5 Full Rebuild | `a1-core` | TBD | — | in progress | Full spec: 3 animated demo scenes, scene classifier, coaching pill, polaroid preview, top-3 spots, lighting/background tips, Sweep Scan, 12 original SVG Pose Guides, Shoot-for-a-Friend, DIGI mode, Pro controls, 8 film looks + 5 frames editor, PWA + native bridge |

## Blocker Note
- GitHub Actions workflows (`.github/workflows/checks.yml`, `.github/workflows/pages.yml`) could not be pushed via MCP token (`403 Forbidden`, missing `workflow` scope). All PRs remain **unmerged** until those workflows are added and pass the Merge Gate.
