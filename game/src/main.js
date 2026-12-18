// main.js — Pasar Malam: Duel Kartu Warung. You vs Bu Warung Sari across three
// stalls (lapak). Play a dish card onto a stall; suit cycle gives +2 ("Nendang!"),
// matching your last value gives +3 ("Tambah!"), landing exactly on 21 is "PAS!",
// spilling past 21 halves the stall ("Tumpah!"). Win a stall, the loser takes the
// difference as damage. Between rounds, draft one new dish into your deck.

import { SUITS, STALLS, buildDeck, draftChoices, shuffle } from './cards.js';
import { cardPower, chooseMove, intentLine } from './ai.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || (shot ? 7 : Math.floor(Math.random() * 1e9));
function rng() { // mulberry32, seeded so screenshots and replays are deterministic
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const state = {
  screen: 'title', spice: 2, round: 1, turn: 1, selected: null, busy: false,
  passes: 0, you: null, bu: null, stalls: [], stats: null,
};

function fighter(life) {
  return { life, maxLife: life, coins: 4, hand: [], deck: [], discard: [], score: 0 };
}
function emptyStalls() {
  return STALLS.map(() => ({ you: [], bu: [], power: { you: 0, bu: 0 } }));
}

function newMatch(spice) {
  state.spice = spice;
  state.round = 1; state.turn = 1; state.passes = 0; state.selected = null; state.busy = false;
  state.you = fighter(30);
  state.bu = fighter([0, 26, 30, 34][spice]);
  state.you.deck = buildDeck(rng);
  state.bu.deck = buildDeck(rng);
  state.stats = { pas: 0, biggestHit: 0, played: 0, stallsWon: 0 };
  startRound(true);
  state.screen = 'playing';
  hideOverlay();
  banner('Babak 1 — rebut lapak dari Bu Sari!');
  renderAll();
}

function drawCards(who, n) {
  const f = state[who];
  for (let i = 0; i < n; i++) {
    if (!f.deck.length) { f.deck = shuffle(f.discard.splice(0), rng); }
    if (f.deck.length) f.hand.push(f.deck.pop());
  }
}

function startRound(first = false) {
  state.stalls = emptyStalls();
  state.passes = 0; state.turn = 1; state.selected = null;
  for (const who of ['you', 'bu']) {
    const f = state[who];
    f.discard.push(...f.hand.splice(0));
    if (!first) f.coins = Math.min(9, f.coins + 3);
    drawCards(who, 5);
  }
  $('intent').textContent = intentLine(state, state.spice);
}

// ---- playing a card -------------------------------------------------------
function playCard(who, card, stallIndex) {
  const f = state[who];
  const stall = state.stalls[stallIndex];
  f.hand = f.hand.filter((c) => c.id !== card.id);
  f.coins -= card.cost;
  const gained = cardPower(state, who, card, stallIndex);
  const bonus = gained - card.value;
  stall[who].push(card);
  stall.power[who] += gained;
  if (who === 'you') state.stats.played++;
  sfx.play(card.value);
  let note = `${who === 'you' ? 'Kamu' : 'Bu Sari'} main ${card.name} (${card.value})`;
  if (bonus >= 5) { note += ' — NENDANG + TAMBAH! 🔥'; sfx.combo(); }
  else if (bonus === 3) { note += ' — TAMBAH! +3'; sfx.combo(); }
  else if (bonus === 2) { note += ' — NENDANG! +2'; sfx.combo(); }
  applyEffect(who, card, stallIndex);
  if (stall.power[who] === 21) {
    f.score += 5; f.life = Math.min(f.maxLife, f.life + 3);
    if (who === 'you') state.stats.pas++;
    note = `PAS! ${card.name} pas 21 — skor +5, nyawa +3 🎉`;
    sfx.pas();
  } else if (stall.power[who] > 21) {
    stall.power[who] = Math.floor(stall.power[who] / 2);
    note = `TUMPAH! ${card.name} bikin lapak lewat 21 — power jadi ${stall.power[who]} 💦`;
    sfx.tumpah();
  }
  banner(note);
  state.passes = 0;
  renderAll();
}

function applyEffect(who, card, stallIndex) {
  const f = state[who];
  const foe = state[who === 'you' ? 'bu' : 'you'];
  if (card.effect === 'burn') {
    const stall = state.stalls[stallIndex];
    const foeSide = who === 'you' ? 'bu' : 'you';
    stall.power[foeSide] = Math.max(0, stall.power[foeSide] - 3);
  } else if (card.effect === 'heal') f.life = Math.min(f.maxLife, f.life + 4);
  else if (card.effect === 'coins') { f.coins = Math.min(9, f.coins + 3); sfx.coin(); }
  else if (card.effect === 'draw') { drawCards(who, 2); sfx.draw(); }
  void foe;
}

function afterYourMove() {
  state.selected = null;
  renderAll();
  if (roundOver()) return resolveRound();
  state.busy = true;
  $('btn-pass').disabled = true;
  setTimeout(buTurn, shot ? 0 : 700);
}

function buTurn() {
  state.busy = false;
  $('btn-pass').disabled = false;
  if (state.screen !== 'playing') return;
  const move = chooseMove(state, state.spice, rng);
  if (move) playCard('bu', move.card, move.stall);
  else { state.passes++; banner('Bu Sari lewat. "Santai dulu…"'); }
  state.turn++;
  $('intent').textContent = intentLine(state, state.spice);
  if (state.you.hand.length === 0 && state.bu.hand.length === 0) state.passes = 2;
  renderAll();
  if (roundOver()) resolveRound();
}

function roundOver() {
  return state.passes >= 2 || (state.you.hand.length === 0 && state.bu.hand.length === 0);
}

function resolveRound() {
  const lines = [];
  state.stalls.forEach((stall, i) => {
    const diff = stall.power.you - stall.power.bu;
    if (diff > 0) {
      const dmg = Math.min(12, diff);
      state.bu.life -= dmg;
      state.you.score += STALLS[i].bonus + diff;
      state.you.coins = Math.min(9, state.you.coins + STALLS[i].bonus);
      state.stats.stallsWon++;
      state.stats.biggestHit = Math.max(state.stats.biggestHit, dmg);
      lines.push(`${STALLS[i].name} milikmu! Bu Sari kena ${dmg} 💥`);
    } else if (diff < 0) {
      const dmg = Math.min(12, -diff);
      state.you.life -= dmg;
      state.bu.score += STALLS[i].bonus - diff;
      state.bu.coins = Math.min(9, state.bu.coins + STALLS[i].bonus);
      lines.push(`${STALLS[i].name} direbut Bu Sari! Kamu kena ${dmg} 💥`);
    } else lines.push(`${STALLS[i].name} seri ${stall.power.you}–${stall.power.bu}.`);
  });
  banner(lines.join('  '));
  if (state.bu.life > 0 && state.you.life > 0) sfx.hurt();
  renderAll();
  if (state.bu.life <= 0 || state.you.life <= 0) {
    setTimeout(() => showEnd(state.bu.life <= 0 && state.you.life > 0), shot ? 0 : 900);
  } else {
    setTimeout(showDraft, shot ? 0 : 1400);
  }
}

// ---- rendering ------------------------------------------------------------
function cardEl(card, index) {
  const suit = SUITS[card.suit];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'card' + (state.selected === card.id ? ' selected' : '')
    + (card.cost > state.you.coins ? ' unaffordable' : '');
  el.style.setProperty('--suit', suit.color);
  el.style.animationDelay = `${index * 0.06}s`;
  el.innerHTML = `<span class="cost" title="Biaya koin">${card.cost}</span>
    <span class="band"><span class="v">${card.value}</span><span>${suit.name}</span><span class="s">${suit.icon}</span></span>
    <span class="art">${suit.icon}</span>
    <span class="name">${card.name}</span>
    <span class="flavour">${card.flavour}</span>
    <span class="key">${index + 1}</span>`;
  el.addEventListener('click', () => {
    if (state.screen !== 'playing' || state.busy) return;
    state.selected = state.selected === card.id ? null : card.id;
    renderAll();
  });
  return el;
}

function miniEl(card, side) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'mini' + (side === 'bu' ? ' bu' : '');
  el.style.setProperty('--suit', suit.color);
  el.title = `${card.name} — ${suit.name} ${card.value}`;
  el.innerHTML = `<span class="v">${card.value}</span><span class="s">${suit.icon}</span>`;
  return el;
}

