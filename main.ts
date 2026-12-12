// Hands the game in: copies game/ and screenshots/ from this repository to
// the output directory and writes dossier.json with the kit's buildDossier.
// Runs on Node 22, standard library only, no network, deterministic output.

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Copy a directory tree in sorted order so both grader runs write the same
// bytes in the same order.
function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let copied = 0;
  for (const name of readdirSync(fromDir).sort()) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    if (statSync(from).isDirectory()) {
      copied += copyTree(from, to);
    } else {
      copyFileSync(from, to);
      copied++;
    }
  }
  return copied;
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTree(join(repoDir, "game"), join(outputDir, "game"));
  const screenshots = copyTree(join(repoDir, "screenshots"), join(outputDir, "screenshots"));

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163_840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
  });
  if (dossier.length > 1_572_864) {
    throw new Error(`dossier is ${dossier.length} bytes, past the 1.5 MiB gate cap`);
  }
  writeFileSync(join(outputDir, "dossier.json"), dossier);

  console.log(`LENTERA handed in: ${gameFiles} game files, ${screenshots} screenshots, dossier ${dossier.length} bytes`);
}

handIn();
