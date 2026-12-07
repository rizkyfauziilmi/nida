#!/usr/bin/env node
// Regenerates src-tauri/data/cities.tsv from the GeoNames dump.
//
// The dataset is committed so the app stays offline-first. Run this script
// only when refreshing the city list:
//
//   node scripts/build-city-dataset.mjs
//
// GeoNames data is licensed under CC BY 4.0. See src-tauri/data/README.md.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUTPUT = "src-tauri/data/cities.tsv";
const BASE = "https://download.geonames.org/export/dump";
const MIN_WORLD_POPULATION = 1_000_000;
// Product stance: do not bundle cities in countries under occupation.
const EXCLUDED_COUNTRY_CODES = new Set(["IL"]);

const clean = (value) => value.replace(/[\t\r\n]+/g, " ").trim();

async function download(path, destination) {
  const response = await fetch(`${BASE}/${path}`);
  if (!response.ok) {
    throw new Error(`Failed to download ${path}: ${response.status}`);
  }
  writeFileSync(destination, Buffer.from(await response.arrayBuffer()));
}

function parseCountries(text) {
  const countries = new Map();
  for (const line of text.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const columns = line.split("\t");
    if (columns.length < 6) continue;
    countries.set(columns[0], {
      name: clean(columns[4]),
      capital: clean(columns[5] ?? ""),
    });
  }
  return countries;
}

function parseAdmin1(text) {
  const admin1 = new Map();
  for (const line of text.split("\n")) {
    if (!line) continue;
    const columns = line.split("\t");
    if (columns.length < 4) continue;
    admin1.set(columns[0], clean(columns[1]));
  }
  return admin1;
}

function buildRows(text, countries, admin1) {
  const rows = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const columns = line.split("\t");
    if (columns.length < 18) continue;

    const [
      ,
      name,
      asciiname,
      ,
      latitude,
      longitude,
      ,
      ,
      countryCode,
      ,
      admin1Code,
      ,
      ,
      ,
      populationRaw,
      ,
      ,
      timezone,
    ] = columns;

    if (EXCLUDED_COUNTRY_CODES.has(countryCode)) continue;

    const country = countries.get(countryCode);
    if (!country) continue;

    const population = Number(populationRaw) || 0;
    const isIndonesian = countryCode === "ID";
    const isCapital =
      country.capital !== "" &&
      country.capital.localeCompare(clean(name), "en", {
        sensitivity: "accent",
      }) === 0;
    const isWorldCity = population >= MIN_WORLD_POPULATION;

    if (!isIndonesian && !isWorldCity && !isCapital) continue;

    rows.push({
      geonameid: Number(columns[0]) || 0,
      name: clean(name),
      asciiname: clean(asciiname),
      countryCode,
      countryName: country.name,
      admin1: admin1.get(`${countryCode}.${admin1Code}`) ?? "",
      latitude: Number(latitude) || 0,
      longitude: Number(longitude) || 0,
      timezone: clean(timezone),
      population,
      capital: isCapital ? 1 : 0,
    });
  }
  return rows;
}

function format(rows) {
  rows.sort(
    (a, b) =>
      a.countryCode.localeCompare(b.countryCode) ||
      b.population - a.population ||
      a.name.localeCompare(b.name),
  );

  const header = [
    "geonameid",
    "name",
    "asciiname",
    "country_code",
    "country_name",
    "admin1",
    "latitude",
    "longitude",
    "timezone",
    "population",
    "capital",
  ].join("\t");

  const lines = rows.map((row) =>
    [
      row.geonameid,
      row.name,
      row.asciiname,
      row.countryCode,
      row.countryName,
      row.admin1,
      row.latitude,
      row.longitude,
      row.timezone,
      row.population,
      row.capital,
    ].join("\t"),
  );

  return `${header}\n${lines.join("\n")}\n`;
}

const workdir = mkdtempSync(join(tmpdir(), "nida-geonames-"));

try {
  await download("cities15000.zip", join(workdir, "cities15000.zip"));
  await download("admin1CodesASCII.txt", join(workdir, "admin1CodesASCII.txt"));
  await download("countryInfo.txt", join(workdir, "countryInfo.txt"));

  execFileSync("unzip", ["-o", "-q", join(workdir, "cities15000.zip")], {
    cwd: workdir,
  });

  const countries = parseCountries(
    readFileSync(join(workdir, "countryInfo.txt"), "utf8"),
  );
  const admin1 = parseAdmin1(
    readFileSync(join(workdir, "admin1CodesASCII.txt"), "utf8"),
  );
  const rows = buildRows(
    readFileSync(join(workdir, "cities15000.txt"), "utf8"),
    countries,
    admin1,
  );

  writeFileSync(OUTPUT, format(rows));
  console.log(`Wrote ${rows.length} cities to ${OUTPUT}`);
  console.log(`Countries: ${new Set(rows.map((row) => row.countryCode)).size}`);
  console.log(`Capitals: ${rows.filter((row) => row.capital).length}`);
} finally {
  rmSync(workdir, { recursive: true, force: true });
}
