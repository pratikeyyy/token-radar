# Token Radar — the next token launches, ranked

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/pratikeyyy/token-radar/rank.svg)](https://make.fun/c/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/pratikeyyy/token-radar/reward.svg)](https://make.fun/c/token-radar-01)

An entry for make.fun's `token-radar-01` bounty ($100, 50 paid places, ends Sun 14 Dec 2026
10:00 UTC / 15:30 IST).

## What it is

One sealed snapshot (758 DeFiLlama protocols, as of 2026-11-14) in, one ranked board out:
**197 pre-token protocols that could still launch a token of their own**, each scored by one
function and each carrying a six-step farm plan. The dashboard renders the board with search,
category/chain/TVL filters, a watchlist-only toggle and sorting; selecting a row shows how its
implied value is scored and how to farm it. A Live tokens view shows the 24 largest protocols
that already have a token, by market cap, as the scale the implied values are scored against.

## The model (radar-2)

```
implied = TVL × 0.30 × growth × maturity × chains × category
```

- **Base** — TVL × 0.30.
- **Growth** — the 7-day TVL change, clamped to −60%…+120%, times 0.6.
- **Maturity** — an inverted U over age: 0.70 at launch, rising to 1.00 by day 90, holding 1.00
  to day 1095, then fading toward 0.85 (a protocol that has gone three years without a token
  is less likely to launch one). Unknown age: 0.85.
- **Chains** — 1 + 0.02 per extra chain, capped at 1.20.
- **Category** — 1.10 for Dexs, Lending, Derivatives, CDP and Perpetuals; 1.05 for RWA,
  Stablecoins, Risk Curators and Onchain Capital Allocators; 1.00 otherwise.

## What counts as a candidate

A protocol counts only when it has no token (no market cap, no CoinGecko id, no symbol) and is
not a wrapped, staked, restaked or bridged product, an exchange product, a versioned pool, or a
CEX. That is the snapshot's own watchlist rule, applied to the whole board: the starter's
model ranked by TVL alone and put WBTC, Binance staked ETH and Coinbase Bridge on top —
products that will never launch a token of their own. This board's top rows are real launch
candidates: Steakhouse Financial ($1.03B implied), Sentora Curator ($934M), Gauntlet ($617M),
Veda ($562M), USDD ($356M). The watchlist is the floor, never the ceiling: all 40 of its
protocols are covered, and the board adds 157 more below the floor.

## The farm plan

Six steps per row, derived from the protocol's own record (category, chains, TVL, age): a
fresh wallet, one qualifying position sized to the protocol's TVL ($50–$250), one qualifying
action a week, a 30–60 day hold, a check of the protocol's own points page before withdrawing,
and a farm log. No step asks for a fee to claim, and no step promises a token will launch.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

Node 22, standard library only. It writes `out/board.json` (the ranked board),
`out/data.js` (the dashboard's data), copies `dashboard/` and `screenshots/`, and writes
`out/dossier.json` (the judge's summary, via the vendored `vendor/makefun-board.ts`).

## Verified (3 Dec 2026)

- Board: 197 rows (40 watchlist + 157 early), implied value strictly decreasing from
  $1,027,304,338 to $1,326,816, every farm plan 6 steps of 20–600 characters.
- Dossier: `makefun/dossier/v1`, 573,302 bytes, text 22,361 bytes (whole dashboard source
  fits), 3 JPEG screenshots (1440×900, 127–143 KB each) — board, detail, watchlist-only.
- Kit check (`check --worktree`): 4 passed (competition open, intake size caps, MIT licence,
  node22 entrypoint), 1 failed only for missing transcripts (bundled at submit), 5 repo items
  checked at submission (repo creation + push are the remaining steps).

## Files

- `main.ts` — the entrypoint (reads the snapshot, writes board + data.js + dossier).
- `lib/model.ts` — the ranking model, the farm plans, the gate.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied unchanged from the kit.
- `dashboard/` — `index.html`, `app.css`, `app.js` (static, no framework, no network).
- `screenshots/` — `1-board.jpg`, `2-detail.jpg`, `3-filtered.jpg` (real headless-Chromium
  renders of the dashboard, 1440×900).
- `out/` — the verified build output from the run above (board, data.js, dossier, copies).
