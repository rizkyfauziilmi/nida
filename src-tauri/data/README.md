# Bundled city data

`cities.tsv` powers the offline city search during onboarding. It is compiled
into the binary with `include_str!`, so the app never downloads city data at
runtime.

## Source

- Dataset: [GeoNames](https://www.geonames.org/) `cities15000`, `admin1CodesASCII`,
  and `countryInfo` exports.
- License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Downloaded: 2026-12-06.

## Filter

The file keeps a small, relevant subset:

- every Indonesian city in `cities15000`;
- every city with a population of at least 1,000,000;
- every capital listed in `countryInfo.txt`.

Rows are sorted by country code, then population (descending), then name.
Columns are tab-separated and documented by the header row.

## Exclusions

Cities in Israel (country code `IL`) are excluded from the bundled list as a
stand against occupation. The generator filters them out, and `cities.tsv` does
not contain any `IL` rows. Manual coordinates remain available for anyone whose
location is not listed.

## Regenerate

```sh
node scripts/build-city-dataset.mjs
```

The script downloads the upstream files into a temporary directory, applies the
same filter, and overwrites `cities.tsv`. Review the diff before committing.

## Bundled Adhan audio

`Beautiful_adhan.ogg` is compiled into the desktop app for offline playback. Nida
never downloads or uploads audio at runtime.

- Source: [Beautiful adhan.ogg on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg).
- Artist: Adam-synagda.
- License: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Format: Ogg Vorbis, stereo, 44.1 kHz; approximately 2 minutes 34 seconds.
- Downloaded: 2026-12-07.

The recording is used for all five prayers. Review its suitability for Fajr
before release; prayer-specific alternate recordings are not bundled.
