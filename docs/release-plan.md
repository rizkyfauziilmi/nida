# Nida Release Plan

Status: Phase 1 is implemented and `v0.1.0` is published. Signing is not active.
No signing certificate or secret exists yet.

Goal: one Git tag produces a draft GitHub Release with macOS, Linux, and
Windows installers that users can download. Signing is used where an option
exists and makes sense. Uploading to the Microsoft Store and Flathub is out of
scope.

## 1. Decisions in use

| Topic | Decision |
| --- | --- |
| Trigger | Push tag `v*` (for example `v0.1.0`), plus `workflow_dispatch` |
| Runner | `macos-latest`, `ubuntu-22.04`, `windows-latest` |
| macOS target | One universal DMG (`--target universal-apple-darwin`) |
| Windows target | NSIS `.exe` (primary) and MSI `.msi` (enterprise); Windows 10 or newer |
| Linux target | AppImage, `.deb`, `.rpm` |
| WebView2 | `embedBootstrapper` (embeds ~1.8 MB, downloads the runtime when missing) |
| macOS signing | Developer ID Application + notarization + stapling |
| Windows signing | Authenticode; depends on the available certificate |
| Linux signing | Not required; GPG/checksums are optional only |
| Release | Draft, published manually after install testing |
| Updater | Not used in this release |

The Linux runner is deliberately `ubuntu-22.04`, not `ubuntu-latest`. Binaries
built on 24.04 need glibc 2.39 and fail on older distributions.

## 2. Artifacts per platform

| Platform | File | Notes |
| --- | --- | --- |
| macOS | `Nida_<version>_universal.dmg` | One DMG for Apple Silicon and Intel |
| Windows | `Nida_<version>_x64-setup.exe` | NSIS, per-user install, no admin |
| Windows | `Nida_<version>_x64_en-US.msi` | For managed deployment |
| Linux | `Nida_<version>_amd64.AppImage` | Portable, needs FUSE 2 |
| Linux | `Nida_<version>_amd64.deb` | Debian, Ubuntu |
| Linux | `Nida-<version>-1.x86_64.rpm` | Fedora, RHEL |

The Tauri bundler decides the exact names. Do not hardcode names in the
workflow; let `tauri-action` upload from `bundle/`.

Windows 10 is the minimum supported version. Tauri 2.12 dropped official Windows
7 support, and the current WebView2 installer no longer runs there, so do not
offer a Windows 7 build.

## 3. Distribution mechanism

### macOS

1. Requires the Apple Developer Program (USD 99/year). Only the Account Holder
   can create a **Developer ID Application** certificate.
2. Tauri signs `.app` with the hardened runtime (default), notarizes it, and
   staples the ticket to `.app` before creating the DMG.
3. Variables used: `APPLE_CERTIFICATE` (base64 p12),
   `APPLE_CERTIFICATE_PASSWORD`, `KEYCHAIN_PASSWORD`, `APPLE_SIGNING_IDENTITY`,
   `APPLE_ID`, `APPLE_PASSWORD` (app-specific password), `APPLE_TEAM_ID`.
4. The first notarization can be slow. Do not use `--skip-stapling` for normal
   releases.

Without a certificate: the app still runs, but Gatekeeper blocks it and the user
must allow it in System Settings > Privacy & Security, or run
`xattr -dr com.apple.quarantine /Applications/Nida.app`. On Apple Silicon, an
unsigned build may appear as "app is damaged". This is why macOS signing is the
first signing phase.

### Windows

Windows uses Authenticode. There are three routes:

| Route | Cost | Notes |
| --- | --- | --- |
| No signing | 0 | SmartScreen appears until reputation builds |
| Azure Trusted Signing | ~USD 10/month | Cheapest, but eligibility is limited (company history, certain regions) |
| OV/EV certificate + cloud HSM | ~USD 200-400/year | Modern certificates can no longer be a `.pfx` file; the private key lives in an HSM/cloud (for example `relic` or `artifact-signing-cli`) |

