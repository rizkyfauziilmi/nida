//! Local Adhan playback. Audio is independent of native notifications.

use std::{
    io::Cursor,
    sync::{Arc, Mutex, MutexGuard, mpsc},
    thread,
};

use rodio::{Decoder, OutputStream, OutputStreamBuilder, Sink};

use crate::{prayer::Prayer, settings::AdhanPreferences};

static ADHAN_AUDIO: &[u8] = include_bytes!("../../data/Beautiful_adhan.ogg");

/// The output stream is not `Send` on every platform (macOS CoreAudio), so a
/// dedicated thread owns it and builds sinks on request.
enum Command {
    Play {
        volume: u8,
        /// Imported recording bytes; `None` plays the bundled Adhan.
        sound: Option<Vec<u8>>,
        reply: mpsc::Sender<Result<Sink, String>>,
    },
}

pub struct AdhanPlayer {
    current: Mutex<Option<Playback>>,
    commands: Option<mpsc::Sender<Command>>,
    changes: mpsc::Sender<()>,
    change_receiver: Mutex<mpsc::Receiver<()>>,
}

struct Playback {
    sink: Arc<Sink>,
    prayer: Option<Prayer>,
}

impl Default for AdhanPlayer {
    fn default() -> Self {
        let (commands, receiver) = mpsc::channel();
        let (changes, change_receiver) = mpsc::channel();
        let commands = thread::Builder::new()
            .name("adhan-audio".to_string())
            .spawn(move || audio_thread(&receiver))
            .ok()
            .map(|_| commands);

        Self {
            current: Mutex::new(None),
            commands,
            changes,
            change_receiver: Mutex::new(change_receiver),
        }
    }
}

impl AdhanPlayer {
    pub fn play(
        &self,
        prayer: Option<Prayer>,
        volume: u8,
        sound: Option<Vec<u8>>,
    ) -> Result<(), String> {
        if volume > 100 {
            return Err("Adhan volume must be between 0 and 100".to_string());
        }

        let Some(commands) = self.commands.as_ref() else {
            return Err("Adhan audio is unavailable".to_string());
        };

        // Decode and open the device on the audio thread, without holding the
        // lock, so Stop is not blocked by it.
        let (reply, response) = mpsc::channel();
        commands
            .send(Command::Play {
                volume,
                sound,
                reply,
            })
            .map_err(|_| "Adhan audio is unavailable".to_string())?;
        let sink = response
            .recv()
            .map_err(|_| "Adhan audio is unavailable".to_string())??;

        let sink = Arc::new(sink);
        let watcher_sink = sink.clone();
        let changes = self.changes.clone();
        thread::Builder::new()
            .name("nida-adhan-completion".to_string())
            .spawn(move || {
                watcher_sink.sleep_until_end();
                let _ = changes.send(());
            })
            .map_err(|error| format!("could not monitor Adhan playback: {error}"))?;

        let mut current = self.current();
        if let Some(playback) = current.take() {
            playback.sink.stop();
        }

        *current = Some(Playback { sink, prayer });
        let _ = self.changes.send(());

        Ok(())
    }

    pub fn stop(&self) {
        if let Some(playback) = self.current().take() {
            playback.sink.stop();
        }
        let _ = self.changes.send(());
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
            let _ = self.changes.send(());
            return;
        }

        playback
            .sink
            .set_volume(f32::from(preferences.volume) / 100.0);
    }

    pub fn wait_for_change(&self) {
        let _ = self
            .change_receiver
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .recv();
    }

    fn current(&self) -> MutexGuard<'_, Option<Playback>> {
        match self.current.lock() {
            Ok(guard) => guard,
            Err(poisoned) => poisoned.into_inner(),
        }
    }
}

fn audio_thread(receiver: &mpsc::Receiver<Command>) {
    let mut stream: Option<OutputStream> = None;

    while let Ok(Command::Play {
        volume,
        sound,
        reply,
    }) = receiver.recv()
    {
        let result = match &stream {
            Some(open) => start_playback(open, volume, sound),
            None => match open_stream() {
                Ok(open) => {
                    let result = start_playback(&open, volume, sound);
                    stream = Some(open);
                    result
                }
                Err(error) => Err(error),
            },
        };

        let _ = reply.send(result);
    }
}

fn open_stream() -> Result<OutputStream, String> {
    let mut stream = OutputStreamBuilder::open_default_stream()
        .map_err(|error| format!("could not open audio output: {error}"))?;
    stream.log_on_drop(false);
    Ok(stream)
}

fn start_playback(
    stream: &OutputStream,
    volume: u8,
    sound: Option<Vec<u8>>,
) -> Result<Sink, String> {
    let sink = Sink::connect_new(stream.mixer());
    let source = match sound {
        Some(bytes) => match Decoder::try_from(Cursor::new(bytes)) {
            Ok(source) => source,
            // A stored file can go missing or be replaced outside Nida.
            Err(_) => bundled_decoder()?,
        },
        None => bundled_decoder()?,
    };
    sink.set_volume(f32::from(volume) / 100.0);
    sink.append(source);
    Ok(sink)
}

fn bundled_decoder() -> Result<Decoder<Cursor<Vec<u8>>>, String> {
    Decoder::try_from(Cursor::new(ADHAN_AUDIO.to_vec()))
        .map_err(|error| format!("could not decode bundled Adhan: {error}"))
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
    fn player_is_send_and_sync() {
        fn assert_send_sync<T: Send + Sync>() {}
        assert_send_sync::<AdhanPlayer>();
    }

    #[test]
    fn bundled_recording_decodes() {
        Decoder::try_from(Cursor::new(ADHAN_AUDIO)).expect("bundled Adhan recording should decode");
    }

    #[test]
    fn custom_recording_decoding_has_a_bundled_fallback() {
        let custom = ADHAN_AUDIO.to_vec();
        assert!(Decoder::try_from(Cursor::new(custom)).is_ok());

        let broken = b"not audio".to_vec();
        assert!(Decoder::try_from(Cursor::new(broken)).is_err());
        bundled_decoder().expect("bundled fallback should decode");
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
