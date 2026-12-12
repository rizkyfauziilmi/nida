//! Launch-at-login handling.
//!
//! The `tauri-plugin-autostart` crate writes a login item inside the running
//! process's config directory. Inside a Flatpak sandbox that directory is
//! redirected to the app's private data, so the host desktop never sees the
//! login item. Flatpak builds therefore write the host autostart file directly;
//! the manifest exposes `xdg-config/autostart` for that purpose.

use std::{
    fs, io,
    path::{Path, PathBuf},
};

use super::error::DesktopError;

/// Flatpak application ID. Kept here because the host desktop entry must name
/// the sandboxed application, while `tauri.conf.json` keeps its own identifier.
pub const APP_ID: &str = "io.github.rizkyfauziilmi.nida";

const ENTRY_FILE: &str = "io.github.rizkyfauziilmi.nida.desktop";

/// Flatpak creates this file inside the sandbox only.
const FLATPAK_MARKER: &str = "/.flatpak-info";

pub fn in_flatpak() -> bool {
    in_flatpak_at(Path::new(FLATPAK_MARKER))
}

pub fn in_flatpak_at(marker: &Path) -> bool {
    marker.is_file()
}

pub fn entry_path_in(config_home: &Path) -> PathBuf {
    config_home.join("autostart").join(ENTRY_FILE)
}

fn entry_path() -> Option<PathBuf> {
    let config_home = std::env::var_os("XDG_CONFIG_HOME")
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("HOME")
                .filter(|value| !value.is_empty())
                .map(|home| PathBuf::from(home).join(".config"))
        })?;
    Some(entry_path_in(&config_home))
}

pub fn desktop_entry() -> String {
    format!(
        "[Desktop Entry]\n\
         Type=Application\n\
         Name=Nida\n\
         Comment=Prayer times and reminders for your desktop\n\
         Exec=flatpak run {APP_ID} --hidden\n\
         Icon={APP_ID}\n\
         Terminal=false\n\
         X-GNOME-Autostart-enabled=true\n"
    )
}

pub fn is_enabled() -> Result<bool, DesktopError> {
    let path =
        entry_path().ok_or_else(|| DesktopError::autostart("no config directory available"))?;
    Ok(is_enabled_at(&path))
}

pub fn is_enabled_at(path: &Path) -> bool {
    path.is_file()
}

pub fn set_enabled(enabled: bool) -> Result<bool, DesktopError> {
    let path =
        entry_path().ok_or_else(|| DesktopError::autostart("no config directory available"))?;
    set_enabled_at(&path, enabled).map_err(|error| DesktopError::autostart(error.to_string()))?;
    Ok(is_enabled_at(&path))
}

fn set_enabled_at(path: &Path, enabled: bool) -> io::Result<()> {
    if enabled {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(path, desktop_entry())
    } else {
        match fs::remove_file(path) {
            Ok(()) => Ok(()),
            Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(error) => Err(error),
        }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicU64, Ordering};

    use super::*;

    fn scratch_directory() -> PathBuf {
        static NEXT: AtomicU64 = AtomicU64::new(0);
        let directory = std::env::temp_dir().join(format!(
            "nida-autostart-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir_all(&directory).expect("scratch directory");
        directory
    }

    #[test]
    fn flatpak_marker_detection_uses_the_marker_file() {
        let directory = scratch_directory();
        let marker = directory.join(".flatpak-info");
        assert!(!in_flatpak_at(&marker));
        fs::write(&marker, "[Application]\n").expect("marker");
        assert!(in_flatpak_at(&marker));
        fs::remove_dir_all(directory).expect("cleanup");
    }

    #[test]
    fn entry_launches_the_sandboxed_app_hidden() {
        let entry = desktop_entry();
        assert!(entry.contains("Exec=flatpak run io.github.rizkyfauziilmi.nida --hidden\n"));
        assert!(entry.contains("Icon=io.github.rizkyfauziilmi.nida\n"));
        assert!(entry.contains("X-GNOME-Autostart-enabled=true\n"));
    }

    #[test]
    fn enabling_writes_and_disabling_removes_the_entry() {
        let directory = scratch_directory();
        let path = entry_path_in(&directory);

        assert!(!is_enabled_at(&path));
        set_enabled_at(&path, true).expect("enable");
        assert!(is_enabled_at(&path));
        assert_eq!(
            fs::read_to_string(&path).expect("entry file"),
            desktop_entry()
        );

        set_enabled_at(&path, false).expect("disable");
        assert!(!is_enabled_at(&path));
        assert!(!path.exists());

        // Disabling an entry that never existed is not an error.
        set_enabled_at(&path, false).expect("disable again");
        fs::remove_dir_all(directory).expect("cleanup");
    }
}