PFX flow (only for certificates that still allow file export): import the
certificate into the runner's certificate store, then set
`bundle.windows.certificateThumbprint`, `digestAlgorithm: "sha256"`, and the
CA's `timestampUrl`. Tauri calls `signtool` automatically.

HSM/cloud flow: set `bundle.windows.signCommand` with the `%1` placeholder, for
example:

```json
"signCommand": "artifact-signing-cli -e https://<endpoint> -a <account> -c <profile> -d Nida %1"
```

A thumbprint is not a secret, so it may live in the repository. Passwords and
credentials always go through GitHub Secrets.

### Linux

There is no OS-level gatekeeper for direct downloads. Trust rests on GitHub
HTTPS and, optionally, checksums.

- `.deb` and `.rpm` signatures only matter when packages are delivered through
  an APT/DNF repository. For direct downloads, package signatures add little.
- An AppImage can carry an embedded GPG signature: `SIGN=1`, `SIGN_KEY`,
  `APPIMAGETOOL_SIGN_PASSPHRASE`, `APPIMAGETOOL_FORCE_SIGN=1`. Users still need
  the public key, so the value is low for a first release.
- Recommendation: ship Linux without signing. If needed later, add
  `SHA256SUMS` per release instead of GPG.

User notes: the AppImage needs FUSE 2 (`libfuse2`/`libfuse2t64`, `fuse-libs` on
Fedora, or `--appimage-extract-and-run`). Fedora users should prefer `.rpm`.

## 4. GitHub secrets

| Name | Used for | Required |
| --- | --- | --- |
| `GITHUB_TOKEN` | Create the release | Automatic |
| `APPLE_CERTIFICATE` | p12 base64 | macOS phase |
| `APPLE_CERTIFICATE_PASSWORD` | p12 password | macOS phase |
| `KEYCHAIN_PASSWORD` | Temporary keychain | macOS phase |
| `APPLE_SIGNING_IDENTITY` | Identity name, for example `Developer ID Application: ...` | macOS phase |
| `APPLE_ID` | Notarization | macOS phase |
| `APPLE_PASSWORD` | App-specific password | macOS phase |
| `APPLE_TEAM_ID` | Notarization | macOS phase |
| `WINDOWS_CERTIFICATE` | pfx base64 | Windows phase (pfx route) |
| `WINDOWS_CERTIFICATE_PASSWORD` | pfx password | Windows phase (pfx route) |

Repository variables (not secrets) that enable signing stages: `MACOS_SIGNING`
and `WINDOWS_SIGNING`, set to `true`. GitHub Actions `if` conditions cannot read
`secrets`, so the gates use `vars`. Without those variables, the certificate
import steps are skipped and the build stays unsigned.

`GITHUB_TOKEN` only needs `contents: write`. Do not add a PAT.

## 5. Release workflow

The workflow lives in `.github/workflows/release.yml`. Its flow:

1. Trigger on tag `v*` or `workflow_dispatch`.
2. Matrix: macOS universal (two Rust targets), Ubuntu 22.04, Windows x64.
3. Install OS dependencies, pnpm, Node 24, Rust stable, and the Rust cache.
4. `node scripts/check-release-version.mjs` verifies that the three version
   files match the tag.
5. Certificate import steps run only when the `MACOS_SIGNING` or
   `WINDOWS_SIGNING` repository variable is `true`.
6. `tauri-apps/tauri-action@v1` builds the bundles and writes a draft release
   tagged `v__VERSION__`.
7. When macOS signing is active, the build uses a separate step so an empty
   `APPLE_SIGNING_IDENTITY` never reaches the bundler.
8. The draft is published manually after all artifacts are tested.

Notes:

- `tauri-action` finds the release by tag, so the three matrix jobs write to the
  same draft.
- `releaseDraft: true` prevents a half-finished release from becoming public.
  Publish the draft manually once every artifact is done and tested.
