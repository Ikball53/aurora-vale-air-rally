// Aurora Vale Air Rally — hand-in program.
// Copies the playable game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit library unchanged.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

function requireTree(name: string): string {
  const path = join(repoRoot, name);
  if (!existsSync(path)) throw new Error(`missing ${name}/ next to main.ts`);
  return path;
}

function handIn(): void {
  const gameDir = requireTree('game');
  const shotsDir = requireTree('screenshots');
  // Build the dossier first: if a screenshot is oversize or a source is
  // missing, nothing half-written is left in the output directory.
  const dossier = buildDossier(repoRoot, CAPS);
  mkdirSync(outputDir, { recursive: true });
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Aurora Vale Air Rally: dossier.json ${dossier.length} bytes -> ${outputDir}`);
}

handIn();
