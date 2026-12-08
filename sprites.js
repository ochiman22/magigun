'use strict';
// ドット絵の素材。すべて小さなキャンバスに1ピクセルずつ描いて作る。
window.ART = (() => {
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const OUT = '#1a1420';
const BASE = {k:OUT, s:'#f2c79f', S:'#cf9470', w:'#ffffff', l:'#3a3046', L:'#2a2236', g:'#ffcf4a', G:'#c98a12'};

function spr(rows, pal) {
  const W = Math.max(...rows.map(r => r.length)), c = mk(W, rows.length), g = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
  return c;
}
function flip(src) { const c = mk(src.width, src.height), g = c.getContext('2d'); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c; }
function tint(src, col) { const c = mk(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
function scale(src, n) { const c = mk(src.width * n, src.height * n), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, c.width, c.height); return c; }
// ベクターで描いてからアルファを二値化し、外側に1pxの縁取りを付ける
function pixelize(w, h, fn, outline = OUT) {
  const c = mk(w, h), g = c.getContext('2d'); fn(g);
  const d = g.getImageData(0, 0, w, h), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] >= 120 ? 255 : 0;
  if (outline) {
    const o = parseInt(outline.slice(1), 16), solid = i => a[i * 4 + 3] === 255, mark = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid(i)) continue; if ((x > 0 && solid(i - 1)) || (x < w - 1 && solid(i + 1)) || (y > 0 && solid(i - w)) || (y < h - 1 && solid(i + w))) mark.push(i); }
    for (const i of mark) { a[i * 4] = o >> 16; a[i * 4 + 1] = o >> 8 & 255; a[i * 4 + 2] = o & 255; a[i * 4 + 3] = 255; }
  }
  g.putImageData(d, 0, 0); return c;
}
const pad = (rows, W) => rows.map(r => r.padEnd(W, '.'));
// 歩き：左右の足を交互に1px持ち上げる
function stepRows(rows, side) {
  const W = rows[0].length, h = rows.length, out = rows.slice(), half = W / 2;
  for (const y of [h - 2, h - 1]) {
    const src = y + 1 < h ? rows[y + 1] : '.'.repeat(W);
    out[y] = side ? rows[y].slice(0, half) + src.slice(half) : src.slice(0, half) + rows[y].slice(half);
  }
  return out;
}

/* ---------- キャラクター（16×20、右向き） ---------- */
const CH = {
  mage: {pal:{a:'#d0402e', A:'#8e2420', h:'#5a3a22'}, rows:[
    '........kk', '.......kaAk', '......kaaAk', '......kaaAAk', '.....kaaaaAk', '....kaaaaaaAk', '..kkkggggggGkk', '.kaaaaaaaaaaaAk',
    '..kkhhssssshkk', '...khsskssksk', '...ksssssssSk', '....kSssssSk', '...kaakkkkaak', '..kaawaaaaaaAk', '..kaawagggaaAk', '.kaaaaaaaaaaaAk',
    '.kAAAAAAAAAAAAk', '..kkkkkkkkkkkk', '....kLLk.kLLk', '....kkkk.kkkk']},
  sage: {pal:{a:'#f1ead6', A:'#c2b48e', h:'#f5d36b', H:'#c99a2a', y:'#fff36b'}, rows:[
    '....yyyyyy', '...y......y', '....yyyyyy', '.....khhhhk', '....khhhhhHk', '...khhhhhhhHk', '...khssssssHk', '...khskssksHk',
    '...khssssssHk', '....kSssssSk', '...kkagggGakk', '..kaaaagaaaaAk', '..kaaaagaaaaAk', '.kaaaaagaaaaaAk', '.kaaaaagaaaaaAk', '.kaaaaaaaaaaaAk',
    '.kAAAAAAAAAAAAk', '..kkkkkkkkkkkk', '....kLLk.kLLk', '....kkkk.kkkk']},
  gunner: {pal:{a:'#3f8f5f', A:'#2a6342', h:'#2b3a2e', H:'#1c261e', b:'#6b4a2a', B:'#4a3220'}, rows:[
    '', '', '.....kkkkkk', '....khhhhhhk', '...khhhhhhhhk', '...khhghhhhhkkk', '...kHHHHHHHHHHHk', '...kssssssssk',
    '...ksskssksSk', '...ksssssssSk', '....kSssssSk', '...kkaakkaakk', '..kaaaaaaaaaAk', '..kaagaaaaaaAk', '..kaabbbbbbbAk', '..kaaaaaaaaaAk',
    '...kbbbbbbbbk', '...kbBk..kbBk', '...kLLk..kLLk', '...kkkk..kkkk']},
  knight: {pal:{a:'#c9d2dc', A:'#8a96a6', b:'#3d5a99', B:'#2a3f6e', r:'#ff5a36', R:'#b8321a'}, rows:[
    '........rr', '.......rRr', '......rRk', '.....kkaakk', '....kaaaaaAk', '...kaaaaaaaAk', '...kaakkkkkAk', '...kaaaaaaaAk',
    '...kAaaaaaAAk', '....kkAAAAkk', '..kaakbbbbkaak', '.kaaAkbbbbkAaak', '.kAAkbbgbbbkAAk', '..kkkbbgbbbkkk', '....kbbbbbBk', '....kaaaaaAk',
    '....kbbbbbBk', '...kaAk..kaAk', '...kLLk..kLLk', '...kkkk..kkkk']},
};
const chars = {};
for (const [k, d] of Object.entries(CH)) {
  const rows = pad(d.rows, 16), pal = {...BASE, ...d.pal};
  const fr = [rows, stepRows(rows, 0), rows, stepRows(rows, 1)].map(r => spr(r, pal));
  chars[k] = {R:fr, L:fr.map(flip), WR:fr.map(f => tint(f, '#ffffff')), WL:fr.map(f => tint(flip(f), '#ffffff'))};
}

