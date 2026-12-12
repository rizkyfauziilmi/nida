# AGENTS.md

Project instructions for AI coding agents working on **Nida**, a calm,
cross-platform prayer reminder for the desktop.

Read [`README.md`](./README.md) for the product overview and user-facing setup.
This file covers how to change the code safely.

## Project snapshot

- **Shell:** Tauri 2 (Rust backend, system webview)
- **Frontend:** React 19, TypeScript 6, Vite 8
- **Styling:** Tailwind CSS 4, shadcn/ui (Base UI variant), Lucide icons
- **Backend:** Rust (edition 2024), local prayer-time calculation and audio playback
- **Platform:** Desktop only (Windows, macOS, and Linux; no mobile target)
- **Package manager:** pnpm only (do not use npm or yarn)
- **Node.js:** 22 LTS or newer
- **Rust:** stable, edition 2024 (1.85+)

Core invariants:

1. **Offline-first.** Prayer times are calculated on-device. The core app must
   work without a network connection.
2. **Private by default.** No accounts, analytics, telemetry, crash reporting,
   or coordinate uploads. Do not add any without explicit approval.
3. **Rust owns the domain.** Prayer-time math, scheduling, persistence,
   notifications, audio playback, and tray behavior belong in `src-tauri`. React
   renders the UI and calls Tauri commands; it must not duplicate calculation
   logic.

## Research before writing code

Use the Context7 MCP server before writing code or configuration that depends on
a library, framework, SDK, API, CLI tool, or cloud service. This applies to
Tauri, React, Vite, Tailwind, shadcn/ui, prayer-time crates, and testing tools.

Workflow:

1. `resolve-library-id` with the library name and the concept you need.
2. Pick the best match, preferring exact names and the version used by this
   repository.
3. `query-docs` for one concept per call. Split unrelated concepts into
   separate calls.
4. Apply the documented pattern and check it against the installed version in
   `package.json`, `Cargo.toml`, or `Cargo.lock`.

If Context7 is unavailable, has no match, or errors:

- Use the official documentation only: `tauri.app`, `react.dev`,
  `vite.dev`, `tailwindcss.com`, `ui.shadcn.com`, `docs.rs`, `crates.io`, or the
  library's official repository.
- Do not treat blog posts, Stack Overflow, or generated snippets as primary
  sources.
- Say which source you used and what you could not verify.

Never guess an API, option, default, limit, or version. If the documented
behavior conflicts with the existing code, stop and report the conflict instead
of inventing a workaround.

## Architecture and file placement

- `src/` — React frontend. Components in `src/components`, shared helpers in
  `src/lib`, React hooks in `src/hooks`, shadcn primitives in
  `src/components/ui`.
- `src/app/` — app lifecycle. `boot-gate.tsx` owns the loading, onboarding,
  ready, recovery, and error states; `boot-screens.tsx` holds the boot, brand,
  and recovery screens; `router.tsx` holds the memory router; `app-shell.tsx` is
  the routed layout; `settings-context.tsx` exposes the active settings and
  actions.
- `src/components/onboarding/` — the four-step first-run wizard (preferences,
  location, calculation, review). Keep pure draft logic in
  `src/lib/domain/onboarding.ts`.
- `src/routes/` — routed pages (`today.tsx`, `settings.tsx`, `credits.tsx`).
  They hold containers and views only. Credits data lives in `credits-data.ts`.
  Pages read settings from the context and call typed query hooks under
  `src/hooks/queries`, never `invoke` directly.
- `src/components/today/` — today page subcomponents (`today-content.tsx`).
- `src/hooks/` — reusable React hooks (`use-now.ts`, `use-adhan-playing.ts`,
  `use-debounced-value.ts`, `use-settings-draft.ts`).
- `src/hooks/queries/` — TanStack Query hooks for IPC reads and writes
  (`settings.ts`, `prayer.ts`, `qibla.ts`, `locations.ts`, `desktop.ts`,
  `logs.ts`). Keep command-specific cache keys in `src/lib/query/keys.ts`.
- `src/lib/query/` — shared QueryClient and cache keys. `client.ts` disables
  retries and window-focus refetching because IPC is local and deterministic.
