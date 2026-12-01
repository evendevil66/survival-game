// Emberwild's hand-in program (Node 22, standard library only). It copies the
// game's static files and the screenshots beside this file into the output
// directory and writes the dossier the judge reads, using the vendored
// make.fun library. The output is deterministic: the same input files always
// produce the same bytes, because nothing here reads the clock or a random
// source. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, so this program fails locally wherever the
// scorer would refuse the entry.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(listRefusals(outputDir));
  console.error(`(buildDossier stopped at the first it met: ${error.message})`);
  process.exitCode = 1;
}

/**
 * Every reason buildDossier would refuse this output, one line each: the
 * game tree against its caps, the screenshots against theirs, and the entry
 * page's size. buildDossier itself stops at the first refusal, so this list
 * is what a maker reads before fixing the entry and running again.
 */
function listRefusals(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const relative = stack.pop()!;
      const current = relative === '' ? gameDir : join(gameDir, relative);
      let listing;
      try {
        listing = readdirSync(current, { withFileTypes: true });
      } catch {
        problems.push(`dossier: game/${relative} cannot be read`);
        continue;
      }
      for (const entry of listing) {
        const path = relative === '' ? entry.name : `${relative}/${entry.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
          problems.push(`dossier cap: game/${path} is a path of ${Buffer.byteLength(path)} bytes (max ${caps.game_path_max_bytes})`);
        }
        entries += 1;
        const full = join(gameDir, path);
        if (entry.isDirectory()) stack.push(path);
        else if (entry.isFile()) bytes += lstatSync(full).size;
        else problems.push(`dossier: game/${path} is a link or special file (game/ holds plain files and directories only)`);
      }
    }
    if (entries > caps.game_max_files) {
      problems.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    }
    if (bytes > caps.game_max_bytes) {
      problems.push(`dossier cap: game/'s files come to ${bytes} bytes (max ${caps.game_max_bytes})`);
    }
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) problems.push('dossier: game/index.html is missing');
    else if (lstatSync(indexPath).size > 1024 * 1024) {
      problems.push(`dossier cap: game/index.html is ${lstatSync(indexPath).size} bytes (max ${1024 * 1024})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    const maxShots = caps.screenshots?.max ?? 4;
    const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    }
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(full).size;
      if (size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (problems.length === 0) return 'main.ts: no dossier.json written, but no refusal found above';
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`,
    ...problems.map((line) => `  ${line}`),
  ].join('\n');
}