/* ---------- 武器（右向き、左端が持ち手） ---------- */
const WROWS = {
  staff: ['...........kkk', '..........kqook', 'kkkkkkkkkkgooOok', 'kwwwwwwwwwgoOOok', 'kWWWWWWWWWgOOOk', 'kkkkkkkkkkkkkk'],
  rifle: ['....kkkkkkkkkkkkk', 'kkkkmmmmmmmmmmmmmk', 'kwwwmMMMMMMMMMMkkk', 'kWWwkkmmkkkk', 'kkkk.kmMk', '.....kkk'],
  sword: ['....k', '...kgk.kkkkkkkkkk', 'kkkkgkkbbbbbbbbbbbkk', 'kHHkgkkBBBBBBBBBBBk', 'kkkkgk.kkkkkkkkkk', '...kgk', '....k'],
};
const WPAL = {
  mage: [{o:'#ff8a3a', O:'#c44a12', q:'#ffd9a0', w:'#9a6a3a', W:'#6b4524', g:'#8a8a8a'}, {o:'#ff4a2a', O:'#a81e10', q:'#ffb08a', w:'#9a6a3a', W:'#6b4524', g:'#c9d2dc'}, {o:'#ff2a6a', O:'#8a0f3a', q:'#ff9ac0', w:'#4a2a5a', W:'#2a1834', g:'#ffcf4a'}, {o:'#ffd23f', O:'#ff6a00', q:'#ffffff', w:'#f0e0c0', W:'#c9a46a', g:'#ffcf4a'}],
  sage: [{o:'#fff36b', O:'#c9a512', q:'#fffbd0', w:'#9a6a3a', W:'#6b4524', g:'#8a8a8a'}, {o:'#7fe0ff', O:'#2a8ac9', q:'#e0f8ff', w:'#9a6a3a', W:'#6b4524', g:'#c9d2dc'}, {o:'#c8a0ff', O:'#6a3ac9', q:'#f0e6ff', w:'#e8e2f0', W:'#a89ab8', g:'#ffcf4a'}, {o:'#ffffff', O:'#ffcf4a', q:'#ffffff', w:'#ffcf4a', W:'#c98a12', g:'#ffffff'}],
  gunner: [{m:'#8a8f98', M:'#5a5e66', w:'#8a5a3a', W:'#5a3a22'}, {m:'#4f7fbf', M:'#2a4a7f', w:'#3a3a44', W:'#22222a'}, {m:'#8a4fd0', M:'#4a2a7f', w:'#2a2a33', W:'#18181f'}, {m:'#ffcf4a', M:'#c98a12', w:'#f2f2f2', W:'#b8b8c0'}],
  knight: [{b:'#d8dee6', B:'#8a96a6', g:'#8a6a3a', H:'#5a3a22'}, {b:'#a8d8ff', B:'#4f8fd0', g:'#c9d2dc', H:'#2a3f6e'}, {b:'#e0a8ff', B:'#8a3ad0', g:'#3a1a4a', H:'#1a1420'}, {b:'#fffbe0', B:'#ffcf4a', g:'#ffcf4a', H:'#f2f2f2'}],
};
const WKIND = {mage:'staff', sage:'staff', gunner:'rifle', knight:'sword'};
const weapons = {};
for (const [cls, tiers] of Object.entries(WPAL)) weapons[cls] = tiers.map(p => spr(WROWS[WKIND[cls]], {...BASE, ...p}));

