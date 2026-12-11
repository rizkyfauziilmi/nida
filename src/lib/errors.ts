/** Shape of the typed errors returned by Tauri commands. */
export type CommandError = {
  code: string;
  message: string;
};

export function isCommandError(value: unknown): value is CommandError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value &&
    typeof (value as { message?: unknown }).message === "string"
  );
}

/** A message safe to show in the UI. */
export function describeError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isCommandError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string" && error.trim() !== "") {
    return error;
  }

  return fallback;
}

/** The stable code for errors the UI needs to branch on. */
export function errorCode(error: unknown): string | null {
  return isCommandError(error) ? error.code : null;
}
