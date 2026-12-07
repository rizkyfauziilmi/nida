import { invoke } from "@tauri-apps/api/core";

export type DesktopErrorCode = "autostart";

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
