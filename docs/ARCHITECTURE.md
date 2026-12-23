# Architecture

FRAME is a single-file, zero-dependency, offline-first web application (`index.html`) that runs 100% on-device.

## Core Files
- `/index.html` — Complete app (HTML5, CSS3, vanilla ES6+, Canvas 2D, inline SVG, Web Audio).
- `/sw.js` — Service worker for offline caching. Cache version must be bumped on every `index.html` change.
- `/manifest.webmanifest` — PWA install manifest.
- `/native-bridge.js` — Optional Capacitor native bridge (no-op in standard browsers).

## Feature-to-Function Map
*(To be populated during Part 0 static audit once `index.html` is added to the repository.)*

## `CONFIG` Reference
*(All weights, thresholds, timings, and feature flags live in a single `CONFIG` object inside `index.html`. To be documented during Part 0.)*
