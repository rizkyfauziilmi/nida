//! Local Adhan playback. Audio is independent of native notifications.

use std::{
    io::Cursor,
    sync::{
        Arc, Mutex, MutexGuard,
        atomic::{AtomicBool, AtomicU8, Ordering},
        mpsc,
    },
    thread,
    time::{Duration, Instant},
};

use rodio::{Decoder, OutputStream, OutputStreamBuilder, Sink, Source};

use crate::{prayer::Prayer, settings::AdhanPreferences};

static ADHAN_AUDIO: &[u8] = include_bytes!("../../data/Beautiful_adhan.ogg");

/// Fade-in length is a share of the recording, bounded so short recordings
/// still rise audibly and long ones finish the fade promptly.
const FADE_PERCENT: u64 = 5;
const MIN_FADE_MS: u64 = 1_500;
const MAX_FADE_MS: u64 = 8_000;
const FALLBACK_FADE_MS: u64 = 5_000;
const FADE_STEP_MS: u64 = 50;

/// The output stream is not `Send` on every platform (macOS CoreAudio), so a
/// dedicated thread owns it and builds sinks on request.
enum Command {
    Play {
        volume: u8,
        /// Imported recording bytes; `None` plays the bundled Adhan.
        sound: Option<Vec<u8>>,
        fade_in: bool,
        reply: mpsc::Sender<Result<Started, String>>,
    },
}

/// A prepared playback plus the recording length the fade-in needs.
struct Started {
    sink: Sink,
    total_duration: Option<Duration>,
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
    fade: Option<Arc<FadeState>>,
}