- `src/lib/ipc/` — typed IPC wrappers for Tauri commands (`settings.ts`,
  `locations.ts`, `prayer.ts`, `qibla.ts`, `logs.ts`, `desktop.ts`). Never call
  `invoke` outside this folder. Add React Query hooks above this layer instead
  of duplicating fetch state in components.
- `src/lib/domain/` — pure helpers with no Tauri or React dependency
  (`datetime.ts`, `calculation.ts`, `onboarding.ts`, `prayer-request.ts`,
  `prayer-view.ts`).
- `src/lib/i18n/` — typed English and Indonesian message catalogues. Keep all
  user-facing frontend strings in both catalogues; `src/app/language-context.tsx`
  provides the saved language and messages. Use the active locale for dates and
  clock formatting. Rust tray and notification text follows `AppSettings.language`.
- `src/lib/browser/` — browser API adapters and global handlers (`geolocation.ts`,
  `log-handlers.ts`).
- `src/lib/` — cross-cutting helpers (`errors.ts`, `utils.ts`, `notify.ts`).
  Import everything with the `@/` alias.
- `src-tauri/src/` — Rust backend. Keep pure domain logic in its own modules,
  separate from Tauri command handlers, so it can be unit-tested without a
  running app.
- `src-tauri/src/prayer/` — prayer-time domain. `model.rs` holds serializable
  IPC types, `config.rs` validates input, `engine.rs` is pure calculation,
  `commands.rs` is the thin Tauri wrapper, and `error.rs` holds typed errors.
  Keep the calculation crate behind this module; do not leak its types into the
  IPC schema.
- `src-tauri/src/qibla/` — offline qibla direction. `model.rs` holds the IPC
  types and fixed Kaaba position, `engine.rs` is the pure great-circle bearing
  calculation, `commands.rs` is the thin Tauri wrapper, and `error.rs` holds
  typed errors. Bearing is measured from true north; the desktop app has no
  magnetometer, so do not present it as a live device heading.
- `src-tauri/src/locations/` — offline city search and timezone listing. The
  dataset is compiled into the binary with `include_str!`; do not fetch city
  data at runtime.
- `src-tauri/src/settings/` — settings model, validation, and JSON persistence.
  Persistence goes through the `SettingsBackend` trait so round-trip and
  migration behavior can be tested without touching the real app data directory.
- `src-tauri/src/logs/` — bounded JSONL application logs, typed IPC commands,
  and user-reviewed GitHub issue drafts. Logs stay local. They may include
  location and settings values for diagnostics, but the GitHub issue copy must
  mask privacy fields before it opens.
- `src-tauri/data/` — bundled GeoNames subset and its provenance. Regenerate
  `cities.tsv` with `pnpm dataset:cities`; review the diff before committing.
- `scripts/build-city-dataset.mjs` — downloads the GeoNames exports and applies
  the filter. It is the only script allowed to need the network.
- `src-tauri/tests/fixtures/` — golden prayer-time fixtures. Reference values
  must come from an upstream implementation or authority, not from Nida itself.
- `src-tauri/src/lib.rs` — Tauri builder and command registration. The
  single-instance plugin must stay first.
- `src-tauri/src/desktop/` — tray icon, prayer schedule and countdown,
  close-to-tray lifecycle, launch at login, native reminders, and local Adhan
  playback. `mod.rs` owns the tray, window behavior, the 30-second updater,
  notification delivery, and the tray Stop Adhan action; `audio.rs` owns Rodio
  playback; `media.rs` pauses and resumes other players during scheduled Adhan
  playback through a dedicated worker thread; `schedule.rs` is the pure display
  model; `reminders.rs` decides
  which notifications and audio are due and must stay pure (no clock, no system
  calls); `commands.rs` exposes desktop commands; `error.rs` holds typed command
  errors. Notification actions are desktop-supported through the notification
  plugin; register them in `setup()` before the first notification and always
  keep the tray menu as the fallback, because not every notification server
  renders buttons. Nida is desktop-only.
  The OS is the source of truth for autostart; do not duplicate it in
  `AppSettings`. `autostart.rs` owns the Flatpak path: the sandbox cannot use
  the plugin's private login item, so it writes the host
  `~/.config/autostart/io.github.rizkyfauziilmi.nida.desktop` with
  `Exec=flatpak run io.github.rizkyfauziilmi.nida --hidden`. Keep the Flatpak
  ID in that module in sync with `flatpak/*.yml` and the metainfo file.
  Reminders run in-process: do not rely on desktop scheduler
  APIs, because they are unreliable and can outlive the app.
