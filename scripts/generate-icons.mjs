#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const source = "public/only-logo.png";
const scratch = mkdtempSync(join(tmpdir(), "nida-icons-"));
const square = join(scratch, "icon.png");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error?.code === "ENOENT") {
    console.error(`Missing command: ${command}. Install ImageMagick first.`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

try {
  // Ignore near-transparent export noise, then give the cropped logo a small
  // safety margin so it stays legible without touching the icon canvas edge.
  run("magick", [
    source,
    "-channel",
    "A",
    "-threshold",
    "5%",
    "+channel",
    "-trim",
    "+repage",
    "-resize",
    "944x944",
    "-background",
    "none",
    "-gravity",
    "center",
    "-extent",
    "1024x1024",
    square,
  ]);
  run("tauri", ["icon", square]);
  // Nida is desktop-only; drop the mobile icons the CLI generates.
  rmSync("src-tauri/icons/android", { recursive: true, force: true });
  rmSync("src-tauri/icons/ios", { recursive: true, force: true });
  rmSync("src-tauri/icons/64x64.png", { force: true });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