/// Shared with the fade thread so a stop, replacement, or volume change can
/// reach it without another lock.
struct FadeState {
    target: AtomicU8,
    canceled: AtomicBool,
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
        fade_in: bool,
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
                fade_in,
                reply,
            })
            .map_err(|_| "Adhan audio is unavailable".to_string())?;
        let Started {
            sink,
            total_duration,
        } = response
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

        let fade = start_fade(&sink, volume, fade_duration_ms(total_duration, fade_in));

        let mut current = self.current();
        if let Some(playback) = current.take() {
            cancel_fade(&playback);
            playback.sink.stop();
        }

        *current = Some(Playback { sink, prayer, fade });
        let _ = self.changes.send(());

        Ok(())
    }

    pub fn stop(&self) {
        if let Some(playback) = self.current().take() {
            cancel_fade(&playback);
            playback.sink.stop();
        }
        let _ = self.changes.send(());
    }

    pub fn is_playing(&self) -> bool {
        let mut current = self.current();
        match current.as_ref() {
            Some(playback) if !playback.sink.empty() => true,
            Some(_) => {
                if let Some(playback) = current.take() {
                    cancel_fade(&playback);
                }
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
                cancel_fade(&playback);
                playback.sink.stop();
            }
            let _ = self.changes.send(());
            return;
        }

        match &playback.fade {
            // A running fade owns the volume: move its target instead of
            // jumping to it, unless the user turned fade-in off.
            Some(fade) if preferences.fade_in => {
                fade.target.store(preferences.volume, Ordering::Relaxed);
            }
            Some(fade) => {
                fade.canceled.store(true, Ordering::Relaxed);
                playback
                    .sink
                    .set_volume(f32::from(preferences.volume) / 100.0);
            }
            None => playback
                .sink
                .set_volume(f32::from(preferences.volume) / 100.0),
        }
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
        fade_in,
        reply,
    }) = receiver.recv()
    {
        let result = match &stream {
            Some(open) => start_playback(open, volume, sound, fade_in),
            None => match open_stream() {
                Ok(open) => {
                    let result = start_playback(&open, volume, sound, fade_in);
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
    fade_in: bool,
) -> Result<Started, String> {
    let sink = Sink::connect_new(stream.mixer());
    let source = match sound {
        Some(bytes) => match Decoder::try_from(Cursor::new(bytes)) {
            Ok(source) => source,
            // A stored file can go missing or be replaced outside Nida.
            Err(_) => bundled_decoder()?,
        },
        None => bundled_decoder()?,
    };
    let total_duration = source.total_duration();
    // Start silent so the first frame cannot blip at full volume.
    sink.set_volume(if fade_in {
        0.0
    } else {
        f32::from(volume) / 100.0
    });
    sink.append(source);
    Ok(Started {
        sink,
        total_duration,
    })
}

/// Recording length decides the fade, so a short clip still reaches full
/// volume quickly and a long one does not fade for a minute.
fn fade_duration_ms(total: Option<Duration>, fade_in: bool) -> u64 {
    if !fade_in {
        return 0;
    }
    let Some(total) = total else {
        return FALLBACK_FADE_MS;
    };
    let share = total.as_millis() as u64 * FADE_PERCENT / 100;
    share.clamp(MIN_FADE_MS, MAX_FADE_MS)
}

fn fade_level(elapsed_ms: u64, target: u8, duration_ms: u64) -> u8 {
    if duration_ms == 0 {
        return target;
    }
    let progress = elapsed_ms.min(duration_ms) as f32 / duration_ms as f32;
    (f32::from(target) * progress).round() as u8
}

/// Ramp the sink to `volume`. Returns `None` when the fade is already complete
/// or its thread cannot start; playback then stays at full volume.
fn start_fade(sink: &Arc<Sink>, volume: u8, duration_ms: u64) -> Option<Arc<FadeState>> {
    if duration_ms == 0 {
        return None;
    }

    let state = Arc::new(FadeState {
        target: AtomicU8::new(volume),
        canceled: AtomicBool::new(false),
    });
    let thread_state = state.clone();
    let thread_sink = sink.clone();
    let started = thread::Builder::new()
        .name("nida-adhan-fade".to_string())
        .spawn(move || {
            let start = Instant::now();
            loop {
                if thread_state.canceled.load(Ordering::Relaxed) || thread_sink.empty() {
                    break;
                }

                let elapsed = start.elapsed().as_millis() as u64;
                let target = thread_state.target.load(Ordering::Relaxed);
                thread_sink.set_volume(f32::from(fade_level(elapsed, target, duration_ms)) / 100.0);

                if elapsed >= duration_ms {
                    break;
                }
                thread::sleep(Duration::from_millis(FADE_STEP_MS));
            }
        });

    match started {
        Ok(_) => Some(state),
        Err(_) => {
            sink.set_volume(f32::from(volume) / 100.0);
            None
        }
    }
}

fn cancel_fade(playback: &Playback) {
    if let Some(fade) = &playback.fade {
        fade.canceled.store(true, Ordering::Relaxed);
    }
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
    fn fade_is_a_bounded_share_of_the_recording() {
        assert_eq!(
            fade_duration_ms(Some(Duration::from_secs(180)), true),
            8_000
        );
        assert_eq!(
            fade_duration_ms(Some(Duration::from_secs(120)), true),
            6_000
        );
        assert_eq!(fade_duration_ms(Some(Duration::from_secs(30)), true), 1_500);
        assert_eq!(fade_duration_ms(Some(Duration::from_secs(30)), false), 0);
    }

    #[test]
    fn unknown_length_uses_the_fallback_fade() {
        assert_eq!(fade_duration_ms(None, true), FALLBACK_FADE_MS);
        assert_eq!(fade_duration_ms(None, false), 0);
    }

    #[test]
    fn fade_level_ramps_to_the_target_volume() {
        assert_eq!(fade_level(0, 80, 4_000), 0);
        assert_eq!(fade_level(2_000, 80, 4_000), 40);
        assert_eq!(fade_level(4_000, 80, 4_000), 80);
        assert_eq!(fade_level(9_000, 80, 4_000), 80);
        assert_eq!(fade_level(0, 80, 0), 80);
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