/* ---------- モンスター ---------- */
const MPAL = {k:OUT, g:'#7ee06a', G:'#3f9a3a', w:'#e8ffe0', p:'#8a5ad0', P:'#4f2a8a', y:'#ffd23f', b:'#e8e2d0', B:'#a89f88', r:'#ff4a3a'};
const mobs = {
  slime: [spr(['....kkkkkk', '..kkggggggkk', '.kgwwgggggggk', '.kgwgggggggGk', 'kgggkgggkgggGk', 'kgggkgggkgggGk', 'kggggggggggGGk', 'kGggggggggGGGk', '.kGGGGGGGGGGk', '..kkkkkkkkkk'].map(r => '.' + r), MPAL),
          spr(['', '...kkkkkkkk', '.kkggggggggkk', 'kgwwgggggggggk', 'kggkggggkgggGk', 'kggkggggkgggGk', 'kGggggggggggGk', '.kGGGGGGGGGGGk', '..kkkkkkkkkkk'], MPAL)],
  bat: [spr(['kk............kk', 'kpk..........kpk', 'kppk..kkkk..kppk', '.kppkkppppkkppk', '..kppyppyppppk', '...kPpppppPk', '....kkPkkPkk'], MPAL),
        spr(['', '......kkkk', '....kkppppkk', '..kkppyppyppkk', '.kpppppppppppPk', 'kppk.kPpppk.kPpk', 'kpk...kkkk...kpk', 'kk............kk'], MPAL)],
  skel: [spr(['...kkkkk', '..kbbbbbk', '.kbbbbbbbk', '.kbkkbkkbk', '.kbbbbbbbk', '..kbkbkbk', '...kkkkk', '..kkbbbkk', '.kbkbbbkbk', '.kbkkbkkbk', '..k.kbk.k', '...kbbbk', '...kkbkk', '..kbk.kbk', '..kbk.kbk', '..kkk.kkk'], MPAL)],
};
mobs.skel.push(spr(stepRows(pad(['...kkkkk', '..kbbbbbk', '.kbbbbbbbk', '.kbkkbkkbk', '.kbbbbbbbk', '..kbkbkbk', '...kkkkk', '..kkbbbkk', '.kbkbbbkbk', '.kbkkbkkbk', '..k.kbk.k', '...kbbbk', '...kkbkk', '..kbk.kbk', '..kbk.kbk', '..kkk.kkk'], 10), 0), MPAL));
mobs.golem = [pixelize(26, 30, g => {
  g.fillStyle = '#7a766e'; g.fillRect(2, 10, 5, 13); g.fillRect(19, 10, 5, 13);
  g.fillStyle = '#9a958c'; g.fillRect(5, 7, 16, 16); g.fillStyle = '#b5b0a5'; g.fillRect(6, 8, 14, 3);
  g.fillStyle = '#8a857c'; g.fillRect(8, 1, 10, 7); g.fillStyle = '#ff9a3a'; g.fillRect(10, 3, 2, 2); g.fillRect(14, 3, 2, 2);
  g.fillStyle = '#6b675f'; g.fillRect(7, 23, 5, 6); g.fillRect(14, 23, 5, 6); g.fillStyle = '#5ff0ff'; g.fillRect(12, 13, 2, 2);
  g.fillStyle = '#7a766e'; g.fillRect(9, 17, 3, 2); g.fillRect(15, 12, 3, 2);
})];
function dragon(fl) {
  return pixelize(64, 44, g => {
    const wy = fl ? 4 : 14;
    g.fillStyle = '#7a1630';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32, 20); g.lineTo(32 + s * 30, wy); g.lineTo(32 + s * 26, 24); g.lineTo(32 + s * 12, 26); g.closePath(); g.fill(); }
    g.fillStyle = '#c2264b'; g.beginPath(); g.ellipse(30, 27, 15, 9, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(16, 28); g.lineTo(4, 34); g.lineTo(18, 31); g.fill();
    g.beginPath(); g.ellipse(46, 18, 8, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8506e'; g.beginPath(); g.ellipse(30, 30, 9, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f4efe6'; g.beginPath(); g.moveTo(42, 13); g.lineTo(40, 6); g.lineTo(45, 12); g.fill(); g.beginPath(); g.moveTo(47, 12); g.lineTo(48, 5); g.lineTo(50, 12); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(48, 16, 2, 2);
    g.fillStyle = '#7a1630'; g.fillRect(24, 34, 4, 6); g.fillRect(34, 34, 4, 6);
  });
}
mobs.dragon = [dragon(0), dragon(1)];
for (const k in mobs) mobs[k] = {R:mobs[k], L:mobs[k].map(flip), W:mobs[k].map(f => tint(f, '#ffffff'))};

