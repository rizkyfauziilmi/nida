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
> **Nida is in early development.** The desktop shell, local prayer-time engine, first-run onboarding with offline city search, local settings persistence, today view, settings page, qibla direction, system tray, launch at login, and native prayer notifications are in place. The tray shows today's prayer times and the countdown to the next prayer. Adhan audio is desktop-only. Interfaces and behavior may change.

Nida targets Windows, macOS, and Linux desktops only. It has no mobile build or mobile notification actions.

## Features

| Capability | Status |
| --- | --- |
| Cross-platform desktop shell (Windows, macOS, Linux) | ✅ Available |
| Light, dark, and system themes | ✅ Available |
| Local prayer-time engine in Rust (unit-tested) | ✅ Available |
| Five daily prayers + sunrise, calculated offline | ✅ Available |
| First-run onboarding with a location and calculation review | ✅ Available |
| Offline city search (GeoNames subset) and manual coordinates | ✅ Available |
| Device location suggests the nearest bundled city for confirmation (Windows and Linux) | ✅ Available |
| Calculation method, Asr, and high-latitude settings | ✅ Available |
| Reactive, auto-saved settings with reset and corrupt-file recovery | ✅ Available |
| Today view with the next prayer and a countdown | ✅ Available |
| System tray (show window, quit) | ✅ Available |
| Tray prayer schedule with next-prayer countdown | ✅ Available |
| Launch at login | ✅ Available |
| Native notifications with configurable pre-reminders | ✅ Available |
| Adhan audio, per-prayer mute, and volume (desktop only) | ✅ Available |
| Qibla direction | ✅ Available |
| Bounded local application logs with search, level filters, structured details, and live updates | ✅ Available |
| Reviewable GitHub bug reports with diagnostic log excerpt and feature requests | ✅ Available |
| Automatic updates | 💡 Roadmap |

The goal for **v0.1** is a quiet, dependable core: accurate times, a clear next-prayer view, and notifications that work even when the window is closed.

Closing the main window minimizes Nida to the tray by default, so prayer reminders keep running. Choose **Quit Application** in Settings to make closing the window exit Nida. The tray menu also has **Show Nida** and **Quit**. If the tray cannot start on your desktop, closing the window exits as usual.

New setups enable launch at login after onboarding; existing installations keep their current OS startup choice. Nida starts hidden in the tray by default. Change either behavior in Settings, or turn off **Launch at login** to remove the OS startup entry.

When enabled, native notifications announce each prayer at its time. An optional pre-reminder can be set to 5, 10, 15, or 30 minutes. Notifications work while Nida runs in the tray, even with the window closed. A reminder missed while the computer was suspended is skipped instead of replayed.

