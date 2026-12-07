# Token Radar — SUBMIT.md

Entry for make.fun bounty `token-radar-01` ($100, 50 paid places: 1st $30 … 27th–50th $1).
**Deadline: Sun 14 Dec 2026 10:00 UTC = 15:30 IST.** Competition opened Fri 14 Nov 2026
10:00 UTC; this entry was built 3 Dec 2026.

## What was built

A token-launch radar over the kit's sealed snapshot (758 DeFiLlama protocols, as of
2026-11-14): 197 ranked launch candidates with an improved model, a six-step farm plan per
row, and a static dashboard (board + live-token view + model explanation), all in
`~/workspace/earning-work/make-fun/token-radar/`.

- `main.ts` — entrypoint (Node 22, stdlib only). Reads the snapshot, writes `board.json`,
  `data.js`, copies `dashboard/` + `screenshots/`, writes `dossier.json` via the vendored
  `vendor/makefun-board.ts` (copied unchanged from the kit).
- `lib/model.ts` — the model (radar-2) and the gate. Written by hand in this session.
- `dashboard/index.html`, `dashboard/app.css`, `dashboard/app.js` — the dashboard, written
  by hand in this session. Static, no framework, no network; reads `../data.js`.
- `screenshots/1-board.jpg`, `2-detail.jpg`, `3-filtered.jpg` — real headless-Chromium
  renders of the dashboard at 1440×900 (board, detail of #1 Steakhouse Financial,
  watchlist-only filter). 127–143 KB each, under the 512 KiB cap.
- `LICENSE` — MIT (SPDX-License-Identifier: MIT), copied from the kit starter.
- `README.md` — the entry's own documentation.

## The model, and why it beats the starter

The starter's model ranked by TVL alone and put wrapped/staked products on top
(WBTC $1.37B, Binance staked ETH $1.73B, Coinbase Bridge $1.46B) — products that will never
launch a token of their own. This entry applies the snapshot's own watchlist rule to the
whole board (no wrapped, staked, restaked or bridged product, no exchange product, no
versioned pool, no CEX) and scores with a five-factor function:
`implied = TVL × 0.30 × growth (7-day, clamped −60%…+120%, ×0.6) × maturity (inverted U
over age: 0.70 → 1.00 by day 90, 1.00 to day 1095, fading to 0.85) × chains (1 + 0.02 per
extra chain, capped 1.20) × category (1.10 Dexs/Lending/Derivatives/CDP/Perpetuals, 1.05
RWA/Stablecoins/Risk Curators/Onchain Capital Allocators, 1.00 otherwise)`. No protocol
name is ever special-cased. Top rows are real candidates: Steakhouse Financial $1.03B,
Sentora Curator $934M, Gauntlet $617M, Veda $562M, USDD $356M.

## Verification (all done 3 Dec 2026, this session)

- `main.ts` run: exit 0. Board **197 rows (40 watchlist + 157 early)**, implied value
  strictly decreasing from **$1,027,304,338 to $1,326,816**; all 40 watchlist slugs covered;
  every farm plan 6 steps, each 20–600 characters; no wrapped/staked/restaked/bridge/CEX row.
- Dossier: `makefun/dossier/v1`, **573,302 bytes** (cap 1.5 MiB), text **22,361 bytes**
  (cap 65,536 — the whole dashboard source fits), 3 JPEG images, cover 0. Verified in
  `out/dossier.json` (build output kept in `out/`).
- Dashboard renders verified by eye from headless-Chromium screenshots: board (all 8
  columns visible, implied value included), detail (model breakdown grid + formula + farm
  steps), watchlist-only filter (40 of 197), live-token view (24 rows, mcap/TVL ratios),
  model view (all five steps + candidate rule + farm-plan note).
- Kit check (`node cli/makefun.mjs check --kit <kit> --repo . --worktree`): **4 passed**
  (competition_open, snapshot size caps, license_osi MIT, entrypoint node22), **1 failed —
  transcripts_present only** (no transcripts were given; they are bundled at submit),
  15 skipped (transcript gate, no sessions to read), 5 checked at submission
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot).

## Remaining steps (parent's — no accounts, logins, submissions, repo creation or push done here)

1. **Create the repo** — new public GitHub repo under `pratikeyyy` (created after
   2026-11-14T10:00:00Z, which the creation-time check requires), e.g. `token-radar`.
2. **Push** — push this whole directory (including `out/`) to it. Note: the kit's
   `repo_owner` check needs the repo under his GitHub login, or a `.makefun/owner.json`
   claim file naming one of his account's wallets.
3. **Bundle transcripts** — from the top-level agent once all builders are done:
   `node <kit>/cli/makefun.mjs bundle --repo <repo> --system-prompt <file> --effort <level>
   --out transcripts.tar.gz --redact "Pratik Kumar"` (redact personal details; never redact
   code, files, commands, tool output or reasoning).
4. **Re-run the kit check** with the commit + transcripts:
   `node <kit>/cli/makefun.mjs check --kit <kit> --repo <repo> --commit <sha>
   --transcripts transcripts.tar.gz` — expect 14+ passed, 0 failed (the racing entry's
   check passed 14/14 on the same pattern).
5. **Submit** — `makefun submit` (or the site's submit flow) with the commit sha and the
   transcript bundle, **before Sun 14 Dec 2026 10:00 UTC (15:30 IST)**. Needs his make.fun
   API key/keypair or a browser sign-in — the same blocker as the racing/Tiny/Nonogram
   submits. No fee is charged to submit.

## Notes / caveats

- The board's 197 rows are fewer than the 289 rankable under the starter's loose filter
  because wrapped/staked/bridged/exchange products are excluded by design — that is the
  entry's core improvement, stated in the dashboard's model view.
- 20 protocols pass the strict filter but are not on the watchlist (the snapshot's
  watchlist used `parentProtocol`, which is not one of the ten snapshot fields); they are
  ranked as early rows, which the gate allows.
- `out/` is the verified build output from the run above; re-running `main.ts` after any
  change regenerates it (screenshots must be re-taken first if the dashboard changes).
