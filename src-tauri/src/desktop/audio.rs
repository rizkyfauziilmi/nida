//! Local Adhan playback. Audio is independent of native notifications.

use std::{
    io::Cursor,
    sync::{Mutex, MutexGuard},
};

use rodio::{Decoder, OutputStream, OutputStreamBuilder, Sink};

use crate::{prayer::Prayer, settings::AdhanPreferences};

static ADHAN_AUDIO: &[u8] = include_bytes!("../../data/Beautiful_adhan.ogg");

#[derive(Default)]
pub struct AdhanPlayer {
    current: Mutex<Option<Playback>>,
}

struct Playback {
    _stream: OutputStream,
    sink: Sink,
    prayer: Option<Prayer>,
}

impl AdhanPlayer {
    pub fn play(&self, prayer: Option<Prayer>, volume: u8) -> Result<(), String> {
        if volume > 100 {
            return Err("Adhan volume must be between 0 and 100".to_string());
        }

        // Open the device and decode before locking, so Stop is not blocked by it.
        let mut stream = OutputStreamBuilder::open_default_stream()
            .map_err(|error| format!("could not open audio output: {error}"))?;
        stream.log_on_drop(false);

        let sink = Sink::connect_new(stream.mixer());
        let source = Decoder::try_from(Cursor::new(ADHAN_AUDIO))
            .map_err(|error| format!("could not decode bundled Adhan: {error}"))?;
        sink.set_volume(f32::from(volume) / 100.0);
        sink.append(source);

        let mut current = self.current();
        if let Some(playback) = current.take() {
            playback.sink.stop();
        }

        *current = Some(Playback {
            _stream: stream,
            sink,
            prayer,
        });

        Ok(())
    }

    pub fn stop(&self) {
        if let Some(playback) = self.current().take() {
            playback.sink.stop();
        }
    }

    pub fn is_playing(&self) -> bool {
        let mut current = self.current();
        match current.as_ref() {
            Some(playback) if !playback.sink.empty() => true,
            Some(_) => {
                *current = None;
                false
            }
            None => false,
        }
    }

    pub fn apply_preferences(&self, preferences: &AdhanPreferences) {
        let mut current = self.current();
        let Some(playback) = current.as_ref() else {
            return;
        };

        if stops_playback(preferences, playback.prayer) {
            if let Some(playback) = current.take() {
                playback.sink.stop();
            }
            return;
        }

        playback
            .sink
            .set_volume(f32::from(preferences.volume) / 100.0);
    }

    fn current(&self) -> MutexGuard<'_, Option<Playback>> {
        match self.current.lock() {
            Ok(guard) => guard,
            Err(poisoned) => poisoned.into_inner(),
        }
    }
}

/// Turning Adhan off stops every playback, preview included. A mute only stops
/// the prayer it names.
fn stops_playback(preferences: &AdhanPreferences, prayer: Option<Prayer>) -> bool {
    !preferences.enabled || prayer.is_some_and(|prayer| preferences.muted_prayers.contains(&prayer))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bundled_recording_decodes() {
        Decoder::try_from(Cursor::new(ADHAN_AUDIO)).expect("bundled Adhan recording should decode");
    }

    #[test]
    fn disabling_adhan_stops_preview_and_scheduled_playback() {
        let disabled = AdhanPreferences {
            enabled: false,
            ..AdhanPreferences::default()
        };

        assert!(stops_playback(&disabled, None));
        assert!(stops_playback(&disabled, Some(Prayer::Fajr)));
    }

    #[test]
    fn muting_stops_only_the_named_prayer() {
        let preferences = AdhanPreferences {
            enabled: true,
            muted_prayers: vec![Prayer::Fajr],
            ..AdhanPreferences::default()
        };

        assert!(stops_playback(&preferences, Some(Prayer::Fajr)));
        assert!(!stops_playback(&preferences, Some(Prayer::Dhuhr)));
        assert!(!stops_playback(&preferences, None));
    }
}
