# Room Planner

Plan a room with real measurements, in a 2D plan and a 3D view that share one project. No account: work is saved in the browser (IndexedDB).

## Run it

1. Install Node.js 22 or newer.
2. `npm install`
3. `npm run dev`, then open the address it prints.

Other commands: `npm test` (geometry, rules, storage), `npm run build`, `npx playwright install chromium` once and then `npm run build && npm run e2e` (browser tests).

## Live site

<https://haddeershukr.github.io/room-planner/>

Every push to `main` runs the tests and the build, then updates GitHub Pages (`.github/workflows/deploy.yml`). In the repository settings, Pages must use **GitHub Actions** as its source.

## Where things are

| Folder | What it holds |
|---|---|
| `src/domain/models` | The project schema (zod), the furniture library, the example room |
| `src/domain/geometry` | Footprints, rotated collisions (SAT), snapping, resizing, walls. No UI, no pixels |
| `src/domain/validation` | `policies.ts` has every rule about what may overlap; `validate.ts` applies them |
| `src/domain/operations.ts` | Edits as pure functions: project in, project out |
| `src/store` | One zustand store: the open project, undo history, autosave |
| `src/features/editor-2d` | Konva plan |
| `src/features/viewer-3d` | Three.js room. `models/index.tsx` is the one place that maps a kind to a model |
| `src/services/persistence` | IndexedDB and schema migrations |

## Rules to keep

- Centimetres everywhere in the project. Pixels exist only in `utils/viewport.ts`; metres only in `viewer-3d/space.ts`.
- Origin: inner north-west corner. x grows right, y grows down. An item's x/y is its centre, rotation is clockwise.
- 2D and 3D never keep their own copy of a position. Both read and write the store.
- A changed schema needs a new `SCHEMA_VERSION` and one entry in `migrations.ts`.

## Status

Done: room, doors and windows, furniture library and custom pieces, 2D editor, 3D view, collision and free-space checks, several layouts, projects, autosave, undo, Arabic and English.

Not built yet: PNG and PDF export, drawer and wardrobe-door opening checks (a wardrobe checks the free depth in front, not each door), rooms that are not rectangular, loading outside 3D models.
