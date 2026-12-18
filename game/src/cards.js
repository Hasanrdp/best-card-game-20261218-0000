// cards.js — the warung deck: four suits, named dishes, costs and special effects.
// Suit cycle (each suit "nendang" the next for +2 power on a stall):
//   Cabai > Daun > Koin > Kopi > Cabai

export const SUITS = {
  cabai: { name: 'Cabai', icon: '🌶', color: '#e33f2e', beats: 'daun' },
  daun:  { name: 'Daun',  icon: '🍃', color: '#2e9e5b', beats: 'koin' },
  koin:  { name: 'Koin',  icon: '🪙', color: '#d99a16', beats: 'kopi' },
  kopi:  { name: 'Kopi',  icon: '☕', color: '#8a5a33', beats: 'cabai' },
};

// [suit, value, cost, dish name, effect, flavour]
const MENU = [
  ['cabai', 2, 0, 'Sambal Terasi', '', 'Sedikit saja sudah keringetan.'],
  ['cabai', 3, 1, 'Ayam Geprek', '', 'Digeprek di depan mata.'],
  ['cabai', 4, 1, 'Seblak Ceker', '', 'Kuahnya nendang balik.'],
  ['cabai', 5, 2, 'Mie Setan', '', 'Level pedasnya tidak sopan.'],
  ['cabai', 6, 2, 'Sate Taichan', '', 'Tanpa kecap, full sambal.'],
  ['cabai', 7, 2, 'Sambal Korek', 'burn', 'Bakar 3 power lawan di lapak ini.'],
  ['cabai', 8, 3, 'Rica-Rica Bebek', '', 'Pedasnya naik pelan-pelan.'],
  ['cabai', 9, 3, 'Raja Sate Madura', '', 'Asapnya sampai ujung gang.'],
  ['daun', 2, 0, 'Lalapan Segar', '', 'Timun, kemangi, dan keberanian.'],
  ['daun', 3, 1, 'Pecel Madiun', '', 'Bumbu kacangnya juara.'],
  ['daun', 4, 1, 'Daun Pembungkus', 'heal', 'Pulihkan 4 nyawa. Wangi pisang.'],
  ['daun', 5, 1, 'Nasi Liwet', '', 'Dibungkus daun, dibuka rebutan.'],
  ['daun', 6, 2, 'Gado-Gado Siram', '', 'Sayur naik kelas.'],
  ['daun', 7, 2, 'Urap Kelapa Muda', '', 'Segar sampai ke tulang.'],
  ['daun', 8, 3, 'Botok Teri Pete', '', 'Aromanya mengumumkan kedatangan.'],
  ['daun', 9, 3, 'Ratu Pecel Lele', '', 'Sambalnya legenda kampung.'],
  ['koin', 2, 0, 'Gorengan Seribuan', '', 'Bakwan, tahu, tempe: gas.'],
  ['koin', 3, 0, 'Koin Kembalian', 'coins', 'Dapat 3 koin. "Kembaliannya permen ya."'],
  ['koin', 4, 1, 'Cilok Bumbu Kacang', '', 'Kenyalnya pas, harganya pas.'],
  ['koin', 5, 1, 'Martabak Mini', '', 'Manisnya tidak pelit.'],
  ['koin', 6, 2, 'Nasi Kucing Angkringan', '', 'Porsi kecil, cerita besar.'],
  ['koin', 7, 2, 'Sate Usus Angkringan', '', 'Dibakar ulang, makin gurih.'],
  ['koin', 8, 3, 'Paket Hemat Keluarga', '', 'Satu bungkus untuk semua.'],
  ['koin', 9, 3, 'Juragan Kontrakan', '', 'Bayar kos tepat waktu, sekali ini.'],
  ['kopi', 2, 0, 'Kopi Sachet', '', 'Disobek pakai gigi, tentu saja.'],
  ['kopi', 3, 1, 'Es Teh Jumbo', '', 'Gelasnya lebih besar dari masalahmu.'],
  ['kopi', 4, 1, 'Wedang Jahe', '', 'Hangatnya sampai ke hati.'],
  ['kopi', 5, 1, 'Kopi Joss', 'draw', 'Arang membara. Tarik 2 kartu.'],
  ['kopi', 6, 2, 'Kopi Tubruk', '', 'Ampasnya ikut diminum.'],
  ['kopi', 7, 2, 'Es Campur Pelangi', '', 'Warnanya meriah, rasanya damai.'],
  ['kopi', 8, 3, 'Bajigur Keliling', '', 'Loncengnya terdengar dari jauh.'],
  ['kopi', 9, 3, 'Sultan Kopi Luwak', '', 'Harga secangkir = seminggu jajan.'],
];

let nextId = 1;
export function makeCard([suit, value, cost, name, effect, flavour]) {
  return { id: nextId++, suit, value, cost, name, effect, flavour };
}

export function buildDeck(rng) {
  const deck = MENU.map(makeCard);
  // a second copy of the cheap staples keeps early turns moving
  for (const row of MENU) if (row[2] === 0) deck.push(makeCard(row));
  return shuffle(deck, rng);
}

export function shuffle(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Reward draft between rounds: three dishes, one of them always spicy.
export function draftChoices(rng) {
  const pool = [...MENU];
  const picks = [];
  while (picks.length < 3) {
    const row = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    picks.push(makeCard(row));
  }
  return picks;
}

export const STALLS = [
  { name: 'Lapak Kopi Tubruk', icon: '☕', bonus: 2, hue: '#8a5a33' },
  { name: 'Lapak Sate Madura', icon: '🍢', bonus: 3, hue: '#c1442e' },
  { name: 'Lapak Es Campur', icon: '🍧', bonus: 2, hue: '#2e7fa8' },
];
