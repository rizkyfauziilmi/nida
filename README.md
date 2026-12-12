<div align="center">

# نِدَاء · Nida

**Prayer times and reminders, made for your desktop.**

<img src="docs/screenshot.png" alt="Nida desktop app showing today’s prayer schedule" width="720">


</div>


<p align="center">
<a href="#requirements"><img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-4B5563?style=flat-square" alt="Platforms"></a>
<a href="https://tauri.app"><img src="https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-8250DF" alt="License"></a>
<a href="https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml"><img src="https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
Nida (Arabic: **نِدَاء**, “the call”) is a cross-platform desktop companion for the five daily prayers. It calculates times on your device, keeps reminders running in the system tray, and gives you control over calculation and notification preferences.
</p>

> Nida is for Windows 10 or newer, macOS, and Linux desktops; there is no mobile build.

## Table of contents

- [Platform testing](#platform-testing)
- [Installations](#installations)
- [At a glance](#at-a-glance)
- [Features](#features)
- [Try it locally](#try-it-locally)
- [Development commands](#development-commands)
- [Settings](#settings)
- [Privacy](#privacy)
- [Prayer-time accuracy](#prayer-time-accuracy)
- [Contributing](#contributing)
- [License](#license)
- [Credits](#credits)

### Platform testing

| OS | Environment | Testing status |
| --- | --- | --- |
| Linux | Fedora 45 Workstation; Fedora KDE Plasma | ✅ Tested |
| Windows | Windows 10; Windows 11 | ✅ Tested |
| macOS | — | ⏳ Not tested yet |

## Installations

Installers are attached to [GitHub Releases](https://github.com/rizkyfauziilmi/nida/releases). Download the file for your platform:

| Platform | File | Notes |
| --- | --- | --- |
| macOS | `Nida_<version>_universal.dmg` | Universal build for Apple Silicon and Intel |
| Windows | `Nida_<version>_x64-setup.exe` | Recommended for most users; installs per user without admin rights |
| Windows | `Nida_<version>_x64_en-US.msi` | For managed or enterprise deployment |
| Linux | `Nida_<version>_amd64.AppImage` | Portable build; run it directly |
| Linux | `Nida_<version>_amd64.deb` | Debian and Ubuntu |
| Linux | `Nida-<version>-1.x86_64.rpm` | Fedora and RHEL |

The Windows installers include the WebView2 bootstrapper. Windows 10 or newer is required; if WebView2 is not already installed, the installer downloads it, so the first install needs an internet connection.

Release builds are not code-signed yet. On macOS, allow the app in **System Settings > Privacy & Security** after the first launch attempt, or right-click > **Open** on older versions, or run `xattr -dr com.apple.quarantine /Applications/Nida.app` if macOS reports the app as damaged. On Windows, SmartScreen may show a warning; choose **More info** > **Run anyway**. Verify that the download came from this repository before bypassing a warning.

The AppImage needs FUSE 2. On Ubuntu install `libfuse2t64`, on Fedora install `fuse-libs`, or run it with `--appimage-extract-and-run`. The `.rpm` package is the better choice on Fedora.

A Flatpak build is not published yet. The local manifest lives in `flatpak/`; see [`flatpak/README.md`](flatpak/README.md) for build steps. Flatpak keeps settings in `~/.var/app/io.github.rizkyfauziilmi.nida/`, so they do not carry over from another install, and launch at login writes a host autostart entry.

## At a glance

- **Offline by default:** prayer times and city search use data bundled with the app.
- **Private:** no accounts, analytics, telemetry, or coordinate uploads.
- **Made for desktop:** tray schedule, native notifications, optional local Adhan playback with a gradual fade-in, and launch at login.
- **Configurable:** choose calculation method, Asr method, high-latitude rule, rounding, and per-prayer adjustments.

## Features

### Available

- 🕌 **Prayer times:** five prayers and sunrise, calculated locally in Rust.
- 📦 **Installers:** macOS, Windows, and Linux packages published on GitHub Releases.
- 🛠️ **First-run setup:** language and theme choices, offline city search, manual coordinates, and calculation review.
- 📍 **Device location:** suggests a nearby bundled city for confirmation (Windows and Linux).
- 🕐 **Today view:** next prayer, countdown, full schedule, qibla, reminder and calculation summary; plus tray schedule and controls.
- 🔔 **Notifications:** native reminders and optional pre-reminders.
- 🔊 **Adhan audio:** optional desktop playback with a bundled or custom recording, per-prayer mute, volume, gradual fade-in, and pausing other media during scheduled playback.
- 🎨 **Preferences:** qibla direction, themes, and launch-at-login setting.
- 🗂️ **Logs and reports:** local searchable logs and reviewable GitHub report drafts.

### Planned

- ✍️ Code signing for macOS and Windows.
- 🔄 Automatic updates.
- 🌐 Arabic localization.

Closing the window minimizes Nida to the tray by default so reminders can continue. Choose **Quit Application** in Settings or **Quit** from the tray menu to exit. If the tray is unavailable, closing the window exits normally.

New setups enable launch at login and start hidden when launched automatically. Existing installations keep their OS startup choice. Both behaviors can be changed in Settings.

Notifications and Adhan audio are separate settings. Audio is off by default and plays from a bundled recording. Scheduled Adhan fades in over a short share of the recording—about five percent, between 1.5 and 8 seconds—so it never starts at full volume; fade-in is on by default and can be turned off in Settings, and the preview follows the same toggle. You can import your own OGG, MP3, or WAV recording; Nida copies it into its local app data and plays the bundled recording if the custom file is missing. Optionally, Nida pauses other media while the scheduled Adhan plays and resumes only the players it paused. While scheduled Adhan is playing, the prayer notification offers a **Stop Adhan** button where the desktop supports notification actions; the tray menu and Settings always stop it too. Clearing an OS notification does not stop playback.

## Try it locally

### Requirements

- [Node.js](https://nodejs.org) 22 LTS or newer
- [pnpm](https://pnpm.io/installation) 12 or newer (`corepack enable` can install the package manager)
- Rust stable 1.85 or newer, installed with [rustup](https://rustup.rs)
- Native prerequisites for Tauri:
  - **Windows:** Windows 10 or newer, Microsoft C++ Build Tools with *Desktop development with C++*, and WebView2. See the [Tauri Windows prerequisites](https://tauri.app/start/prerequisites/#windows).
  - **macOS:** Xcode Command Line Tools. See the [Tauri macOS prerequisites](https://tauri.app/start/prerequisites/#macos).
  - **Linux:**
    - Install Tauri's required packages, such as GTK 3, WebKitGTK 4.1, and build libraries. See the [Tauri Linux prerequisites](https://tauri.app/start/prerequisites/#linux) for package names and installation steps for each distribution.
    - For Rodio audio playback, install the ALSA development package:

      ```bash
      # Debian / Ubuntu
      sudo apt install libasound2-dev

      # Arch Linux
      sudo pacman -S --needed alsa-lib

      # Fedora
      sudo dnf install alsa-lib-devel
      ```

### Run the desktop app

```bash
git clone https://github.com/rizkyfauziilmi/nida.git
cd nida
pnpm install
pnpm tauri dev
```

The first run compiles the Rust dependencies and can take a while. Later starts are faster. `pnpm dev` launches only the frontend in a browser; use `pnpm tauri dev` for Tauri APIs, notifications, and tray behavior.

## Development commands

| Command | Purpose |
| --- | --- |
| `pnpm check` | Typecheck, lint, frontend tests, and production frontend build |
| `pnpm test` | Run frontend tests once |
| `pnpm test:rust` | Run Rust tests |
| `pnpm fmt:rust` | Check Rust formatting |
| `pnpm lint:rust` | Run Rust lint checks |
| `pnpm tauri build` | Build installers for the current OS |
| `pnpm dataset:cities` | Regenerate bundled city data (requires network) |
| `pnpm icons` | Regenerate icons from `public/only-logo.png` (requires ImageMagick) |

`pnpm tauri build` writes bundles to `src-tauri/target/release/bundle/`. Build on each target OS (or use CI) for its native installer format.

## Settings

Onboarding runs on first launch and after **Reset Nida**. After setup, change options in Settings. Preferences are saved locally in the app data directory.

| Setting | Default | Notes |
| --- | --- | --- |
| Location | — | Offline city search, manual coordinates, or device location mapped to a bundled city; saved with an IANA timezone |
| Calculation method | Muslim World League | Other named methods, Kemenag RI, and a custom Fajr/Isha angle method are available |
| Asr method | Shafi'i | Hanafi is available |
| High-latitude rule | Recommended | Resolved from latitude using the MWL 2009 zones |
| Polar day/night | Nearest latitude | Estimated times are labelled |
| Rounding | Method default | Method default, nearest, up, or none |
| Prayer adjustments | 0 minutes | Each prayer can be adjusted by -60 to +60 minutes |
| Notifications | On | Native notifications; optional pre-reminders at 5, 10, 15, or 30 minutes; optional end-of-time reminder, off by default |
| Adhan audio | Off, 70% volume | Local desktop playback, independent of notifications; bundled recording or an imported OGG/MP3/WAV file; mute prayers separately |
| Fade in | On | Scheduled Adhan and the preview rise from silence over roughly the first five percent of the recording (1.5–8 seconds) |
| Pause other media | Off | Pauses other players during scheduled Adhan playback and resumes the ones it paused |
| Launch at login | On for new setups | Managed by the OS; existing installations retain their choice |
| Start hidden in tray | On | Applies to automatic startup; manual launches show the window |
| Close window | Minimize to tray | Choose **Quit Application** to exit instead |
| Interface language | System language on first run | English and Bahasa Indonesia; tray and notifications follow the saved choice |

Launch at login is managed by the operating system, not stored in Nida's settings file. In development, its startup entry points to the current build; disable it before switching back to a release build. In the Flatpak build, the setting writes `~/.config/autostart/io.github.rizkyfauziilmi.nida.desktop`, which starts `flatpak run io.github.rizkyfauziilmi.nida --hidden`. Linux desktop notifications require a notification daemon. The end-of-time reminder fires before the next prayer begins: Fajr ends at sunrise and Isha ends at the next day's Fajr.

## Privacy

- Nida has no account, analytics, telemetry, or crash reporting.
- Prayer calculations and city search run locally using bundled data.
- A custom Adhan recording is copied into Nida's local app data when you choose it. The app keeps the file name in settings, never the full path, and does not upload it.
- **Use my location** runs only after you click it. Nida does not send the result anywhere. Your OS location service may use Wi-Fi or network data according to your system privacy settings. macOS does not expose device location to Nida, so the app explains this and falls back to search.
- Logs stay on-device. Up to 5,000 entries (2 MB) are retained; older entries are compacted during rotation. Debug entries are included.
- When you ask to draft a bug report, Nida asks before opening GitHub. The draft masks coordinates, location labels, timezone, accuracy, city id, and search queries. No issue is submitted automatically; GitHub receives the draft text only when the browser opens.
- When media pausing is enabled, Nida asks the OS media controls to pause and resume other players. It does not store or log media titles, artists, or file paths.
- The core experience does not need an internet connection.

Any future network feature, such as optional update checks, will be opt-in and documented here.

## Prayer-time accuracy

Prayer times are astronomical calculations and may differ by a few minutes from a local mosque or religious authority due to rounding, elevation, atmospheric conditions, and calculation method. Nida is a reminder tool, not a replacement for your local prayer schedule. When in doubt, follow your community.

## Contributing

Bug reports, prayer-time edge cases, translations, and UI improvements are welcome. For larger changes, open an issue first to discuss the approach.

Before opening a pull request, run:

```bash
pnpm check
pnpm fmt:rust
pnpm lint:rust
pnpm test:rust
```

For native or bundling changes, also run `pnpm tauri build --no-bundle`. Keep changes focused and describe what changed and why in the pull request. Bug and feature report forms are available in [GitHub Issues](https://github.com/rizkyfauziilmi/nida/issues).

## License

Nida is source-available under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). Personal, educational, and other noncommercial use, modification, and sharing are allowed. Commercial use requires prior written permission. This is not an OSI-approved open-source license; see [`LICENSE`](LICENSE) for the full terms.

## Credits

See the in-app **Credits** page for third-party libraries, licenses, and bundled asset attribution. GeoNames source and regeneration details are in [`src-tauri/data/README.md`](src-tauri/data/README.md).

Nida is an independent project and is not affiliated with any mosque, Islamic authority, or organization.

---

<p align="center">Made with care for the Ummah.</p>