- `flatpak/` — local Flatpak build input. `io.github.rizkyfauziilmi.nida.yml`
  is the manifest, the metainfo and desktop files ship as app metadata, and
  `cargo-sources.json` / `node-sources.json` are generated dependency sources.
  Regenerate them with the commands in `flatpak/README.md` whenever
  `src-tauri/Cargo.lock` or `pnpm-lock.yaml` changes. The manifest uses a local
  directory source until a Flathub submission pins a release tag.
- `src-tauri/capabilities/default.json` — permissions for the main window. Add
  only the permissions a feature actually needs.
- `src-tauri/tauri.conf.json` — window, bundle, and security configuration. Keep
  the production `csp` restrictive; `devCsp` exists only to let Vite serve the
  dev bundle.
- `src-tauri/gen/` — generated files. Do not edit by hand.

When adding a backend feature:

1. Define the domain types and pure functions first.
2. Add unit tests for the pure logic.
3. Expose a thin `#[tauri::command]` wrapper with serde-compatible input/output.
4. Register the command in `lib.rs`.
5. Add a typed frontend wrapper in `src/lib/ipc/` rather than calling `invoke`
   directly from components.
6. Add a query or mutation hook in `src/hooks/queries/` when the command owns
   UI state. Keep fire-and-forget writes, such as log appends, direct.
7. Add the minimum capability/permission required, if any.

Prefer official Tauri plugins over custom shell or filesystem code. Keep IPC
payloads small, typed, and validated on the Rust side.

## Coding standards

### TypeScript and React

- Keep `strict` mode clean: no `any`, no unused variables, no non-null
  assertions unless the invariant is documented.
- Use function components and hooks. Keep components focused; move reusable
  logic into `src/lib`.
- Use the `@/` alias for imports from `src`.
- Build accessible UI: labels, keyboard navigation, visible focus, sensible
  `aria-*` attributes, and respect `prefers-reduced-motion`.
- Use Tailwind design tokens and the existing CSS variables. Prefer semantic
  classes over arbitrary values. Merge conditional classes with `cn` from the
  `cn` package.
- Treat `src/components/ui` as vendored shadcn primitives. Keep local edits
  minimal and explain non-obvious changes.
- Prefer an existing shadcn primitive from `src/components/ui` whenever it fits
  the intent, for example `Alert` for status messages, `Button` for actions,
  `Field` for form rows, and `Combobox` for searchable lists. Do not hand-roll
  markup that a primitive already provides; add a primitive only when nothing
  fits, and follow the shadcn/Base UI pattern.

### Rust

- Run `cargo fmt` and keep `cargo clippy -- -D warnings` clean.
- Do not use `unwrap()` or `expect()` in runtime paths. Return typed errors and
  map them to a serializable command error.
- Do not block the main thread. Use async work or `spawn_blocking` for heavy
  calculations and I/O.
- Prefer explicit timezone handling. Use IANA timezone identifiers and avoid
  relying on the host's local time.
- Keep public command inputs validated: latitude/longitude ranges, valid
  timezone, supported calculation methods, and sane date bounds.

### Prayer-time domain

Every calculation must make these inputs explicit and deterministic:

