import { invoke } from "@tauri-apps/api/core";

export type City = {
  id: number;
  name: string;
  asciiname: string;
  countryCode: string;
  countryName: string;
  admin1: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population: number;
  capital: boolean;
};

export type CitySearchResult = {
  cities: City[];
  total: number;
};

export type NearbyCity = {
  city: City;
  /** Great-circle distance from the requested coordinate, in kilometres. */
  distanceKm: number;
};

export type LocationErrorCode = "dataset";

export type LocationError = {
  code: LocationErrorCode;
  message: string;
};

/**
 * Search the bundled city list. An empty query returns popular cities.
 * Omit `limit` to return every match.
 */
export function searchCities(
  query: string,
  limit?: number,
): Promise<CitySearchResult> {
  return invoke<CitySearchResult>("search_cities", { query, limit });
}

/** The bundled city closest to a device coordinate, chosen in Rust. */
export function nearestCity(
  latitude: number,
  longitude: number,
): Promise<NearbyCity> {
  return invoke<NearbyCity>("nearest_city", { latitude, longitude });
}

/** Every IANA timezone name known to the Rust side. */
export function listTimezones(): Promise<string[]> {
  return invoke<string[]>("list_timezones");
}

/** A compact label such as "City, Country". */
export function cityLabel(city: City): string {
  return [city.name, region(city), city.countryName].filter(Boolean).join(", ");
}

/** A secondary label such as "Region · Country". */
export function cityDetail(city: City): string {
  return [region(city), city.countryName].filter(Boolean).join(" · ");
}

function region(city: City): string | null {
  if (!city.admin1 || city.admin1 === city.name) {
    return null;
  }

  return city.admin1;
}