/* ---------- 地形・物 ---------- */
const trees = [0, 1, 2].map(v => pixelize(30, 40, g => {
  g.fillStyle = '#6b4a2a'; g.fillRect(13, 26, 5, 13); g.fillStyle = '#8a6238'; g.fillRect(13, 26, 2, 13);
  if (v === 2) {
    for (let i = 0; i < 3; i++) { g.fillStyle = ['#2a6b34', '#357d3d', '#44934a'][i]; g.beginPath(); g.moveTo(15, 2 + i * 6); g.lineTo(28 - i * 2, 22 + i * 2); g.lineTo(2 + i * 2, 22 + i * 2); g.closePath(); g.fill(); }
    g.fillStyle = '#5aab58'; g.fillRect(12, 9, 3, 2); g.fillRect(9, 16, 4, 2);
  } else {
    const c = v ? ['#2f7d32', '#3f9442', '#58ad4f', '#7cc664'] : ['#3a7a2a', '#4f9a36', '#6cb84a', '#93d06a'];
    g.fillStyle = c[0]; g.beginPath(); g.arc(15, 17, 13, 0, 7); g.fill();
    g.fillStyle = c[1]; g.beginPath(); g.arc(13, 14, 10, 0, 7); g.fill(); g.beginPath(); g.arc(20, 19, 7, 0, 7); g.fill();
    g.fillStyle = c[2]; g.beginPath(); g.arc(11, 11, 6, 0, 7); g.fill();
    g.fillStyle = c[3]; g.fillRect(9, 8, 3, 2); g.fillRect(17, 14, 2, 2);
    g.fillStyle = 'rgba(0,0,0,.0)';
  }
}));
const rocks = [0, 1].map(v => pixelize(20, 14, g => {
  g.fillStyle = '#7d7a74'; g.beginPath(); g.ellipse(10, 8, v ? 8 : 9, 5, 0, 0, 7); g.fill();
  g.fillStyle = '#a19d95'; g.beginPath(); g.ellipse(8, 6, 5, 3, 0, 0, 7); g.fill();
  g.fillStyle = '#c9c4ba'; g.fillRect(6, 4, 3, 1); g.fillStyle = '#5f5c57'; g.fillRect(12, 10, 4, 1);
}));
function box(w, d, h, top, front, deco) {
  const c = mk(w + 2, d + h + 2), g = c.getContext('2d');
  g.fillStyle = OUT; g.fillRect(0, 0, w + 2, d + h + 2);
  g.fillStyle = top; g.fillRect(1, 1, w, d); g.fillStyle = front; g.fillRect(1, d + 1, w, h);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(1, 1, w, 1);
  g.fillStyle = OUT; g.fillRect(1, d + 1, w, 1);
  if (deco) deco(g, w, d, h);
  return c;
}
const boxes = {
  crate: box(10, 6, 9, '#d9a466', '#b07a42', (g, w, d, h) => { g.fillStyle = '#6b4524'; for (let i = 0; i < w; i++) { g.fillRect(1 + i, d + 2 + Math.round(i * (h - 2) / (w - 1)), 1, 1); g.fillRect(w - i, d + 2 + Math.round(i * (h - 2) / (w - 1)), 1, 1); } g.fillRect(1, 3, w, 1); }),
  barrel: box(8, 4, 10, '#a8744c', '#8a5a3a', (g, w, d, h) => { g.fillStyle = '#4a4a52'; g.fillRect(1, d + 3, w, 1); g.fillRect(1, d + h - 2, w, 1); g.fillStyle = '#b8845c'; g.fillRect(2, d + 2, 1, h - 2); }),
  tansu: box(14, 3, 16, '#a8744c', '#7a4a2a', (g, w, d, h) => { for (let i = 0; i < 3; i++) { g.fillStyle = '#a8744c'; g.fillRect(2, d + 3 + i * 5, w - 2, 4); g.fillStyle = '#ffcf4a'; g.fillRect(1 + w / 2, d + 4 + i * 5, 1, 1); } }),
  chest: box(11, 4, 7, '#c0783a', '#8a4e22', (g, w, d, h) => { g.fillStyle = '#ffcf4a'; g.fillRect(1, d + 3, w, 1); g.fillRect(5, d + 2, 3, 4); g.fillStyle = OUT; g.fillRect(6, d + 4, 1, 1); g.fillStyle = '#ffcf4a'; g.fillRect(1, 1, 1, d); g.fillRect(w, 1, 1, d); }),
};