- The release job does not re-run `pnpm check` and `cargo test`. Requirement:
  the tag is created from a `main` commit that already passed CI. For a hard
  gate, add a separate job with `needs`, at the cost of building twice.
- The macOS job must install both Rust targets because the build is universal.
- Do not set `createUpdaterArtifacts`. The updater is not in use.

## 6. Configuration changes

`src-tauri/tauri.conf.json`, `bundle` section:

```json
{
  "bundle": {
    "publisher": "Nida contributors",
    "copyright": "Copyright 2026 Nida contributors",
    "category": "Utility",
    "shortDescription": "Prayer times and reminders for your desktop",
    "longDescription": "Offline prayer times, reminders, qibla direction, and optional local Adhan playback for the desktop.",
    "license": "PolyForm-Noncommercial-1.0.0",
    "licenseFile": "../LICENSE",
    "windows": {
      "webviewInstallMode": { "type": "embedBootstrapper" }
    },
    "linux": {
      "deb": {
        "section": "utils",
        "depends": ["libasound2 | libasound2t64"],
        "files": { "/usr/share/doc/nida/copyright": "../LICENSE" }
      },
      "rpm": {
        "depends": ["alsa-lib"],
        "files": { "/usr/share/licenses/nida/LICENSE": "../LICENSE" }
      }
    }
  }
}
```

Reasons:

- `licenseFile` fills the Windows installer license page. The bundler does not
  include it in Linux packages, so LICENSE is mapped explicitly to
  `/usr/share/doc/nida/copyright` and `/usr/share/licenses/nida/LICENSE`. The
  PolyForm Noncommercial license requires the notice to be distributed.
- `publisher` is used for MSI/NSIS metadata.
- `category` and the descriptions are used for `.deb`, `.rpm`, and `.desktop`
  metadata.
- `embedBootstrapper` keeps the installer near 10 MB. It embeds the WebView2
  bootstrapper and downloads the runtime only when it is missing, so the first
  install needs an internet connection. Windows 10 (April 2018 or later) and
  Windows 11 usually ship WebView2 already. The `offlineInstaller` alternative
  (+127 MB) is the only way to install without a network.
- The bundler does not detect `libasound.so.2` from Rodio, so the Linux packages
  declare it manually: `libasound2 | libasound2t64` for Debian/Ubuntu and
  `alsa-lib` for RPM. The AppImage does not bundle ALSA and uses the host
  library.

For Windows signing, add this once a certificate exists:

```json
"windows": {
  "certificateThumbprint": "<thumbprint>",
  "digestAlgorithm": "sha256",
  "timestampUrl": "<timestamp CA>",
  "webviewInstallMode": { "type": "embedBootstrapper" }
}
```

Or use `signCommand` when using a cloud HSM.

## 7. Release flow

1. Make sure `main` is green.
2. Bump the version in four places: `src-tauri/tauri.conf.json`,
   `package.json`, `src-tauri/Cargo.toml`, and the `nida` package entry in
   `src-tauri/Cargo.lock`. The workflow rejects a mismatch.