function renderStalls() {
  const wrap = $('stalls');
  wrap.innerHTML = '';
  state.stalls.forEach((stall, i) => {
    const el = document.createElement('div');
    el.className = 'stall' + (state.selected ? ' targetable' : '');
    el.style.setProperty('--awning', STALLS[i].hue);
    el.innerHTML = `<div class="stall-head"><span>${STALLS[i].icon} ${STALLS[i].name}</span>
        <span class="stall-bonus">menang: +${STALLS[i].bonus} 🪙</span></div>
      <div class="stall-power"><span class="p-bu">Bu Sari ${stall.power.bu}</span>
        <span class="p-mid">pas 21 = PAS! · lewat = TUMPAH</span>
        <span class="p-you">Kamu ${stall.power.you}</span></div>
      <div class="stall-cards"><div class="stall-row bu-row"></div><div class="stall-row you-row"></div></div>`;
    stall.bu.forEach((c) => el.querySelector('.bu-row').appendChild(miniEl(c, 'bu')));
    stall.you.forEach((c) => el.querySelector('.you-row').appendChild(miniEl(c, 'you')));
    el.addEventListener('click', () => tryPlay(i));
    wrap.appendChild(el);
  });
}

function renderFighters() {
  for (const who of ['you', 'bu']) {
    const f = state[who];
    $(`${who}-life-fill`).style.width = `${Math.max(0, (f.life / f.maxLife) * 100)}%`;
    $(`${who}-life-text`).textContent = `${Math.max(0, f.life)} ❤`;
    $(`${who}-coins`).textContent = `🪙 ${f.coins}`;
    $(`${who}-score`).textContent = `Skor ${f.score}`;
  }
  const buHand = $('bu-hand');
  buHand.innerHTML = '';
  state.bu.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '🏮';
    buHand.appendChild(back);
  });
  $('round-tag').textContent = `Babak ${state.round} · Giliran ${state.turn} · Dek ${state.you.deck.length}`;
}

