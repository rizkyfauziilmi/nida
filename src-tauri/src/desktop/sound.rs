//! Imported Adhan recordings.
//!
//! The selected file is validated and copied into the app data directory, so
//! the saved setting only holds a file name. That keeps user paths out of the
//! settings log and keeps playback working when the original file moves.

use std::{
    fs::{self, File},
    path::{Path, PathBuf},
};

use rodio::Decoder;
use tauri::{AppHandle, Manager, Runtime};

use crate::settings::{CUSTOM_SOUND_EXTENSIONS, custom_sound_name, is_valid_custom_sound};

const SOUND_DIRECTORY: &str = "adhan";
/// A recording large enough to stall startup is rejected at import time.
const MAX_SOUND_BYTES: u64 = 25 * 1024 * 1024;

fn sound_directory<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|directory| directory.join(SOUND_DIRECTORY))
        .map_err(|error| format!("could not locate the app data directory: {error}"))
}

/// Bytes for the saved custom recording, or `None` to use the bundled one.
/// A missing or unreadable file falls back to the bundled recording.
pub(super) fn load<R: Runtime>(app: &AppHandle<R>, custom: Option<&str>) -> Option<Vec<u8>> {
    let name = custom?;
    if !is_valid_custom_sound(name) {
        return None;
    }

    let directory = sound_directory(app).ok()?;
    fs::read(directory.join(name)).ok()
}

/// Validate, copy, and return the stored file name.
pub(super) fn import<R: Runtime>(app: &AppHandle<R>, source: &Path) -> Result<String, String> {
    let directory = sound_directory(app)?;
    import_file(&directory, source)
}

pub(super) fn remove_all<R: Runtime>(app: &AppHandle<R>) {
    let Ok(directory) = sound_directory(app) else {
        return;
    };
    remove_files(&directory);
}

fn import_file(directory: &Path, source: &Path) -> Result<String, String> {
    let extension = source
        .extension()
        .and_then(|extension| extension.to_str())
        .unwrap_or_default();
    let name = custom_sound_name(extension).ok_or_else(|| {
        format!(
            "unsupported audio format, choose {}",
            CUSTOM_SOUND_EXTENSIONS.join(", ")
        )
    })?;

    let file =
        File::open(source).map_err(|error| format!("could not read the selected file: {error}"))?;
    let size = file
        .metadata()
        .map_err(|error| format!("could not read the selected file: {error}"))?
        .len();
    if size > MAX_SOUND_BYTES {
        return Err(format!(
            "the selected file is larger than {} MB",
            MAX_SOUND_BYTES / (1024 * 1024)
        ));
    }
    Decoder::try_from(file)
        .map_err(|error| format!("could not decode the selected file: {error}"))?;

    fs::create_dir_all(directory)
        .map_err(|error| format!("could not prepare the audio folder: {error}"))?;

    let destination = directory.join(&name);
    let temporary = directory.join(format!("{name}.tmp"));
    fs::copy(source, &temporary)
        .map_err(|error| format!("could not copy the selected file: {error}"))?;
    fs::rename(&temporary, &destination).map_err(|error| {
        let _ = fs::remove_file(&temporary);
        format!("could not save the selected file: {error}")
    })?;

    for extension in CUSTOM_SOUND_EXTENSIONS {
        if let Some(other) = custom_sound_name(extension)
            && other != name
        {
            let _ = fs::remove_file(directory.join(other));
        }
    }

    Ok(name)
}

fn remove_files(directory: &Path) {
    for extension in CUSTOM_SOUND_EXTENSIONS {
        if let Some(name) = custom_sound_name(extension) {
            let _ = fs::remove_file(directory.join(name));
        }
    }
}

#[cfg(test)]
mod tests {
    use std::io::Cursor;
    use std::sync::atomic::{AtomicU64, Ordering};

    use super::*;

    const BUNDLED: &[u8] = include_bytes!("../../data/Beautiful_adhan.ogg");

    fn scratch_directory() -> PathBuf {
        static NEXT: AtomicU64 = AtomicU64::new(0);
        let directory = std::env::temp_dir().join(format!(
            "nida-sound-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir_all(&directory).expect("scratch directory");
        directory
    }

    #[test]
    fn imports_and_replaces_a_custom_recording() {
        let directory = scratch_directory();
        let source = directory.join("recording.ogg");
        fs::write(&source, BUNDLED).expect("source file");

        let first = import_file(&directory, &source).expect("valid recording should import");
        assert_eq!(first, "adhan-custom.ogg");
        assert_eq!(
            fs::read(directory.join(&first)).expect("stored recording"),
            BUNDLED
        );

        let replacement = directory.join("recording.mp3");
        fs::write(&replacement, BUNDLED).expect("replacement file");
        let second = import_file(&directory, &replacement).expect("replacement should import");

        assert_eq!(second, "adhan-custom.mp3");
        assert!(!directory.join("adhan-custom.ogg").exists());

        let _ = fs::remove_dir_all(directory);
    }

    #[test]
    fn rejects_unknown_extensions_and_undecodable_files() {
        let directory = scratch_directory();
        let unknown = directory.join("recording.flac");
        fs::write(&unknown, BUNDLED).expect("source file");
        assert!(import_file(&directory, &unknown).is_err());

        let broken = directory.join("recording.ogg");
        fs::write(&broken, b"not audio").expect("source file");
        assert!(import_file(&directory, &broken).is_err());

        let _ = fs::remove_dir_all(directory);
    }

    #[test]
    fn removes_every_stored_extension() {
        let directory = scratch_directory();
        for extension in CUSTOM_SOUND_EXTENSIONS {
            fs::write(directory.join(format!("adhan-custom.{extension}")), BUNDLED)
                .expect("stored recording");
        }

        remove_files(&directory);

        for extension in CUSTOM_SOUND_EXTENSIONS {
            assert!(!directory.join(format!("adhan-custom.{extension}")).exists());
        }

        let _ = fs::remove_dir_all(directory);
    }

    #[test]
    fn bundled_recording_passes_import_validation() {
        Decoder::try_from(Cursor::new(BUNDLED)).expect("bundled recording should decode");
    }
}
