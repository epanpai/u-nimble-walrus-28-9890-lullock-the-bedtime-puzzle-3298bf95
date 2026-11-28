// Lullock's hand-in program (Node 22, standard library only). It copies the static
// game/ folder and the screenshots/ folder from beside this file into /output, then
// writes /output/dossier.json with the vendored make.fun library — the summary the
// judge reads. The game itself needs no build step: game/index.html opens in desktop
// Chrome straight from the copied files, with no network request.
//
// Run it locally with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally with `node serve.ts`, then open http://localhost:8080.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: the dossier text is capped at 160 KiB; game/ stays under 993
// entries and 48 MiB with paths under 1000 bytes; at most 4 screenshots of 256 KiB.
// buildDossier enforces these and refuses with the first one it meets, so this file
// first lists every refusal it can find, in plain words, and only then rethrows.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = findProblems(out, caps);
  console.error('main.ts: no dossier.json written.');
  if (problems.length === 0) {
    console.error(`  buildDossier refused: ${err.message}`);
  } else {
    console.error(`  buildDossier refuses this entry (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error(`  (buildDossier stopped at the first it met: ${err.message})`);
  }
  process.exitCode = 1;
}

/** A single entry of the game/ tree, as lstat sees it. */
type Entry = { rel: string; bytes: number; isDir: boolean };

/** Walk `root` and return every file and directory under it, paths relative to it. */
function walkTree(root: string): Entry[] {
  const found: Entry[] = [];
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    let children;
    try {
      children = readdirSync(dir, { withFileTypes: true });
    } catch {
      found.push({ rel, bytes: 0, isDir: true });
      continue;
    }
    for (const child of children) {
      const childRel = rel === '' ? child.name : `${rel}/${child.name}`;
      const st = lstatSync(join(root, childRel));
      found.push({ rel: childRel, bytes: st.size, isDir: st.isDirectory() });
      if (st.isDirectory()) stack.push(childRel);
    }
  }
  return found;
}

/**
 * Every problem buildDossier would find in the copied output, in plain words:
 * game/ too big, too many entries, a path too long, a missing or oversized
 * index.html, a bad screenshot name or size, or a file that is not a plain file.
 */
function findProblems(outDir: string, limits: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (value: number) => value.toLocaleString('en-US');

  const gameDir = join(outDir, 'game');
  let gameEntries: Entry[] = [];
  try {
    gameEntries = walkTree(gameDir);
  } catch {
    problems.push('game/ is missing or cannot be read (it holds the static game files, index.html at its root)');
  }
  if (gameEntries.length > 0) {
    const files = gameEntries.filter((entry) => !entry.isDir);
    const totalBytes = files.reduce((sum, entry) => sum + entry.bytes, 0);
    if (gameEntries.length > (limits.game_max_files ?? Infinity)) {
      problems.push(`game/ has ${fmt(gameEntries.length)} files and directories (max ${fmt(limits.game_max_files ?? 0)})`);
    }
    if (totalBytes > (limits.game_max_bytes ?? Infinity)) {
      problems.push(`game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(limits.game_max_bytes ?? 0)})`);
    }
    for (const entry of gameEntries) {
      if (Buffer.byteLength(entry.rel) > (limits.game_path_max_bytes ?? Infinity)) {
        problems.push(`game/${entry.rel} is a path of ${fmt(Buffer.byteLength(entry.rel))} bytes (max ${fmt(limits.game_path_max_bytes ?? 0)})`);
      }
    }
    const index = files.find((entry) => entry.rel === 'index.html');
    if (!index) {
      problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
    } else if (index.bytes > 1048576) {
      problems.push(`game/index.html is ${fmt(index.bytes)} bytes (max 1,048,576)`);
    }
  }

  const shotsDir = join(outDir, 'screenshots');
  let shotNames: string[] = [];
  try {
    shotNames = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    problems.push('screenshots/ is missing or cannot be read (it holds the screenshots, the first by name the cover)');
  }
  const maxShots = limits.screenshots?.max ?? 4;
  const maxShotBytes = limits.screenshots?.max_bytes ?? 262144;
  if (shotNames.length === 0) {
    problems.push('screenshots/ holds no image (the first by name is the cover)');
  } else if (shotNames.length > maxShots) {
    problems.push(`screenshots/ has ${shotNames.length} files (max ${maxShots}): ${shotNames.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shotNames) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const st = lstatSync(join(shotsDir, name));
    if (!st.isFile()) {
      problems.push(`screenshots/${name} is not a regular file`);
      continue;
    }
    if (st.size > maxShotBytes) {
      problems.push(`screenshots/${name} is ${fmt(st.size)} bytes (max ${fmt(maxShotBytes)})`);
    }
    const fd = openSync(join(shotsDir, name), 'r');
    const head = Buffer.alloc(8);
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}