/* ---------- 小物 ---------- */
const potion = spr(['...kk', '..kwwk', '...kk', '..kppk', '.kpPppk', 'kppwpppk', 'kppppppk', 'kpPPPPpk', '.kPPPPk', '..kkkk'], {k:OUT, w:'#fff', p:'#ff5a7a', P:'#c42a4a'});
const gem = [spr(['.k.', 'kck', 'kCk', '.k.'], {k:OUT, c:'#9ff8ff', C:'#3ac8e0'}), spr(['..k..', '.kck.', 'kcCCk', '.kCk.', '..k..'], {k:OUT, c:'#d8fbff', C:'#4fd8f0'})];
const armor = [null, ...['#b07a42', '#cfd6de', '#5ff0ff'].map((c, i) => spr(['kkkk.kkkk', 'kaakkkaak', 'kaaaaaaak', 'kaAaaaAak', '.kaaaaak.', '.kaaaaak.', '..kaaak..', '...kAk...', '....k....'], {k:OUT, a:c, A:i === 2 ? '#ffffff' : '#ffcf4a'}))];
const fireball = [spr(['.kk.', 'kqok', 'koOk', '.kk.'], {k:'#7a1a0a', q:'#fff0b0', o:'#ffb030', O:'#ff5a1a'}), spr(['.qq.', 'qooO', 'qoOO', '.OO.'], {q:'#fff0b0', o:'#ff8a20', O:'#ff4a10'})];
const bigfire = spr(['..kkk..', '.kqqok.', 'kqqoOOk', 'kqoOOOk', 'koOOOrk', '.kOOrk.', '..kkk..'], {k:'#5a0a0a', q:'#fff0b0', o:'#ffb030', O:'#ff4a10', r:'#b81a0a'});
const icebolt = spr(['..kk', 'kkwck', 'kccCk', '.kkk'], {k:'#1a4a6a', w:'#ffffff', c:'#9ff0ff', C:'#3ab0e0'});
const nade = spr(['.kk.', 'kggk', 'kgGk', '.kk.'], {k:OUT, g:'#4a6a3a', G:'#2a4a22'});
const orb = spr(['.kk.', 'kwpk', 'kppk', '.kk.'], {k:'#4a2a8a', w:'#ffffff', p:'#d9c2ff'});
const meteor = pixelize(14, 14, g => { g.fillStyle = '#5a3b2a'; g.beginPath(); g.arc(7, 7, 5, 0, 7); g.fill(); g.fillStyle = '#ff9a3a'; g.fillRect(8, 3, 3, 3); g.fillStyle = '#ffd23f'; g.fillRect(9, 3, 1, 1); });
const star = spr(['..k..', '.kyk.', 'kyyyk', '.kyk.', 'k.k.k'], {k:OUT, y:'#ffcf4a'});

