# Human-Taste Benchmark (`?bench=1`)

This folder documents the ground-truth JSON format used by `?bench=1` Mode 1 (Ground-truth import).

## JSON Format

Map each image filename to a human-chosen crop box. Supported box formats:
- `[x, y, w, h]` (normalized or pixel coordinates)
- `[x1, y1, x2, y2]` (normalized or pixel coordinates)

See `sample-ground-truth.json` for an example.