function renderHand() {
  const wrap = $('your-hand');
  wrap.innerHTML = '';
  state.you.hand.forEach((card, i) => wrap.appendChild(cardEl(card, i)));
}

function renderAll() { renderFighters(); renderStalls(); renderHand(); }

function banner(text) {
  const el = $('banner');
  el.textContent = text;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
  $('status').textContent = text;
}

// ---- overlays -------------------------------------------------------------
function showOverlay(html) {
  $('overlay-card').innerHTML = html;
  $('overlay').hidden = false;
}
function hideOverlay() { $('overlay').hidden = true; }

function cycleHtml() {
  return `<div class="cycle">
    <span>🌶 Cabai nendang 🍃 Daun</span><span>🍃 Daun nendang 🪙 Koin</span>
    <span>🪙 Koin nendang ☕ Kopi</span><span>☕ Kopi nendang 🌶 Cabai</span></div>`;
}

function showTitle() {
  state.screen = 'title';
  showOverlay(`<div class="fan">🌶 🍃 🪙 ☕</div>
    <h1>PASAR MALAM</h1><h2>DUEL KARTU WARUNG vs BU SARI, RATU SAMBAL</h2>
    <p>Rebut <b>3 lapak</b> dengan kartu hidangan. Suit yang nendang suit lawan di lapak: <b>+2</b>.
    Nilai sama dengan kartumu sebelumnya: <b>TAMBAH +3</b>. Total pas <b>21 = PAS!</b> (skor +5, nyawa +3),
    lewat 21 = <b>TUMPAH!</b> power jadi separuh. Menang lapak, lawan kena selisihnya.
    Di antara babak, pilih 1 dari 3 hidangan baru untuk dekmu. Bu Sari selalu membocorkan niatnya — manfaatkan!</p>
    ${cycleHtml()}
    <p>Pilih level pedas:</p>
    <button class="big-btn alt" data-spice="1">🌶 Santai</button>
    <button class="big-btn" data-spice="2">🌶🌶 Pedas</button>
    <button class="big-btn" data-spice="3">🌶🌶🌶 Neraka</button>
    <p style="margin-top:10px;font-size:13.5px">Mouse: klik kartu → klik lapak. Keyboard: 1–7 pilih kartu, Q/W/E pilih lapak, Space lewat.</p>`);
  document.querySelectorAll('[data-spice]').forEach((b) =>
    b.addEventListener('click', () => newMatch(Number(b.dataset.spice))));
}

