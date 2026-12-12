# CI and release workflows

Two GitHub Actions workflows ship with Nida: `.github/workflows/ci.yml` checks a
change, and `.github/workflows/release.yml` builds draft installers for a tag.
This page explains what each job does and what it costs, so a change to a
workflow stays intentional. Keep it in sync with both files and with
`AGENTS.md`.

## CI (`ci.yml`)

Triggers: pull requests, pushes to `main`, and `workflow_call` (used by the
release workflow). A newer run on the same ref cancels an older one. The
workflow has `contents: read` and runs two independent jobs on
`ubuntu-latest`.

### `Frontend quality` (10 minute timeout)

1. Checkout.
2. `node scripts/check-release-version.mjs` — fails fast on version drift before
   any dependency install. It reads `package.json`, `src-tauri/tauri.conf.json`,
   `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, and the newest `<release>` in
   the Flatpak metainfo, so a version bump must update all five.
3. pnpm and Node.js 24, with the pnpm store cached by `actions/setup-node`.
4. `pnpm install --frozen-lockfile`.
5. `pnpm typecheck`.
6. `pnpm lint` (`biome ci`).
7. `pnpm test` (Vitest).

This job does not install system packages and does not build the frontend.

### `Desktop quality` (40 minute timeout)

1. Checkout and the same version check, pnpm/Node setup, and dependency
   install.
2. Linux packages required to compile and link the crate:
   `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`,
   `libxdo-dev`, `libssl-dev`, `libasound2-dev` (Rodio needs ALSA), plus
   `appstream` and `desktop-file-utils` for the Flatpak metadata check.
3. `appstreamcli validate --no-net flatpak/*.metainfo.xml` and
   `desktop-file-validate flatpak/*.desktop`. Flathub rejects a submission that
   fails either check, and `--no-net` keeps the job offline for URL lookups.
4. Rust stable with `rustfmt` and `clippy`, then `Swatinem/rust-cache` for
   `src-tauri`.
5. `cargo fmt --check`.
6. `cargo clippy --locked --all-targets -- -D warnings`.
7. `cargo test --locked`.
8. `pnpm tauri build --no-bundle`.

`--locked` makes a stale `Cargo.lock` fail instead of silently updating it. The
Tauri build runs `beforeBuildCommand` (`pnpm build`), so this job owns the only
frontend build in a run; do not add a separate `pnpm build` step.

### Why the jobs are split

Frontend checks and Rust checks are independent, so they run in parallel and
the pipeline takes about as long as the slower job. The cost is a second
`pnpm install`, which the pnpm store cache keeps cheap.

### Required checks

Branch protection on `main` requires the status checks `Frontend quality` and
`Desktop quality`. Renaming either job breaks merges until the protection rule
is updated.

### Caching

- pnpm store: `cache: pnpm` in `actions/setup-node`, after `pnpm/action-setup`.
- Rust: `Swatinem/rust-cache` keyed on the `src-tauri` workspace.
- System packages are not cached; `apt-get` runs on every desktop job.

## Release (`release.yml`)

Triggers: tags matching `v*` and manual `workflow_dispatch`. Runs are not
cancelled, so two releases never overlap silently. The workflow needs
`contents: write` to create the draft release.

### `Verify`

Calls `ci.yml` through `workflow_call`. Installers build only after both quality
jobs pass. This adds one Linux CI pass to every release.

### `Build` (60 minute timeout, matrix of three)

| OS | Runner | Bundles |
| --- | --- | --- |
| macOS universal | `macos-latest` | `dmg` |
| Linux x64 | `ubuntu-22.04` | `appimage`, `deb`, `rpm` |
| Windows x64 | `windows-latest` | `nsis`, `msi` |

`fail-fast: false` keeps one platform failure from cancelling the others. Steps
per platform:

1. Checkout and the version check. The check also rejects a tag that does not
   match the version in `src-tauri/tauri.conf.json`.
2. pnpm, Node.js 24, and the JavaScript dependencies.
3. Linux only: the same packages as CI plus `patchelf` and `xdg-utils`.
4. Rust stable; macOS adds both Apple targets for the universal build.
5. `Swatinem/rust-cache` for `src-tauri`.
6. Optional certificate import for macOS or Windows.
7. `tauri-apps/tauri-action` builds the bundles and writes a **draft** release.

`ubuntu-22.04` is deliberate: newer runners raise the glibc requirement and
break older distributions.

### Signing gates

Signing stays off until certificates exist. Repository variables
`MACOS_SIGNING` and `WINDOWS_SIGNING` must be `true` for the import steps to
run. The macOS build has a separate step because an empty
`APPLE_SIGNING_IDENTITY` is treated as a real identity by the Tauri CLI, so it
must never reach the bundler while signing is off. Secrets live in GitHub
Secrets only; never commit or print them.

## Local equivalents

Run the same checks before pushing:

```sh
pnpm check                      # typecheck, lint, test, build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
pnpm tauri build --no-bundle
```

## Changing a workflow

- Keep action major versions identical in both workflows.
- Add a timeout to every job.
- Do not reintroduce a second frontend build; Tauri already runs
  `beforeBuildCommand`.
- Update this page, `AGENTS.md`, and the branch protection rule together when a
  job name, trigger, or required check changes.
