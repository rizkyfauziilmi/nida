<div align="center">

<h1>نِدَاء · Nida</h1>

<p><strong>A calm, cross-platform prayer reminder for your desktop.</strong></p>

[![Status](https://img.shields.io/badge/status-early%20development-orange?style=flat-square)](#status)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-4B5563?style=flat-square)](#requirements)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Rust](https://img.shields.io/badge/Rust-stable-000000?style=flat-square&logo=rust&logoColor=white)](https://www.rust-lang.org)
[![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-blue?style=flat-square)](LICENSE)
[![CI](https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml/badge.svg)](https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml)

</div>

---

Nida (Arabic: **نِدَاء**, "the call") is a lightweight desktop companion that keeps the five daily prayers close at hand — without getting in your way.

Prayer times are calculated **locally on your machine**, so Nida works offline and your location never leaves your device. No account, no telemetry, no noise.

## Status

> [!IMPORTANT]
> **Nida is in early development.** The repository currently contains the application scaffold: Tauri 2 + React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui, with light/dark/system theming. The prayer-time engine now runs in the Rust backend; the settings UI, notifications, and tray integration are being built next. Interfaces and behavior may change.

## Features

| Capability | Status |
| --- | --- |
| Cross-platform desktop shell (Windows, macOS, Linux) | ✅ Available |
| Light, dark, and system themes | ✅ Available |
| Local prayer-time engine in Rust (unit-tested) | ✅ Available |
| Five daily prayers + sunrise, calculated offline | 🗓️ Planned for v0.1 |
| Manual location and calculation-method settings | 🗓️ Planned for v0.1 |
| Native desktop notifications with pre-reminder | 🗓️ Planned for v0.1 |
| System tray with next-prayer countdown | 🗓️ Planned for v0.1 |
| Launch at login | 🗓️ Planned for v0.1 |
| Adhan audio, per-prayer mute, and volume | 💡 Roadmap |
| Qibla direction | 💡 Roadmap |
| Hijri calendar | 💡 Roadmap |
| Iqamah offsets | 💡 Roadmap |
| Automatic updates | 💡 Roadmap |

The goal for **v0.1** is a quiet, dependable core: accurate times, a clear next-prayer view, and notifications that work even when the window is closed.

## Screenshots

> [!NOTE]
> The interface is still taking shape. Screenshots will be added with the first MVP build.

<!--
| Light | Dark |
| :---: | :---: |
| ![Nida — light](docs/screenshots/light.png) | ![Nida — dark](docs/screenshots/dark.png) |
-->

## Tech stack

| Layer | Choice |
| --- | --- |
| Desktop shell | [Tauri 2](https://tauri.app) |
| UI | [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org) |
| Build tool | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) |
| Backend | [Rust](https://www.rust-lang.org) (edition 2024) |
| Prayer calculation | Local, on-device, in Rust ([`mawaqit`](https://crates.io/crates/mawaqit)) — no API keys, no network |
| Quality | [Biome](https://biomejs.dev) + [Vitest](https://vitest.dev) + [GitHub Actions](https://github.com/features/actions) |
| Icons / type | [Lucide](https://lucide.dev) / [Geist](https://vercel.com/font) |

## Requirements

- **Node.js** 22 LTS or newer
- **pnpm** 10 or newer (`corepack enable` is the easiest way to get it)
- **Rust** stable (edition 2024 requires Rust 1.85+), installed via [rustup](https://rustup.rs)
- Platform tooling:
  - **Windows** — [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with *Desktop development with C++*, and WebView2 (preinstalled on Windows 10/11)
  - **macOS** — Xcode Command Line Tools (`xcode-select --install`)
  - **Linux** — WebKitGTK 4.1, GTK 3, and the usual build tools. On Debian/Ubuntu:
    ```bash
    sudo apt update
    sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
      libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
    ```
    On Arch:
    ```bash
    sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file \
      openssl appmenu-gtk-module libappindicator-gtk3 librsvg
    ```
    Other distributions: see [Tauri prerequisites](https://tauri.app/start/prerequisites/).

## Getting started

```bash
git clone https://github.com/rizkyfauziilmi/nida.git
cd nida
pnpm install
pnpm tauri dev
```

`pnpm tauri dev` starts Vite, compiles the Rust backend, and opens the desktop window with hot reload for the frontend. The first run takes a while because Cargo builds all dependencies; later runs are much faster.

> [!TIP]
> `pnpm dev` only starts the frontend in a browser. Use `pnpm tauri dev` whenever you need Tauri APIs, notifications, or the tray.

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm install` | Install frontend dependencies |
| `pnpm dev` | Run the Vite dev server only |
| `pnpm build` | Type-check and build the frontend |
| `pnpm preview` | Preview the production frontend build |
| `pnpm typecheck` | Type-check the frontend without emitting files |
| `pnpm lint` | Check formatting and lint with Biome (CI mode) |
| `pnpm lint:fix` | Apply Biome formatting and safe lint fixes |
| `pnpm test` | Run the frontend unit tests once |
| `pnpm test:watch` | Run the frontend unit tests in watch mode |
| `pnpm check` | Run typecheck, lint, tests, and production build |
| `pnpm tauri dev` | Run the full desktop app in development |
| `pnpm tauri build` | Build production installers for the current OS |

## Testing

```bash
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
```

Frontend tests use Vitest and Testing Library; Tauri IPC is mocked with
`@tauri-apps/api/mocks`. Rust tests cover the prayer-time domain and live next to
the code they test. `pnpm check` runs the full JavaScript quality gate.

## Building a release

```bash
pnpm tauri build
```

Installers are written to `src-tauri/target/release/bundle/`:

- **Windows** — `.msi` (WiX) and `.exe` (NSIS)
- **macOS** — `.app` and `.dmg`
- **Linux** — `.deb`, `.rpm`, and `.AppImage`

Build each platform on its native OS (or in CI); Tauri does not support cross-compiling every bundle format out of the box.

## Project structure

```text
nida/
├── .github/
│   └── workflows/ci.yml        # Lint, test, and build pipeline
├── src/                        # React frontend
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitives
│   │   └── theme-provider.tsx  # Light / dark / system theme
│   ├── lib/
│   │   ├── utils.ts            # Shared helpers
│   │   └── utils.test.ts       # Vitest smoke test
│   ├── test/setup.ts           # jsdom + jest-dom setup
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css               # Tailwind entry + design tokens
├── src-tauri/                  # Rust backend
│   ├── src/
│   │   ├── lib.rs              # Tauri builder and commands
│   │   ├── main.rs
│   │   └── prayer/             # Offline prayer-time engine
│   │       ├── model.rs        # Serializable IPC types
│   │       ├── config.rs       # Validation and engine parameters
│   │       ├── engine.rs       # Calculation and response assembly
│   │       ├── commands.rs     # Tauri command wrapper
│   │       └── error.rs        # Typed command errors
│   ├── tests/
│   │   ├── prayer_times_fixtures.rs
│   │   └── fixtures/prayer-times.csv
│   ├── capabilities/           # Tauri permission capabilities
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── public/
├── AGENTS.md                   # Instructions for AI coding agents
├── LICENSE                     # PolyForm Noncommercial 1.0.0
├── biome.json                  # Lint and format configuration
├── vitest.config.ts            # Frontend test configuration
├── index.html
├── package.json
└── vite.config.ts
```

The prayer-time engine lives in `src-tauri` and is exposed to the frontend through a Tauri command. Keeping the calculation on the Rust side makes it testable, reusable, and independent from the UI.

## Configuration (planned for v0.1)

| Setting | Default | Notes |
| --- | --- | --- |
| Location | — | Latitude, longitude, and timezone; entered manually at first run |
| Calculation method | Muslim World League | All 14 named methods are selectable, plus a custom Fajr/Isha angle method |
| Asr juristic method | Shafi'i | Hanafi will be available |
| High-latitude rule | Recommended | Resolved from latitude using the MWL 2009 zones |
| Polar day/night | Nearest latitude | Estimated times are labelled, never silently treated as exact |
| Rounding | Method default | Can be overridden to nearest, up, or none |
| Per-prayer adjustment | 0 minutes | ±60 minutes per prayer |
| Pre-reminder | 10 minutes | Can be disabled |
| Launch at login | Off | Opt-in |
| Theme | System | Light / dark / system |

Defaults are provisional and will be finalized together with the prayer engine.

## Privacy

Nida is designed to stay out of your data:

- No account and no sign-in.
- No analytics, telemetry, or crash reporting.
- Prayer times are computed on-device; your coordinates are not uploaded.
- Settings are stored locally on your computer.
- An internet connection is not required for the core experience.

If a future feature needs the network (for example, optional update checks), it will be opt-in and documented here.

## Prayer time accuracy

Prayer times are astronomical calculations. They can differ by a few minutes from your local mosque or religious authority because of rounding, elevation, atmospheric conditions, and the calculation method used.

Nida is a reminder tool, not a replacement for your local prayer schedule. When in doubt, follow your community.

## Roadmap

- [x] Tauri 2 + React + TypeScript scaffold
- [x] Tailwind CSS 4 + shadcn/ui setup
- [x] Light / dark / system theme
- [x] Biome formatting and linting
- [x] Vitest test harness
- [x] GitHub Actions CI
- [x] Local prayer-time engine in Rust (unit-tested)
- [ ] Location and calculation settings
- [ ] Desktop notifications and pre-reminders
- [ ] System tray with next-prayer countdown
- [ ] Launch at login
- [ ] Optional automatic location detection
- [ ] Adhan audio, volume, and per-prayer mute
- [ ] Qibla direction
- [ ] Hijri calendar
- [ ] Iqamah offsets
- [ ] Auto-update and signed releases
- [ ] Localization (Indonesian, English, Arabic)

Have a feature request? [Open an issue](https://github.com/rizkyfauziilmi/nida/issues).

## Contributing

Contributions are welcome — bug reports, prayer-time edge cases, translations, and UI polish alike.

1. Fork the repository and create a branch: `feat/tray-countdown` or `fix/fajr-rounding`.
2. Keep changes focused and match the existing code style.
3. Before opening a pull request, run:
   ```bash
   pnpm check
   cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
   cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
   cargo test --manifest-path src-tauri/Cargo.toml
   ```
   For native or bundling changes, also run `pnpm tauri build --no-bundle`.
4. Describe **what** changed and **why** in the pull request.

For larger changes, please open an issue first so we can agree on the approach.

## Disclaimer

Nida is an independent project and is not affiliated with any mosque, Islamic authority, or organization. Prayer time calculations should be verified against your local authority.

## License

Nida is **source-available** under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0).

You may use, modify, and share Nida for personal, educational, and other noncommercial purposes. **Commercial use is not permitted** without prior written permission from the author.

Because it restricts commercial use, this is not an OSI-approved open-source license. See [`LICENSE`](LICENSE) for the full text.

## Acknowledgements

- [Tauri](https://tauri.app), [React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com), and [shadcn/ui](https://ui.shadcn.com) for the foundation.
- [Lucide](https://lucide.dev) for the icons and [Geist](https://vercel.com/font) for the typeface.
- The maintainers of the Rust prayer-time libraries and the wider adhan app community.
- Everyone who tests Nida and reports the small differences that matter.

---

<p align="center">Made with care for the Ummah.</p>
