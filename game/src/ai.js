// ai.js — Bu Warung Sari's brain. She reads the three stalls, hunts the exact-21
// "PAS!", avoids spilling over 21 ("Tumpah!"), and telegraphs her intent so the
// player can counter her. Difficulty scales how far ahead she looks.

import { SUITS } from './cards.js';

// Power a card would add on a stall for `side`, mirroring the rules in main.js.
export function cardPower(state, side, card, stallIndex) {
  const stall = state.stalls[stallIndex];
  const mine = stall[side];
  const theirs = stall[side === 'you' ? 'bu' : 'you'];
  let power = card.value;
  const topTheirs = theirs[theirs.length - 1];
  if (topTheirs && SUITS[card.suit].beats === topTheirs.suit) power += 2; // Nendang!
  const topMine = mine[mine.length - 1];
  if (topMine && topMine.value === card.value) power += 3; // Tambah!
  return power;
}

export function stallPower(state, side, stallIndex) {
  return state.stalls[stallIndex].power[side];
}

// Score one candidate move for Bu Sari. Higher is better for her.
function scoreMove(state, card, stallIndex, spice) {
  const after = stallPower(state, 'bu', stallIndex) + cardPower(state, 'bu', card, stallIndex);
  const yours = stallPower(state, 'you', stallIndex);
  let score = card.value * 2 - card.cost;
  if (after === 21) score += 40;                    // PAS! exact total
  if (after > 21) score -= 26 + (after - 21) * 2;   // Tumpah! power halves
  if (after > yours && yours > 0) score += 9;       // stealing a contested stall
  if (card.effect === 'burn' && yours >= 6) score += 8;
  if (card.effect === 'heal' && state.bu.life <= 14) score += 10;
  if (card.effect === 'coins' && state.bu.coins <= 2) score += 6;
  if (card.effect === 'draw' && state.bu.hand.length <= 3) score += 6;
  // On Pedas/Neraka she also denies your exact-21: block stalls where you sit at 18-20.
  if (spice >= 2 && yours >= 18 && yours <= 20) score += 7;
  return score;
}

// Returns { card, stall } or null to pass. `spice`: 1 Santai, 2 Pedas, 3 Neraka.
export function chooseMove(state, spice, rng) {
  const affordable = state.bu.hand.filter((c) => c.cost <= state.bu.coins);
  if (!affordable.length) return null;
  let best = null;
  for (const card of affordable) {
    for (let s = 0; s < 3; s++) {
      let score = scoreMove(state, card, s, spice);
      if (spice === 1) score += rng() * 14;        // Santai: cheerfully sloppy
      else if (spice === 2) score += rng() * 4;
      if (!best || score > best.score) best = { card, stall: s, score };
    }
  }
  // She passes when every move spills or wastes a big card on an empty stall late.
  if (best.score < -8) return null;
  return best;
}

// The telegraphed intent shown to the player before her turn.
export function intentLine(state, spice) {
  const big = [...state.bu.hand].sort((a, b) => b.value - a.value)[0];
  if (!big) return 'Bu Sari menatap lapak kosong… tangannya kosong.';
  const suit = SUITS[big.suit];
  const target = state.stalls
    .map((st, i) => ({ i, gap: st.power.you - st.power.bu }))
    .sort((a, b) => b.gap - a.gap)[0];
  const stallName = ['Kopi Tubruk', 'Sate Madura', 'Es Campur'][target.i];
  const lines = [
    `Bu Sari mengincar Lapak ${stallName} — di tangannya ada kartu ${suit.name} besar ${suit.icon}`,
    `Bu Sari mengelap meja. Kartu ${suit.name} ${suit.icon} siap meluncur ke Lapak ${stallName}.`,
    `"Tambah sambalnya?" — Bu Sari memegang kartu ${suit.name} ${suit.icon}, matanya ke Lapak ${stallName}.`,
  ];
  return lines[(state.round + state.turn) % lines.length];
}