Adhan audio is separate from notifications and starts off. It uses a bundled recording, per-prayer mute controls, and an in-app volume setting. Preview requires an explicit click. While scheduled audio plays, choose **Stop Adhan** from Nida's tray menu; clearing the OS notification does not stop audio. Native notifications explain this tray control when both features are enabled, and point to Settings when the tray is unavailable. Audio playback remains desktop-only.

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
| City search | Bundled [GeoNames](https://www.geonames.org/) subset, compiled into the binary |
| Settings | [`tauri-plugin-store`](https://tauri.app/plugin/store/) JSON file in the app data directory |
| Desktop lifecycle | [`tauri-plugin-single-instance`](https://tauri.app/plugin/single-instance/) |
| Audio playback | [`rodio` 0.21.1](https://crates.io/crates/rodio) with local Ogg decoding |
| Launch at login | [`tauri-plugin-autostart`](https://tauri.app/plugin/autostart/) |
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
      libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libasound2-dev
    ```
    On Arch:
    ```bash
    sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file \
      openssl appmenu-gtk-module libappindicator-gtk3 librsvg alsa-lib
    ```
    On Fedora:
    ```bash
    sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file \
      librsvg2-devel libayatana-appindicator-gtk3 alsa-lib-devel
    sudo dnf group install "c-development"
    ```
    GNOME needs the AppIndicator extension for the tray:
    ```bash
    sudo dnf install gnome-shell-extension-appindicator
    gnome-extensions enable appindicatorsupport@rgcjonas.gmail.com
    ```
    On Wayland, log out and back in after installing the extension.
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
| `pnpm dataset:cities` | Rebuild the bundled city list from GeoNames (needs network) |
| `pnpm icons` | Regenerate app and tray icons from `public/only-logo.png` (needs ImageMagick) |
| `pnpm tauri dev` | Run the full desktop app in development |
| `pnpm tauri build` | Build production installers for the current OS |

## Testing

```bash
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
```

Frontend tests use Vitest and Testing Library; Tauri IPC is mocked with
`@tauri-apps/api/mocks`. Rust tests cover the prayer-time domain, offline city
search, and settings validation, and live next to the code they test. `pnpm
check` runs the full JavaScript quality gate.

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
│   ├── ISSUE_TEMPLATE/         # Bug and feature request forms
│   └── workflows/ci.yml        # Lint, test, and build pipeline
├── scripts/
│   ├── build-city-dataset.mjs  # Regenerates the bundled GeoNames subset
│   └── generate-icons.mjs      # Regenerates app icons from the logo
├── src/                        # React frontend
│   ├── app/
│   │   ├── app-shell.tsx       # Routed layout (header and main)
│   │   ├── boot-gate.tsx       # Loading / onboarding / ready state machine
│   │   ├── boot-screens.tsx    # Boot, brand, and recovery screens
│   │   ├── router.tsx          # Memory router
│   │   └── settings-context.tsx
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitives
│   │   ├── calculation-fields.tsx # Shared onboarding/settings controls
│   │   ├── onboarding/           # Three-step first-run wizard
│   │   ├── settings/             # Settings sections, including interactive logs
│   │   ├── today/                # Today page subcomponents
│   │   └── theme-provider.tsx  # Light / dark / system theme
│   ├── hooks/                  # Reusable React hooks (now, adhan, debounce, settings draft)
│   ├── lib/
│   │   ├── ipc/                # Typed Tauri command wrappers
│   │   │   ├── desktop.ts      # Tray and audio commands
│   │   │   ├── locations.ts    # City and timezone commands
│   │   │   ├── logs.ts         # Local log and issue-report commands
│   │   │   ├── prayer.ts       # Prayer-time commands
│   │   │   ├── qibla.ts        # Qibla direction command
│   │   │   └── settings.ts     # Settings commands
│   │   ├── domain/             # Pure helpers with no Tauri or React dependency
│   │   │   ├── calculation.ts  # Calculation choices and labels
│   │   │   ├── datetime.ts     # Timezone-aware date helpers
│   │   │   ├── onboarding.ts   # Onboarding draft model
│   │   │   ├── prayer-request.ts # Prayer request builder
│   │   │   └── prayer-view.ts  # Previous prayer and reminders labels
│   │   ├── browser/            # Browser API adapters and global handlers
│   │   │   ├── geolocation.ts  # One-shot device position request
│   │   │   └── log-handlers.ts # window error/rejection logging
│   │   ├── errors.ts           # Error description and codes
│   │   ├── notify.ts           # Toast notification helper
│   │   └── utils.ts            # cn and small utilities
│   ├── routes/                 # Today, settings, and credits pages
│   ├── test/setup.ts           # jsdom + jest-dom setup
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css               # Tailwind entry + design tokens
├── src-tauri/                  # Rust backend
│   ├── data/
│   │   ├── README.md           # Dataset and audio provenance
│   │   ├── Beautiful_adhan.ogg # Bundled Adhan recording
│   │   └── cities.tsv          # Bundled GeoNames subset
│   ├── src/
│   │   ├── desktop/            # Tray, reminders, Adhan audio, autostart
│   │   ├── lib.rs              # Tauri builder and command registration
│   │   ├── main.rs
│   │   ├── locations/          # Offline city search
│   │   ├── logs/                # Bounded local logs and issue reports
│   │   ├── prayer/             # Offline prayer-time engine
│   │   ├── qibla/              # Offline qibla direction
│   │   └── settings/           # Validation and JSON persistence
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

The prayer-time engine lives in `src-tauri` and is exposed to the frontend through Tauri commands. Keeping the calculation on the Rust side makes it testable, reusable, and independent from the UI.

## Configuration

Onboarding appears the first time Nida starts and after **Reset Nida**. After
setup, location, calculation, and notification settings can be edited directly
on the Settings page. Settings is grouped into Location, Prayer times,
Reminders, Adhan, App, Logs, and About; Credits and Reset Nida live under About.
Choices are stored locally in `settings.json` in the app data directory;
nothing is uploaded.

| Setting | Default | Notes |
| --- | --- | --- |
| Location | — | Offline city search, manual coordinates, or device location mapped to the nearest bundled city; stored with an IANA timezone |
| Calculation method | Muslim World League | All named methods are selectable, plus Kemenag RI and a custom Fajr/Isha angle method |
| Asr juristic method | Shafi'i | Hanafi is available |
| High-latitude rule | Recommended | Resolved from latitude using the MWL 2009 zones |
| Polar day/night | Nearest latitude | Estimated times are labelled, never silently treated as exact |
| Rounding | Method default | Editable in Settings: method default, nearest, up, or none |
| Per-prayer adjustment | 0 minutes | Editable in Settings for each prayer, from -60 to +60 minutes |
| Notifications | On | Toggle native prayer-time notifications and optional pre-reminders in Settings |
| Adhan audio | Off, 70% volume | Desktop-only local playback, independent of notifications; mute each prayer separately |
| Pre-reminder | On, 10 minutes | Disable it or choose 5, 10, 15, or 30 minutes before prayer; never plays Adhan |
| Launch at login | On for new setups | Managed by the OS from Settings; existing installations keep their current state |
| Start hidden in the system tray | On | Applies to automatic startup; manual launches show the window |
| When closing the window | Minimize to tray | Choose **Quit Application** to exit instead |

Launch at login is not stored in `settings.json`; the operating system entry is
the source of truth. In development the entry points at the current build, so
disable it before switching back to a release build.

On Linux, a desktop notification daemon is required (GNOME and KDE ship one).

## Privacy

Nida is designed to stay out of your data:

- No account and no sign-in.
- No analytics, telemetry, or crash reporting.
- Prayer times are computed on-device; your coordinates are not uploaded.
- City search uses a dataset bundled inside the app, not a remote service.
- **Use my location** runs only after a click and asks your operating system for a
  coarse position. Nida does not send it anywhere. The OS location service may
  use Wi-Fi or network data to resolve it, subject to your system privacy
  settings. macOS does not expose device location to the app, so the button
  explains that and falls back to search.
- All log levels (debug, info, warn, error), including debug, are stored locally.
- Up to 5,000 log entries (2 MB) are kept on your computer; older entries are compacted on rotation.
- The Logs tab shows raw local entries. Bug reports from Logs and About ask before adding recent entries to a GitHub issue form.
- The issue gets the newest entries that fit the URL limit. Older entries are marked as omitted; local logs stay complete.
- Before GitHub opens, the issue copy masks coordinates, location labels, timezone, accuracy, city id, and search queries. Calculation methods and other diagnostics stay readable.
- Logs and diagnostics never contain an account or telemetry. GitHub receives draft text when the browser opens; no issue is created until you submit it.
- Nida never uses a GitHub token or submits issues automatically.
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
- [x] First-run onboarding with offline city search
- [x] Location and calculation settings
- [x] Rounding and per-prayer adjustment controls
- [x] Desktop notifications and pre-reminders
- [x] System tray menu (show window, quit)
- [x] Tray prayer schedule and next-prayer countdown
- [x] Launch at login
- [x] Optional device location suggests the nearest bundled city for confirmation (Windows and Linux)
- [x] Adhan audio, volume, and per-prayer mute (desktop only)
- [x] Qibla direction
- [ ] Auto-update and signed releases
- [ ] Localization (Indonesian, English, Arabic)

Use Settings → Logs or About to draft a bug report or feature request. Review every draft before submitting; the [GitHub issue forms](https://github.com/rizkyfauziilmi/nida/issues) are also available directly.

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

- See the in-app **Credits** page for third-party libraries, licenses, and bundled-data attribution.
- See [`src-tauri/data/README.md`](src-tauri/data/README.md) for GeoNames provenance and regeneration steps.
- Everyone who tests Nida and reports the small differences that matter.

---

<p align="center">Made with care for the Ummah.</p>