function showHelp() {
  const back = state.screen;
  showOverlay(`<h1 style="font-size:36px">CARA MAIN</h1>
    <p style="text-align:left">1. Tiap babak kamu dan Bu Sari pegang 5 kartu, rebut 3 lapak.<br>
    2. Mainkan kartu ke lapak (bayar biaya 🪙 di pojok kartu) atau lewat. Dua kali lewat beruntun = babak selesai.<br>
    3. <b>Nendang +2</b> kalau suit kartumu mengalahkan kartu teratas lawan di lapak itu.<br>
    4. <b>TAMBAH +3</b> kalau nilainya sama dengan kartumu sebelumnya di lapak itu.<br>
    5. Total tepat <b>21 = PAS!</b> skor +5 dan nyawa +3. Lewat 21 = <b>TUMPAH!</b>, power lapak jadi separuh.<br>
    6. Kartu spesial: Sambal Korek membakar power lawan, Kopi Joss tarik 2 kartu,
    Koin Kembalian dapat 3 koin, Daun Pembungkus pulihkan nyawa.<br>
    7. Menang lapak: lawan kena damage sebesar selisih power (maks 12) dan kamu dapat koin bonus lapak.<br>
    8. Setelah babak, draft 1 dari 3 hidangan. Habiskan nyawa Bu Sari sebelum nyawamu habis!</p>
    ${cycleHtml()}
    <button class="big-btn" id="btn-close-help">Kembali</button>`);
  $('btn-close-help').addEventListener('click', () => {
    if (back === 'title') showTitle(); else hideOverlay();
  });
}

function showDraft() {
  state.screen = 'draft';
  const picks = draftChoices(rng);
  showOverlay(`<h1 style="font-size:38px">BABAK ${state.round} SELESAI</h1>
    <h2>Bu Sari menawarkan menu baru — pilih 1 hidangan untuk dekmu</h2>
    <div class="draft-row"></div>
    <p>Kartu pilihan masuk ke dek dan bisa muncul di babak berikutnya.</p>`);
  const row = document.querySelector('.draft-row');
  picks.forEach((card, i) => {
    const el = cardEl(card, i);
    el.classList.remove('unaffordable');
    el.addEventListener('click', () => {
      state.you.deck.push(card);
      state.round++;
      state.screen = 'playing';
      hideOverlay();
      startRound();
      banner(`Babak ${state.round} — ${card.name} masuk dekmu!`);
      renderAll();
    });
    row.appendChild(el);
  });
}

function showEnd(won) {
  state.screen = won ? 'win' : 'loss';
  if (won) { sfx.win(); coinRain(); } else sfx.lose();
  showOverlay(`<div class="fan">${won ? '🏆 🪙 🎉' : '🌧 🍜 💤'}</div>
    <h1>${won ? 'KAMU MENANG!' : 'KAMU KALAH'}</h1>
    <h2>${won ? 'Bu Sari menyerahkan lapak terakhir: "Besok buka cabang ya, Nak."'
              : 'Bu Sari menang lagi. "Pulang dulu, besok coba lagi — sambalnya gratis."'}</h2>
    <div class="stats">
      <span><b>${state.you.score}</b>skormu</span>
      <span><b>${state.bu.score}</b>skor Bu Sari</span>
      <span><b>${state.round}</b>babak</span>
      <span><b>${state.stats.pas}×</b>PAS! 21</span>
      <span><b>${state.stats.biggestHit}</b>damage terbesar</span>
      <span><b>${state.stats.stallsWon}</b>lapak dimenangkan</span>
    </div>
    <button class="big-btn" id="btn-again">↺ Duel Lagi</button>
    <button class="big-btn alt" id="btn-menu">Menu Utama</button>`);
  $('btn-again').addEventListener('click', () => newMatch(state.spice));
  $('btn-menu').addEventListener('click', showTitle);
}

