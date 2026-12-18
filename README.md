# Pasar Malam — Duel Kartu Warung 🏮

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Hasanrdp/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Hasanrdp/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original Indonesian night-market card duel for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
You face **Bu Warung Sari, Ratu Sambal**, across three food stalls (*lapak*):
Kopi Tubruk, Sate Madura, and Es Campur. First to empty the other's life wins the market.

## How it plays

- **32 named dishes, 4 suits** — 🌶 Cabai, 🍃 Daun, 🪙 Koin, ☕ Kopi — each with a value,
  a coin cost, and flavour text ("Koin Kembalian: kembaliannya permen ya").
- **Suit cycle:** Cabai nendang Daun, Daun nendang Koin, Koin nendang Kopi, Kopi nendang Cabai.
  Playing a suit that beats the opponent's top card on a stall: **+2 power**.
- **TAMBAH! +3** when your card's value matches your previous card on that stall.
- **PAS!** Land a stall on exactly **21**: +5 score, +3 life. Spill past 21 — **TUMPAH!** —
  and the stall's power is halved.
- **Special dishes:** Sambal Korek burns 3 enemy power, Kopi Joss draws 2, Koin Kembalian
  grants 3 coins, Daun Pembungkus heals 4.
- Win a stall and the loser takes the power difference as damage (max 12); the stall
  also pays its coin bonus. Between rounds you **draft 1 of 3** new dishes into your deck.
- **Bu Sari telegraphs her intent** every turn ("Bu Sari mengincar Lapak Sate Madura —
  di tangannya ada kartu Cabai besar 🌶"), so every hand is a counter-play decision.
  Three spice levels: 🌶 Santai, 🌶🌶 Pedas, 🌶🌶🌶 Neraka.
- Mouse (click card → click stall) or keyboard (1–7 select, Q/W/E stall, Space pass).
  Synthesised WebAudio gamelan plucks, sizzles and coin rain — no audio files, no network.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in dossier
```

Static files only under `game/` (`index.html`, `style.css`, `src/cards.js`,
`src/ai.js`, `src/audio.js`, `src/main.js`); `main.ts` copies `game/` and
`screenshots/` to the output and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`. Deterministic with `?seed=`; screenshot staging via
`?shot=table|title|win|loss`. MIT licensed.
