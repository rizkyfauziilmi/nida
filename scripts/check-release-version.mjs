import { readFileSync } from "node:fs";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const config = JSON.parse(read("src-tauri/tauri.conf.json"));
const packageJson = JSON.parse(read("package.json"));
const cargoVersion = read("src-tauri/Cargo.toml").match(
  /^version = "(.+)"$/m,
)?.[1];
const cargoLockVersion = read("src-tauri/Cargo.lock").match(
  /\[\[package\]\]\r?\nname = "nida"\r?\nversion = "(.+)"/,
)?.[1];

// The newest AppStream release is what Flathub and app stores display.
const metainfoVersion = read(
  "flatpak/io.github.rizkyfauziilmi.nida.metainfo.xml",
).match(/<release version="([^"]+)"/)?.[1];

const versions = {
  "src-tauri/tauri.conf.json": config.version,
  "package.json": packageJson.version,
  "src-tauri/Cargo.toml": cargoVersion,
  "src-tauri/Cargo.lock": cargoLockVersion,
  "flatpak/io.github.rizkyfauziilmi.nida.metainfo.xml": metainfoVersion,
};

let failed = false;

for (const [file, version] of Object.entries(versions)) {
  if (version !== config.version) {
    console.error(
      `${file}: version ${version ?? "missing"} does not match ${config.version}`,
    );
    failed = true;
  }
}

if (
  process.env.GITHUB_REF_TYPE === "tag" &&
  process.env.GITHUB_REF_NAME !== `v${config.version}`
) {
  console.error(
    `tag ${process.env.GITHUB_REF_NAME} does not match version ${config.version}`,
  );
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log(`version ok: ${config.version}`);