/* ---------- アイコン（12×12 の白い記号） ---------- */
const PATHS = {
  flame:'M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z', bolt:'M13 2L4 14h6l-1 8 9-12h-6z',
  orbit:'M12 9.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM12 1a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM3.5 15a3.5 3.5 0 110 7 3.5 3.5 0 010-7zm17 0a3.5 3.5 0 110 7 3.5 3.5 0 010-7z',
  heart:'M12 21s-7.5-4.6-9.5-9.3C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5h2C14 6.1 15.4 5 17.4 5c3.4 0 5.5 3.4 4.1 6.7C19.5 16.4 12 21 12 21z',
  leaf:'M20 4C10 4 4 9 4 16c0 1.5.4 2.8 1 4 1-5 5-9 10-10-4 2-7 5-8 10 1 .3 2 .5 3 .5 7 0 10-7 10-16.5z', power:'M12 2l8 9h-5v11H9V11H4z',
  drop:'M12 2s7 8 7 13a7 7 0 01-14 0c0-5 7-13 7-13z', clock:'M12 2a10 10 0 100 20 10 10 0 000-20zm1.5 4.5v5l4 2.4-1.4 2.2-5.6-3.4V6.5z',
  hourglass:'M6 2h12v5l-4 5 4 5v5H6v-5l4-5-4-5z', blink:'M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z', cross:'M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z',
  bomb:'M10 1h4v4h-4zM12 6a8.5 8.5 0 110 17 8.5 8.5 0 010-17z', sword:'M21 2v4L10 17l1.5 1.5-2 2L8 19l-3 3-2-2 3-3-1.5-1.5 2-2L8 15 19 4h2z',
  skull:'M12 2C6.5 2 3 5.8 3 10.5c0 2.8 1.3 4.6 3 5.7V21h12v-4.8c1.7-1.1 3-2.9 3-5.7C21 5.8 17.5 2 12 2zM8.5 13.5a2.3 2.3 0 110-4.6 2.3 2.3 0 010 4.6zm7 0a2.3 2.3 0 110-4.6 2.3 2.3 0 010 4.6z',
  trophy:'M5 2h14v2h3v4c0 3-2 5-5 5.5A6 6 0 0113 17v2h4v3H7v-3h4v-2a6 6 0 01-4-3.5C4 13 2 11 2 8V4h3V2z', crown:'M2 19h20l1-13-6 5-5-8-5 8-6-5z',
  shield:'M12 1l9 3.5v6.5c0 5.5-3.8 10.2-9 12-5.2-1.8-9-6.5-9-12V4.5z', star:'M12 1l3.2 7 7.6.8-5.7 5.2 1.6 7.6L12 17.8l-6.7 3.8 1.6-7.6L1.2 8.8l7.6-.8z',
  full:'M2 2h8v3H5v5H2zM14 2h8v8h-3V5h-5zM2 14h3v5h5v3H2zM19 14h3v8h-8v-3h5z', dl:'M10 2h4v10h4l-6 7-6-7h4zM3 20h18v3H3z',
};
const STROKES = {
  snow:['M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7', 3.5], speed:['M4 4l7 8-7 8M13 4l7 8-7 8', 4], meteor:['M22 2l-8 8M17 1l-5 5M23 7l-5 5', 3.4], dash:['M2 6h10M5 12h12M2 18h10M15 5l6 7-6 7', 3.6],
};
const glyph = (name, size = 12, col = '#ffffff') => pixelize(size, size, g => {
  g.save(); g.scale(size / 24, size / 24); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (PATHS[name]) g.fill(new Path2D(PATHS[name]));
  else { g.lineWidth = STROKES[name][1]; g.stroke(new Path2D(STROKES[name][0])); if (name === 'meteor') { g.beginPath(); g.arc(8, 16, 6, 0, 7); g.fill(); } }
  g.restore();
}, null);
// 色付きのタイルに記号を載せたアビリティアイコン（16×16）
function tile(name, col, dark) {
  const c = mk(16, 16), g = c.getContext('2d');
  g.fillStyle = OUT; g.fillRect(1, 0, 14, 16); g.fillRect(0, 1, 16, 14);
  g.fillStyle = col; g.fillRect(1, 1, 14, 14);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(1, 1, 14, 2); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(1, 12, 14, 3);
  const gl = glyph(name, 10, dark ? '#1d1530' : '#ffffff');
  if (!dark) g.drawImage(tint(gl, 'rgba(0,0,0,.45)'), 3, 4);
  g.drawImage(gl, 3, 3);
  return c;
}
// 丸ボタン（ドット）
function roundBtn(r, c1, c2, c3) {
  const n = r * 2 + 2, c = mk(n, n), g = c.getContext('2d'), cx = r + 1, cy = r + 1;
  const disc = (rr, col, dy = 0) => { g.fillStyle = col; for (let y = -rr; y <= rr; y++) { const hw = Math.round(Math.sqrt(rr * rr - y * y)); g.fillRect(cx - hw, cy + y + dy, hw * 2, 1); } };
  disc(r + 1, OUT); disc(r, c3); disc(r - 1, c2, -1); disc(r - 3, c1, -2);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - r + 5, cy - r + 4, 4, 2); g.fillRect(cx - r + 4, cy - r + 6, 2, 2);
  return c;
}

const url = c => c.toDataURL();
return {mk, spr, flip, tint, scale, pixelize, chars, weapons, mobs, trees, rocks, boxes, potion, gem, armor, fireball, bigfire, icebolt, nade, orb, meteor, star, glyph, tile, roundBtn, url, OUT};
})();
