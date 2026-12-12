import { invoke } from "@tauri-apps/api/core";

export type DesktopErrorCode = "autostart" | "audio" | "invalidAudioVolume";

export type DesktopError = {
  code: DesktopErrorCode;
  message: string;
};

/** Whether the OS will start Nida when the user signs in. */
export function getLaunchAtLogin(): Promise<boolean> {
  return invoke<boolean>("get_launch_at_login");
}

/** Enable or disable autostart; resolves with the state the OS reports. */
export function setLaunchAtLogin(enabled: boolean): Promise<boolean> {
  return invoke<boolean>("set_launch_at_login", { enabled });
}

/** Play the selected Adhan sample at the selected volume. */
export function previewAdhan(
  volume: number,
  sound: string | null,
  fadeIn: boolean,
): Promise<void> {
  return invoke<void>("preview_adhan", { volume, sound, fadeIn });
}

/** Choose and import a recording. Returns the stored file name, or null when cancelled. */
export function pickAdhanSound(): Promise<string | null> {
  return invoke<string | null>("pick_adhan_sound");
}

/** Delete the imported recording and go back to the bundled Adhan. */
export function clearAdhanSound(): Promise<void> {
  return invoke<void>("clear_adhan_sound");
}

/** Stop a scheduled Adhan or preview immediately. */
export function stopAdhan(): Promise<void> {
  return invoke<void>("stop_adhan");
}

/** Whether a scheduled Adhan or preview is currently playing. */
export function getAdhanPlaying(): Promise<boolean> {
  return invoke<boolean>("adhan_playing");
}