- coordinates and timezone
- calculation method
- Asr juristic method (Shafi'i or Hanafi)
- high-latitude rule
- rounding convention

Do not silently change rounding or method defaults. Document assumptions and
cover them with tests. When behavior differs from a reference implementation,
add a fixture and explain the difference in the pull request.

### Settings and onboarding

- Settings are versioned and validated on the Rust side before they are saved.
  Keep `AppSettings` serializable and reject unsupported versions explicitly.
- Adhan audio preferences stay independent from notification preferences, default
  off, and apply to desktop playback only.
- Location settings store a display label, coordinates, and an IANA timezone.
  Never rely on the host timezone.
- Onboarding is a state machine outside the router. Keep the draft model pure
  (`src/lib/domain/onboarding.ts`) so the flow can be tested without Tauri.
- Preserve the user's existing settings when a reconfigure is cancelled, and
  restore them if saving fails.
- Every user-facing setting needs its own saved-change message. Register new
  fields in `savedSettingsTitle` (`src/lib/domain/settings.ts`) with a specific
  English and Indonesian message; never let a setting fall back to the generic
  `Settings saved` toast. Keep the generic message only when nothing changed.
- Add a migration when the on-disk shape changes; never silently discard
  settings.
- The bundled city dataset must stay offline. Record its source, license, and
  regeneration steps in `src-tauri/data/README.md`.

## Third-party credits and licenses

- Keep `src/routes/credits.tsx` in sync with direct dependencies and assets/data
  that contribute to the shipped app. Record resolved versions from lockfiles,
  purpose, upstream source, license identifier, and required attribution.
- Before adding or updating a dependency, verify its license and notice terms
  from package/crate metadata and the upstream project. Never guess or treat
  unknown license metadata as approval.
- Exclude dependencies used only for development, testing, or building from the
  in-app Credits page unless they ship with the app or require user-facing
  notices. Include any required license texts or notices with release materials.
- Update the Credits page in the same change as a dependency or bundled asset
  change. Keep bundled-data provenance and regeneration details beside the data,
  such as `src-tauri/data/README.md`.
- If license terms, required notices, or compatibility with Nida's license are
  unclear, stop and report the issue before adding or distributing the component.

## Logging

- Log in Rust. Add an entry at the layer that owns the operation: success at
  `info` or `debug`, failure at `warn` or `error`. Do not add frontend log calls
  when a Tauri command already owns the work.
- Frontend logging is allowed only for browser-only events that never reach
  Rust, such as `navigator.geolocation` results and `window` error handlers.
- Keep `message` static and human-readable. Put variable data in `detail` as a
  JSON object, for example `json!({ "method": "Hanafi" })`.
- Log the change or a summary, not a whole snapshot. `detail` shares a
  size-capped log with every other entry, and repeated snapshots both drown the
  useful entries and duplicate private values. Keep the fields a bug report
  needs, and keep every field's own key name so the issue sanitizer can match
  it.
- Never interpolate coordinates, labels, timezones, queries, or settings values
  into `message`. The issue sanitizer masks keys in `detail`, not free text.
- Sanitized issue keys live in `src-tauri/src/logs/report.rs`. Add a key there
  when new sensitive data is logged, and add a test proving it is masked at any
  depth.
- Bug and feature reports prefill the GitHub issue form by field id. Keep the
  ids in `.github/ISSUE_TEMPLATE/*.yml` in sync with `report.rs`, and keep the
  URL under the limit. The issue gets the newest entries that fit; older ones
  are marked as omitted.
- When adding or changing behavior, check whether a log entry is needed. Update
  `README.md` only when user-visible log behavior or capacity changes.

## Testing

CI runs two parallel Linux jobs. `Frontend quality` runs typecheck, lint, and
frontend tests. `Desktop quality` runs Rust formatting, clippy, Rust tests, and
`pnpm tauri build --no-bundle`, which owns the only frontend build of a run.
Both are required status checks on `main`. See
[`docs/workflows.md`](docs/workflows.md) for triggers, steps, caches, and the
release gate.

### Rust

- Add unit tests in a `#[cfg(test)]` module next to the code, or under
  `src-tauri/src/**/tests/` when the module is large.
- Cover calculation fixtures with fixed coordinates, dates, and timezones.
- Include edge cases: daylight saving transitions, high latitudes, polar
  regions, midnight boundaries, leap years, and month/year rollover.
- Assert with a tolerance (for example ±1 minute) where floating-point or
  rounding differences are expected.

### Frontend

- Vitest is configured in `vitest.config.ts`; the jsdom setup lives in
  `src/test/setup.ts`.
- Test files use `*.test.ts` or `*.test.tsx` and live next to the code they
  test.
- Use Testing Library for behavior, not snapshots alone.
- Render components that use IPC query hooks through
  `src/test/render.tsx`, which provides a fresh `QueryClient` per test.
- Mock Tauri IPC with `mockIPC` from `@tauri-apps/api/mocks`. Never call a real
  backend from a unit test. Reset mocks with `clearMocks` after each test.
- Tests must be deterministic: no network, no real clock, no real filesystem,
  no dependence on the host timezone. `src/test/setup.ts` provides the jsdom
  polyfills the shell needs, such as `matchMedia`.

### Change policy

- Every bug fix gets a regression test.
- Every new calculation or non-trivial frontend behavior gets a test.
- When a behavior is intentionally not tested, say why in the pull request.
- Do not lower lint rules, add blanket ignores, or skip tests to make a change
  pass.

## Definition of done

A change is complete only when all of the following are true:

- [ ] The behavior matches the issue or documented intent.
- [ ] Tests are added or updated, and pass.
- [ ] `pnpm check` passes (typecheck, lint, tests, production build).
- [ ] Rust changes pass:
      `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check`,
      `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`,
      and `cargo test --manifest-path src-tauri/Cargo.toml`.
- [ ] Native or bundling changes pass `pnpm tauri build --no-bundle` (or the
      full `pnpm tauri build` when the environment supports it).
- [ ] User-visible changes update `README.md` (Features, Roadmap, scripts,
      configuration, or project structure, as applicable).
- [ ] Workflow, tooling, or command changes update this file.
- [ ] No secrets, credentials, telemetry, or unexpected network calls are added.

Never report a check as passing unless you ran it. If a check cannot run in the
current environment, name the command and explain why.

## Documentation and roadmap sync

Keep `README.md` aligned with the product and use its existing section
structure. Update it in the same change when user-facing behavior or project
guidance changes; skip README edits for internal changes that do not affect
readers.

Use these rules for the README sections:

- **Screenshots:** add or update images only when real screenshots are
  available; do not imply screenshots exist while the placeholder remains.
- **Platform testing:** preserve the three-column table `OS`, `Environment`,
  and `Testing status`, with one row each for Linux, Windows, and macOS. Record
  the confirmed distribution/version in `Environment`, or `—` if unknown. Use
  a clear emoji and status wording (`✅ Tested`, `🧪 Testing in progress`, or
  `⏳ Not tested yet`). Change statuses only from confirmed testing information.
- **At a glance** and **Features:** reflect shipped behavior accurately. Move
  features between Available and Planned as their implementation state changes.
  Do not mark roadmap work complete until required tests and builds pass.
- **Try it locally:** keep runtime versions and OS prerequisites current. Link
  to official Tauri prerequisites for platform-specific package installation;
  mention project-specific dependencies such as Rodio's ALSA development
  package. Keep setup commands and development commands consistent with
  `package.json` and the Rust project.
- **Settings:** document user-facing defaults and options when they change.
- **Privacy:** update this section whenever data collection, local storage,
  logging, location handling, or network behavior changes. Preserve the
  privacy-by-default description and never claim data stays local if behavior
  changes.
- **Prayer-time accuracy:** update when calculation assumptions or user-facing
  accuracy guidance changes; do not present Nida as a religious authority.
- **Contributing:** keep issue-reporting and verification instructions aligned
  with the current repository workflow.
- **License** and **Credits:** keep license terms accurate. Update the in-app
  Credits page and relevant README/data attribution in the same change when a
  shipped dependency or bundled asset/data changes.
- **Project structure:** this section is maintained in this `AGENTS.md` under
  Architecture and file placement. Update it when files or directories move.

Keep README claims verifiable and avoid duplicating implementation details that
belong in code or this contributor guide.

## Git and collaboration

- Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`,
  `build:`, `ci:`, `chore:`.
- **Never commit, push, or open a pull request unless the user explicitly asks
  for it.** Finishing a change, passing tests, or writing a plan is not
  permission to commit. Wait for an explicit instruction.
- Do not rewrite history or force-push.
- Do not commit `node_modules`, `dist`, `src-tauri/target`, or generated
  artifacts.
- When asked to commit, keep the commit focused. Do not mix unrelated
  formatting or refactors with behavior changes.
- Do not add dependencies casually. If a dependency is required, explain why,
  check its license, and prefer current stable versions.

## Releases

- `.github/workflows/release.yml` builds every platform from a `v*` tag and
  writes a **draft** GitHub Release. A `verify` job reuses `ci.yml`, so no
  installer builds until the quality jobs pass. Publish the draft manually only
  after installing the artifacts on each OS.
- Keep the version identical in `src-tauri/tauri.conf.json`, `package.json`,
  `src-tauri/Cargo.toml`, the `nida` package entry in `src-tauri/Cargo.lock`, and
  the newest `<release>` in `flatpak/io.github.rizkyfauziilmi.nida.metainfo.xml`.
  `scripts/check-release-version.mjs` enforces it and rejects a tag that does not match.
- When a change modifies the application, increment its SemVer version in all
  five files in the same change. Use a patch increment by default; use a minor
  or major increment when the user requests it or the change warrants it.
  Do not increment versions for documentation-only changes unless requested.
- Write release notes by following [`docs/release-notes-template.md`](docs/release-notes-template.md).
  Review the generated draft against shipped changes before publishing.
- Build Linux on `ubuntu-22.04`. Newer runners raise the glibc requirement and
  break older distributions.
- Windows installers use the WebView2 bootstrapper so installation works when
  the runtime is already present. Windows 10 or newer is required: Tauri 2.12
  dropped Windows 7 support. If WebView2 is missing, the bootstrapper downloads
  it, so a first install needs a network connection. Do not switch to
  `offlineInstaller` without approval; it adds roughly 127 MB.
- Signing stays disabled until certificates exist. `MACOS_SIGNING` and
  `WINDOWS_SIGNING` repository variables gate the certificate import steps.
  Certificate material, passwords, and signing identities are GitHub Secrets;
  never commit them or print them in a workflow.
- macOS produces one universal DMG. `APPLE_CERTIFICATE`,
  `APPLE_CERTIFICATE_PASSWORD`, `KEYCHAIN_PASSWORD`,
  `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, and `APPLE_TEAM_ID`
  are required before enabling macOS signing. A notarized build also needs the
  Developer ID Application certificate.
- Windows signing needs a code-signing certificate. Put the thumbprint and
  timestamp URL in `bundle.windows`; put passwords in Secrets.
- Do not enable `bundle.createUpdaterArtifacts` or add an update check without
  explicit approval. The updater needs its own signing key and privacy review.
- Keep the Installations section in `README.md`, the artifact matrix in
  `.github/workflows/release.yml`, and this section in sync when the workflow
  changes. Update Platform testing only from confirmed install results.

## Security and privacy

- No analytics, telemetry, crash reporting, or coordinate uploads.
- Logs stay on-device. Local entries may include location and settings values for diagnostics.
  The GitHub issue copy masks coordinates, labels, timezone, accuracy, city id, and search queries.
  Include logs in a GitHub URL only after explicit confirmation; opening that URL transmits them to GitHub.
  Never store GitHub tokens or submit reports automatically.
- Any network feature must be opt-in, documented, and approved first.
- Keep Tauri capabilities least-privilege. Do not add `shell`, filesystem, or
  HTTP permissions unless the feature requires them.
- Validate all IPC input on the Rust side; never trust the webview.
- Keep the production CSP restrictive. Do not disable it to work around a bug;
  widen `devCsp` only for the Vite dev server if necessary.
- Any bundled data must record its source and license next to the file.
- Ask before handling credentials, tokens, or personal data.

## When unsure

- Ask before a large refactor, a new dependency, a data migration, or a change
  to the notification/tray behavior.
- Prefer the smallest correct change over a speculative abstraction.
- Leave the codebase easier to test and reason about than you found it.
- If a requirement is ambiguous, state the assumption in the pull request.
