// Solstice Wings — make.fun entry packager (Node 22, standard library only).
// Copies the standalone offline browser game (game/) and real browser captures (screenshots/)
// into the output directory, then writes canonical dossier.json using vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function copyEntryAssets(sourceRoot: string, destinationRoot: string): void {
  mkdirSync(destinationRoot, { recursive: true });
  cpSync(join(sourceRoot, 'game'), join(destinationRoot, 'game'), { recursive: true });

  const shotsSource = join(sourceRoot, 'screenshots');
  const shotsDest = join(destinationRoot, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, shotsDest, { recursive: true });
  }
}

copyEntryAssets(projectRoot, outputDir);
const dossierBytes = buildDossier(outputDir, GATE_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
