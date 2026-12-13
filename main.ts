// Lantern Lake entry builder for make.fun.
//
// Running `node main.ts` copies this repository's game/ and screenshots/
// into the output directory and writes dossier.json there, using the
// kit's own buildDossier so the dossier matches what the scorer computes
// from the same files. Paths resolve from this file's location, never
// from the caller's working directory, and the copy is sorted and
// content-only, so two runs from different directories produce
// byte-identical output.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));

// The grader reads /output. Outside the grader, MAKEFUN_OUTPUT_DIR
// points the build somewhere harmless for local checks.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

// Caps from the bounty gate, passed through so this build refuses
// exactly what the scorer would refuse.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Every file under a directory, as sorted repo-relative paths.
function listFiles(rootDir: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(relative(rootDir, full));
    }
  };
  walk(rootDir);
  return found.sort();
}

function copyTree(sourceDir: string, targetDir: string): number {
  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
    throw new Error(`missing input directory: ${sourceDir}`);
  }
  let copied = 0;
  for (const relPath of listFiles(sourceDir)) {
    const destination = join(targetDir, relPath);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(sourceDir, relPath), destination);
    copied += 1;
  }
  return copied;
}

function buildEntry(): void {
  // Start clean so stale files from an earlier build can never leak
  // into the dossier the scorer recomputes.
  for (const name of ["game", "screenshots"]) {
    rmSync(join(outputDir, name), { recursive: true, force: true });
  }
  mkdirSync(outputDir, { recursive: true });

  const gameFiles = copyTree(join(repoDir, "game"), join(outputDir, "game"));
  const screenshots = copyTree(join(repoDir, "screenshots"), join(outputDir, "screenshots"));

  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);

  const dossierBytes = Buffer.byteLength(dossier);
  console.log(`Lantern Lake: copied ${gameFiles} game files and ${screenshots} screenshots`);
  console.log(`dossier.json written (${dossierBytes} bytes) to ${join(outputDir, "dossier.json")}`);
}

buildEntry();
