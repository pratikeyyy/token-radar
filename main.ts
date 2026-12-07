// Token Radar — the entrypoint (Node 22, standard library only).
//
// It reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>), scores every
// launch candidate with the model in lib/model.ts, writes the ranked board to /output/board.json
// and the dashboard's data to /output/data.js, copies this repository's dashboard/ and
// screenshots/ to /output, and writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const DASHBOARD_CAPS = { max_files: 400, max_bytes: 4 * 1024 * 1024 };
const DIR = fileURLToPath(new URL('.', import.meta.url));

function fail(message: string): never {
  console.error(`token-radar: ${message}`);
  process.exit(1);
}

function usage(): never {
  console.error('usage: node main.ts [--input <file|dir>] [--output <dir>]');
  process.exit(2);
}

/** The snapshot's text from a file, or from a directory's snapshot.json. */
function readSnapshot(input: string): string {
  const path = statSync(input, { throwIfNoEntry: false })?.isDirectory() ? join(input, 'snapshot.json') : input;
  if (!existsSync(path)) fail(`no snapshot at ${path}`);
  return readFileSync(path, 'utf8');
}

/** Every file under `dir`, relative to it, in path order. */
function listFiles(dir: string, rel = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(dir, rel)).sort()) {
    const next = rel === '' ? name : `${rel}/${name}`;
    const st = statSync(join(dir, next));
    if (st.isDirectory()) out.push(...listFiles(dir, next));
    else if (st.isFile()) out.push(next);
  }
  return out;
}

/** Copy `dir`'s files into `out`, keeping their paths. */
function copyDir(dir: string, out: string): void {
  for (const rel of listFiles(dir)) {
    const target = join(out, rel);
    mkdirSync(join(target, '..'), { recursive: true });
    copyFileSync(join(dir, rel), target);
  }
}

function main(): void {
  const argv = process.argv.slice(2);
  let input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  let output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === '--input' && i + 1 < argv.length) input = argv[++i]!;
    else if (a === '--output' && i + 1 < argv.length) output = argv[++i]!;
    else usage();
  }

  const snapshot = parseSnapshot(readSnapshot(input));
  const { board, radar } = buildRadar(snapshot);
  const issue = boardIssue(board, snapshot);
  if (issue !== null) fail(`the board fails the gate: ${issue}`);

  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, 'board.json'), JSON.stringify(board, null, 2), 'utf8');
  writeFileSync(join(output, 'data.js'), dataScript(radar), 'utf8');
  copyDir(join(DIR, 'dashboard'), join(output, 'dashboard'));
  copyDir(join(DIR, 'screenshots'), join(output, 'screenshots'));
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: DASHBOARD_CAPS }));

  const top = board[0]!;
  const last = board[board.length - 1]!;
  console.log(
    `Token Radar (model ${radar.model_version}, as of ${snapshot.as_of}): ${board.length} rows — ${snapshot.watchlist.length} watchlist, ${radar.early_size} early — ` +
      `implied value $${last.implied_value_usd.toLocaleString('en-US')} to $${top.implied_value_usd.toLocaleString('en-US')}, ` +
      `top ${top.slug}; ${radar.live_size} live-token rows; dossier written to ${join(output, 'dossier.json')}.`,
  );
}

main();
