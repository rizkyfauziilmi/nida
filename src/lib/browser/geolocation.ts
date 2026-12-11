import { appendLog } from "@/lib/ipc/logs";

export type GeolocationFailureCode =
  | "unsupported"
  | "denied"
  | "unavailable"
  | "timeout";

export type GeolocationFailure = {
  code: GeolocationFailureCode;
  message: string;
};

export type DeviceCoordinates = {
  latitude: number;
  longitude: number;
  /** Reported horizontal accuracy in metres, when the system provides one. */
  accuracy: number | null;
};

const FAILURE_MESSAGES: Record<GeolocationFailureCode, string> = {
  unsupported:
    "This system does not provide a device location. Search for your city instead.",
  denied: "Location permission was denied. Search for your city instead.",
  unavailable:
    "Your location is unavailable right now. Search for your city instead.",
  timeout: "Finding your location took too long. Search for your city instead.",
};

function failure(code: GeolocationFailureCode): GeolocationFailure {
  return { code, message: FAILURE_MESSAGES[code] };
}

export function isGeolocationFailure(
  value: unknown,
): value is GeolocationFailure {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof (value as { code?: unknown }).code === "string" &&
    typeof (value as { message?: unknown }).message === "string"
  );
}

/** One coarse position from the OS, enough to pick the nearest city. */
export function deviceCoordinates(
  timeoutMs = 10_000,
): Promise<DeviceCoordinates> {
  if (!navigator.geolocation) {
    return Promise.reject(failure("unsupported"));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) {
        return;
      }

      settled = true;
      const geolocationFailure = failure("timeout");
      void appendLog("warn", "locations", "Device location lookup failed", {
        code: geolocationFailure.code,
      }).catch(() => undefined);
      reject(geolocationFailure);
    }, timeoutMs);

    const finish = () => {
      settled = true;
      clearTimeout(timeout);
    };

    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (settled) {
            return;
          }

          finish();
          const result = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: Number.isFinite(position.coords.accuracy)
              ? position.coords.accuracy
              : null,
          };
          void appendLog(
            "debug",
            "locations",
            "Device coordinates received",
            result,
          ).catch(() => undefined);
          resolve(result);
        },
        (error) => {
          if (settled) {
            return;
          }

          finish();
          const geolocationFailure = failure(codeFor(error));
          void appendLog("warn", "locations", "Device location lookup failed", {
            code: geolocationFailure.code,
          }).catch(() => undefined);
          reject(geolocationFailure);
        },
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
      );
    } catch (error) {
      if (!settled) {
        finish();
        reject(error);
      }
    }
  });
}

// W3C codes: 1 permission denied, 2 position unavailable, 3 timeout.
function codeFor(error: GeolocationPositionError): GeolocationFailureCode {
  switch (error.code) {
    case 1:
      return "denied";
    case 3:
      return "timeout";
    default:
      return "unavailable";
  }
}
