# Flatpak

Local Flatpak build for Nida. The manifest is not submitted to Flathub yet.

- `io.github.rizkyfauziilmi.nida.yml` — Flatpak manifest.
- `io.github.rizkyfauziilmi.nida.metainfo.xml` — AppStream metadata.
- `io.github.rizkyfauziilmi.nida.desktop` — desktop entry installed by the manifest.
- `cargo-sources.json`, `node-sources.json` — generated offline dependency sources.
- The libayatana-appindicator module and its build dependencies are inlined in
  the manifest, adapted from the Flathub
  [shared module](https://github.com/flathub/shared-modules/tree/master/libayatana-appindicator).
  The GNOME runtime does not ship the library, and Tauri panics at startup when
  it is missing. The three `.patch` files sit next to the manifest.

## Prerequisites

Install `flatpak` and `flatpak-builder`. The easiest way on any distribution is
the Flathub builder app:

```sh
flatpak install flathub org.flatpak.Builder
flatpak install flathub org.gnome.Sdk//51 org.gnome.Platform//51
flatpak install flathub org.freedesktop.Sdk.Extension.rust-stable//26.08
flatpak install flathub org.freedesktop.Sdk.Extension.node24//26.08
```

Use the runtime branch listed in the manifest. SDK extension branches must match
the freedesktop SDK that the GNOME runtime is based on; check with:

```sh
flatpak info -m org.gnome.Sdk//51 | grep -A4 'org.freedesktop.Sdk.Extension'
```

## Build and run

```sh
flatpak run --command=flatpak-builder org.flatpak.Builder \
  --user --install --force-clean build-dir flatpak/io.github.rizkyfauziilmi.nida.yml
flatpak run io.github.rizkyfauziilmi.nida
```

Settings live in `~/.var/app/io.github.rizkyfauziilmi.nida/`. They do not move
over from a `.deb`, `.rpm`, or AppImage install.

The sandbox has no network access. The build installs every dependency from the
generated sources files.

## Regenerate the dependency sources

Run these on a machine with network access whenever `pnpm-lock.yaml`,
`src-tauri/Cargo.lock`, or a dependency version changes.

```sh
flatpak-node-generator --no-requests-cache --pnpm-store-version v11 \
  -o flatpak/node-sources.json pnpm pnpm-lock.yaml

python3 flatpak-builder-tools/cargo/flatpak-cargo-generator.py \
  -o flatpak/cargo-sources.json src-tauri/Cargo.lock
```

Install the generators first:

```sh
pipx install git+https://github.com/flatpak/flatpak-builder-tools.git#subdirectory=node
git clone --depth 1 https://github.com/flatpak/flatpak-builder-tools.git
```

The pnpm version in the manifest must match `packageManager` in
`package.json`. `@pnpm/exe` is a prebuilt release of the pnpm CLI from npm; the
manifest pins its tarball by SHA-256.

## Architecture support

The manifest builds `x86_64` only. Add the matching `@pnpm/exe.linux-arm64`
source before enabling `aarch64`.

## Launch at login

Inside the sandbox, Nida writes
`$XDG_CONFIG_HOME/autostart/io.github.rizkyfauziilmi.nida.desktop` with
`Exec=flatpak run io.github.rizkyfauziilmi.nida --hidden`. The manifest exposes
the host `~/.config/autostart` for that file, so the desktop session starts Nida
after sign-in. Without that permission the sandboxed autostart file would be
invisible to the host.

## Notifications

Prayer reminders go through `org.freedesktop.Notifications` on the session bus.
The manifest adds `--talk-name=org.freedesktop.Notifications` so the sandbox may
call it. Without that permission the call fails with
`org.freedesktop.DBus.Error.ServiceUnknown` and no popup appears.

## Flathub submission

The current manifest uses a local directory source for testing. Before
submitting, switch the app source to a git source pinned to a release tag and
add the generated sources plus `flathub.json` to a fork of
[`flathub/flathub`](https://github.com/flathub/flathub). The application ID must
match the metainfo and desktop file IDs.

Checklist:

1. Tag the release (`vX.Y.Z`) and push it, so the pinned tag resolves.
2. Regenerate `cargo-sources.json` and `node-sources.json` from that tag's
   lockfiles. Stale generated sources fail the Flathub build, not CI.
3. Replace the `type: dir` source in the manifest with:

   ```yaml
   - type: git
     url: https://github.com/rizkyfauziilmi/nida.git
     tag: vX.Y.Z
     commit: <full commit sha>
   ```

4. In the submission repository, the manifest sits at the top level next to
   `flathub.json`, `cargo-sources.json`, `node-sources.json`, and the three
   `.patch` files. The build commands still point at `flatpak/...` paths because
   those files live in the tagged upstream source.
5. The screenshot URL in the metainfo points at `main`. Pin it to the release
   tag before submitting.
6. Flathub requires disclosure of AI-generated packaging in the submission PR.
   State which files were AI-assisted; the policy forbids an automated
   submission PR.
7. Open the PR yourself, from your own GitHub account.

CI validates the metainfo and desktop file (`appstreamcli validate --no-net`,
`desktop-file-validate`) and checks that the metainfo release matches the app
version. It does not build the Flatpak; test that locally with the commands
above.