function coinRain() {
  for (let i = 0; i < 36; i++) {
    const el = document.createElement('div');
    el.className = 'coin-rain';
    el.textContent = ['🪙', '🎉', '🏮', '🌶'][i % 4];
    el.style.left = `${rng() * 96}vw`;
    el.style.animationDuration = `${1.6 + rng() * 1.8}s`;
    el.style.animationDelay = `${rng() * 0.7}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }
}

// ---- input ----------------------------------------------------------------
function tryPlay(stallIndex) {
  if (state.screen !== 'playing' || state.busy || !state.selected) return;
  const card = state.you.hand.find((c) => c.id === state.selected);
  if (!card) return;
  if (card.cost > state.you.coins) { banner(`Koin kurang! ${card.name} butuh ${card.cost} 🪙`); return; }
  playCard('you', card, stallIndex);
  afterYourMove();
}

$('btn-pass').addEventListener('click', () => {
  if (state.screen !== 'playing' || state.busy) return;
  state.passes++;
  banner('Kamu lewat. Bu Sari mengangkat alis…');
  afterYourMove();
});
$('btn-help').addEventListener('click', showHelp);
$('btn-restart').addEventListener('click', () => newMatch(state.spice));
$('btn-sound').addEventListener('click', (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? '🔇 Senyap' : '🔊 Suara';
});
document.addEventListener('keydown', (e) => {
  if (state.screen !== 'playing' || state.busy) return;
  const n = Number(e.key);
  if (n >= 1 && n <= state.you.hand.length) {
    state.selected = state.you.hand[n - 1].id;
    renderAll();
  } else if (e.key === ' ') { e.preventDefault(); $('btn-pass').click(); }
  else {
    const stall = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
    if (stall !== undefined) tryPlay(stall);
  }
});

// ---- boot + screenshot staging ---------------------------------------------
function stageShot(kind) {
  newMatch(2);
  const pool = buildDeck(rng);
  const take = (name) => pool.splice(pool.findIndex((c) => c.name === name), 1)[0];
  if (kind === 'title') { showTitle(); renderAll(); return; }
  // A lively mid-round table: contested stalls, a combo brewing, readable hands.
  state.round = 3; state.turn = 4;
  state.you.life = 24; state.bu.life = 19;
  state.you.coins = 5; state.bu.coins = 4;
  state.you.score = 37; state.bu.score = 29;
  const put = (who, name, stall, power) => {
    const card = take(name);
    state.stalls[stall][who].push(card);
    state.stalls[stall].power[who] = power;
  };
  put('bu', 'Kopi Tubruk', 0, 6); put('you', 'Koin Kembalian', 0, 5); put('you', 'Martabak Mini', 0, 13);
  put('bu', 'Sate Taichan', 1, 9); put('you', 'Kopi Joss', 1, 7); put('bu', 'Ayam Geprek', 1, 14);
  put('you', 'Nasi Liwet', 2, 8); put('bu', 'Gado-Gado Siram', 2, 8);
  state.you.hand = [take('Sambal Korek'), take('Raja Sate Madura'), take('Daun Pembungkus'),
    take('Es Campur Pelangi'), take('Cilok Bumbu Kacang')];
  state.bu.hand = [take('Mie Setan'), take('Botok Teri Pete'), take('Sultan Kopi Luwak'), take('Seblak Ceker')];
  state.selected = state.you.hand[0].id;
  $('intent').textContent = intentLine(state, state.spice);
  banner('TAMBAH! Martabak Mini +3 — Lapak Kopi milikmu sementara 🔥');
  if (kind === 'win') {
    state.bu.life = 0; state.you.score = 64; state.stats.pas = 2;
    state.stats.biggestHit = 11; state.stats.stallsWon = 9; state.round = 5;
    renderAll(); showEnd(true); return;
  }
  if (kind === 'loss') {
    state.you.life = 0; state.bu.score = 71; state.you.score = 43; state.stats.pas = 1;
    state.stats.biggestHit = 8; state.stats.stallsWon = 5; state.round = 6;
    renderAll(); showEnd(false); return;
  }
  renderAll();
}

if (shot) stageShot(shot);
else { newMatch(2); showTitle(); }
