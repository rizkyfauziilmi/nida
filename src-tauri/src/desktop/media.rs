//! Pause and resume other media while a scheduled Adhan plays.
//!
//! The operating-system media API is asynchronous and can block on D-Bus,
//! WinRT, or MediaRemote. A worker thread owns it so the Adhan update thread
//! never waits on another application.

use std::{
    sync::mpsc::{self, Receiver, RecvTimeoutError, Sender},
    thread,
    time::Duration,
};

use nowplaying::{MediaController, MediaSession, PlaybackStatus};

/// Keep a slow player from delaying the Adhan for more than this.
const RESPONSE_TIMEOUT: Duration = Duration::from_millis(750);

enum Command {
    Pause {
        reply: Sender<Result<usize, String>>,
    },
    Resume {
        reply: Option<Sender<()>>,
    },
    Shutdown {
        reply: Sender<()>,
    },
}

/// Controls other players without exposing platform media types.
pub struct MediaPause {
    commands: Option<Sender<Command>>,
}

impl Default for MediaPause {
    fn default() -> Self {
        let (commands, receiver) = mpsc::channel();
        let commands = thread::Builder::new()
            .name("nida-media".to_string())
            .spawn(move || media_thread(receiver))
            .ok()
            .map(|_| commands);

        Self { commands }
    }
}

impl MediaPause {
    /// Pause every media session that is currently playing.
    ///
    /// Returns the number of sessions paused. A timeout is reported as an
    /// error, but the worker can still finish the pause and resume it later.
    pub fn pause_playing(&self) -> Result<usize, String> {
        let Some(commands) = self.commands.as_ref() else {
            return Err("media sessions are unavailable".to_string());
        };

        let (reply, response) = mpsc::channel();
        commands
            .send(Command::Pause { reply })
            .map_err(|_| "media sessions are unavailable".to_string())?;

        match response.recv_timeout(RESPONSE_TIMEOUT) {
            Ok(result) => result,
            Err(RecvTimeoutError::Timeout) => {
                Err("media player did not respond in time".to_string())
            }
            Err(RecvTimeoutError::Disconnected) => {
                Err("media sessions are unavailable".to_string())
            }
        }
    }

    /// Resume the sessions paused by [`Self::pause_playing`].
    pub fn resume(&self) {
        if let Some(commands) = self.commands.as_ref() {
            let _ = commands.send(Command::Resume { reply: None });
        }
    }

    /// Resume and wait briefly, for application exit.
    pub fn shutdown(&self) {
        let Some(commands) = self.commands.as_ref() else {
            return;
        };

        let (reply, response) = mpsc::channel();
        if commands.send(Command::Shutdown { reply }).is_ok() {
            let _ = response.recv_timeout(RESPONSE_TIMEOUT);
        }
    }
}

impl Drop for MediaPause {
    fn drop(&mut self) {
        self.shutdown();
    }
}

fn media_thread(receiver: Receiver<Command>) {
    match tauri::async_runtime::block_on(MediaController::new()) {
        Ok(controller) => run_worker(&controller, receiver),
        Err(error) => run_unavailable(receiver, error.to_string()),
    }
}

fn run_worker(controller: &MediaController, receiver: Receiver<Command>) {
    let mut paused = Vec::new();

    while let Ok(command) = receiver.recv() {
        match command {
            Command::Pause { reply } => {
                let result = pause_playing(controller, &mut paused);
                let _ = reply.send(result);
            }
            Command::Resume { reply } => {
                resume(controller, &mut paused);
                if let Some(reply) = reply {
                    let _ = reply.send(());
                }
            }
            Command::Shutdown { reply } => {
                resume(controller, &mut paused);
                let _ = reply.send(());
                break;
            }
        }
    }
}

fn run_unavailable(receiver: Receiver<Command>, error: String) {
    while let Ok(command) = receiver.recv() {
        match command {
            Command::Pause { reply } => {
                let _ = reply.send(Err(error.clone()));
            }
            Command::Resume { reply } => {
                if let Some(reply) = reply {
                    let _ = reply.send(());
                }
            }
            Command::Shutdown { reply } => {
                let _ = reply.send(());
                break;
            }
        }
    }
}

fn pause_playing(controller: &MediaController, paused: &mut Vec<String>) -> Result<usize, String> {
    if !paused.is_empty() {
        return Ok(paused.len());
    }

    let sessions =
        tauri::async_runtime::block_on(controller.sessions()).map_err(|error| error.to_string())?;

    for id in playing_session_ids(&sessions) {
        if tauri::async_runtime::block_on(controller.pause(&id)).is_ok() {
            paused.push(id);
        }
    }

    Ok(paused.len())
}

fn resume(controller: &MediaController, paused: &mut Vec<String>) {
    let ids = std::mem::take(paused);

    for id in ids {
        let session = match tauri::async_runtime::block_on(controller.session(&id)) {
            Ok(Some(session)) => session,
            Ok(None) | Err(_) => continue,
        };

        if session.playback.status == PlaybackStatus::Paused {
            let _ = tauri::async_runtime::block_on(controller.play(&id));
        }
    }
}

/// Sessions that were playing when the Adhan started.
fn playing_session_ids(sessions: &[MediaSession]) -> Vec<String> {
    sessions
        .iter()
        .filter(|session| session.playback.status == PlaybackStatus::Playing)
        .map(|session| session.id.clone())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use nowplaying::{MediaSource, PlaybackState};

    fn session(id: &str, status: PlaybackStatus) -> MediaSession {
        MediaSession {
            id: id.to_string(),
            source: MediaSource {
                id: "test.player".to_string(),
                name: None,
            },
            track: None,
            playback: PlaybackState {
                status,
                ..PlaybackState::default()
            },
        }
    }

    #[test]
    fn selects_only_sessions_that_are_playing() {
        let sessions = vec![
            session("playing", PlaybackStatus::Playing),
            session("paused", PlaybackStatus::Paused),
            session("stopped", PlaybackStatus::Stopped),
            session("unknown", PlaybackStatus::Unknown),
        ];

        assert_eq!(playing_session_ids(&sessions), vec!["playing"]);
    }

    #[test]
    fn no_playing_session_means_nothing_to_pause() {
        let sessions = vec![session("paused", PlaybackStatus::Paused)];

        assert!(playing_session_ids(&sessions).is_empty());
    }

    #[test]
    fn media_control_is_send_and_sync() {
        fn assert_send_sync<T: Send + Sync>() {}
        assert_send_sync::<MediaPause>();
    }
}