3. Commit `chore: release vX.Y.Z`.
4. Tag and push:
   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```
5. Wait for the three matrix jobs. Check the draft release and download every
   asset.
6. Install on a clean machine per platform (section 8).
7. Edit the release notes, then publish the draft.
8. If something is wrong, delete the asset, fix it, and bump the patch version.
   Do not move a tag that is already public.

## 8. Verification before publishing

macOS:

```bash
codesign --verify --deep --strict --verbose=2 /Applications/Nida.app
spctl -a -vv -t install /Applications/Nida.app
xcrun stapler validate /Applications/Nida.app
hdiutil verify Nida_<version>_universal.dmg
```

Windows (PowerShell, on a clean VM):

```powershell
Get-AuthenticodeSignature .\Nida_<version>_x64-setup.exe | Format-List
Get-AuthenticodeSignature .\Nida_<version>_x64_en-US.msi | Format-List
```

Also test installing with and without an internet connection: with WebView2
present the install must work offline; without it, the bootstrapper needs the
network.

Linux (clean VM, one per distribution):

```bash
sudo apt install ./Nida_<version>_amd64.deb
./Nida_<version>_amd64.AppImage --appimage-extract-and-run
sudo dnf install ./Nida-<version>-1.x86_64.rpm
```

Check the tray, notifications, and Adhan (ALSA) on Fedora.

## 9. README and AGENTS.md

Already applied together with the workflow:

- The **Download** section in the README: platform table, link to Releases,
  Gatekeeper/SmartScreen notes while unsigned, and FUSE notes for AppImage.
- The **Releases** section in `AGENTS.md`: tagging, artifacts, secrets, and the
  ban on enabling the updater without approval.
- The **Features** row moves installers to Available and leaves code signing and
  automatic updates in Planned.

Maintenance:

- Update **Platform testing** only from real test results. Do not mark
  macOS/Windows `✅ Tested` before they are installed and run.
- Do not change the privacy claims; this release adds no telemetry or network
  access.

## 10. Cost

| Item | Cost |
| --- | --- |
| GitHub Actions | Free for public repositories (standard runners) |
| Apple Developer Program | USD 99/year |
| Azure Trusted Signing | ~USD 10/month, if eligible |
| OV/EV certificate cloud HSM | ~USD 200-400/year |
| Linux signing | 0 |

## 11. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| macOS unsigned | Gatekeeper blocks, "app is damaged" on Apple Silicon | Make macOS signing the priority phase |
| Windows unsigned | SmartScreen warning | Document it; sign once a certificate exists |
| Runner 24.04 | Binaries need glibc 2.39 | Use `ubuntu-22.04` |
| Bootstrapper WebView2 | Install fails without internet when WebView2 is missing | `embedBootstrapper`; document the requirement |
| Windows 7 | Not supported by Tauri 2.12+ and the current WebView2 installer | State Windows 10 as the minimum |
| Slow/failed notarization | Draft never finishes | Monitor the job; retry with `workflow_dispatch` |
| Windows pfx certificate | Modern CAs use HSMs | Prepare the `signCommand` route |
| Version mismatch | Tag and artifacts differ | Consistency check in the workflow |
| Public repo + PolyForm | Not OSI-approved; OSS signing grants may be refused | Budget for a paid certificate |

## 12. Phases

1. **Phase 1 — automated release without signing.** Workflow, bundle
   configuration, draft release, every installer downloadable. Can be done now.
2. **Phase 2 — macOS signing.** Apple Developer Program, certificate, secrets,
   notarization, verification.
3. **Phase 3 — Windows signing.** Pick a certificate route, add secrets and
   thumbprint/`signCommand` configuration.
4. **Phase 4 — optional.** Checksums, AppImage GPG, Linux arm64, a separate
   updater.

## 13. Owner decisions

Decided:

1. **macOS:** unsigned first, signing later. Phase 1 does not use
   `MACOS_SIGNING`.
2. **Windows:** unsigned first. Phase 1 does not use `WINDOWS_SIGNING`.
3. **DMG:** one universal build.
4. **Linux:** AppImage, `.deb`, and `.rpm` from the first release.

Still open:

1. Release notes written manually per release, or generated from the commit
   list?
2. When does Phase 2 (Apple Developer Program) start?

## 14. Sources

- Tauri, GitHub Actions: <https://tauri.app/distribute/pipelines/github/>
- Tauri, macOS signing: <https://tauri.app/distribute/sign/macos/>
- Tauri, Windows signing: <https://tauri.app/distribute/sign/windows/>
- Tauri, Linux signing: <https://tauri.app/distribute/sign/linux/>
- Tauri, Windows installer/WebView2:
  <https://tauri.app/distribute/windows-installer/>
- Tauri, bundle configuration: <https://tauri.app/reference/config/>
