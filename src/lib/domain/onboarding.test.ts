import { describe, expect, test } from "vitest";
import {
  coordinatesLabel,
  draftToSettings,
  freshDraft,
  locationFromCity,
  locationFromManualInput,
} from "@/lib/domain/onboarding";
import { en } from "@/lib/i18n/en";
import type { City } from "@/lib/ipc/locations";

const jakarta: City = {
  id: 1_642_911,
  name: "Jakarta",
  asciiname: "Jakarta",
  countryCode: "ID",
  countryName: "Indonesia",
  admin1: "Jakarta",
  latitude: -6.21462,
  longitude: 106.84513,
  timezone: "Asia/Jakarta",
  population: 8_540_121,
  capital: true,
};

describe("locationFromCity", () => {
  test("keeps the city id, coordinates, timezone, and a readable label", () => {
    expect(locationFromCity(jakarta)).toEqual({
      cityId: 1_642_911,
      label: "Jakarta, Indonesia",
      latitude: -6.21462,
      longitude: 106.84513,
      timezone: "Asia/Jakarta",
    });
  });
});

describe("locationFromManualInput", () => {
  test("builds a custom location", () => {
    const result = locationFromManualInput(
      {
        latitude: "-6.2",
        longitude: "106.8",
        timezone: "Asia/Jakarta",
      },
      en,
    );

    expect(result.errors).toBeNull();
    expect(result.location).toEqual({
      cityId: null,
      label: "Custom location (-6.2000, 106.8000)",
      latitude: -6.2,
      longitude: 106.8,
      timezone: "Asia/Jakarta",
    });
  });

  test("accepts a comma decimal separator", () => {
    const result = locationFromManualInput(
      {
        latitude: "-6,2",
        longitude: "106,8",
        timezone: "Asia/Jakarta",
      },
      en,
    );

    expect(result.location?.latitude).toBe(-6.2);
    expect(result.location?.longitude).toBe(106.8);
  });

  test("reports missing and malformed values", () => {
    const result = locationFromManualInput(
      {
        latitude: "",
        longitude: "not-a-number",
        timezone: " ",
      },
      en,
    );

    expect(result.location).toBeNull();
    expect(result.errors).toEqual({
      latitude: "Latitude is required.",
      longitude: "Longitude must be a number.",
      timezone: "Choose a timezone for this location.",
    });
  });

  test("rejects out-of-range values", () => {
    const result = locationFromManualInput(
      {
        latitude: "91",
        longitude: "-181",
        timezone: "Asia/Jakarta",
      },
      en,
    );

    expect(result.errors?.latitude).toContain("between -90 and 90");
    expect(result.errors?.longitude).toContain("between -180 and 180");
  });
});

describe("draft conversion", () => {
  test("a fresh draft has no location and Nida defaults", () => {
    const draft = freshDraft();

    expect(draft.location).toBeNull();
    expect(draft.calculation.method).toBe("muslimWorldLeague");
    expect(draft.calculation.madhab).toBe("shafi");
    expect(draft.calculation.highLatitudeRule).toBe("recommended");
  });

  test("a draft without a location cannot be saved", () => {
    expect(draftToSettings(freshDraft())).toBeNull();
  });

  test("a complete draft becomes settings", () => {
    const draft = freshDraft();
    draft.location = locationFromCity(jakarta);

    const settings = draftToSettings(draft);

    expect(settings?.location.label).toBe("Jakarta, Indonesia");
    expect(settings?.calculation.method).toBe("muslimWorldLeague");
  });
});

describe("coordinatesLabel", () => {
  test("formats coordinates with four decimals", () => {
    expect(coordinatesLabel(locationFromCity(jakarta))).toBe(
      "-6.2146, 106.8451",
    );
  });
});
