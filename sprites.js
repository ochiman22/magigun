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

/* ---------- キャラクター（24×24、右向き） ---------- */
const CH = {
  mage: {pal:{a:'#bd425c', A:'#6c2344', h:'#ec8369', H:'#7a3a62', n:'#452949', q:'#ffe0a2'}, rows:[
    '.............kkk', '............khhk', '...........khahk', '..........khaaAk', '.........khhaaAk',
    '........khaaaaAk', '.......khhaaaaAAk', '....kkkhhhaHHHHAAkkk', '..kkhhhhhhhqqgggAAAAkk', '.kAAaaaaaahhhhhhhhaaaaak',
    '..kkkkkkkkkHHHHkkkkkkkk', '......kHnnkssssSk', '......kHnnkksqqSk', '.......knnnkSSSk',
    '.......knnaakkAAk', '......knaahAAaaaaAk', '.....knaahaAaaakkaAk', '....knaaahaAaaakSkk',
    '...knnaaahaAaagAAk', '..kHHaaahaAaaaaAAk', '.kHaaaaaAAAAaaaaAk', '..kkkkkkkAkkkkkkkk',
    '.........kLLk.kLLk', '.........kkkk.kkkk']},
  sage: {pal:{a:'#eee5d0', A:'#a497b6', h:'#4f417e', H:'#312951', x:'#f3d981', q:'#e2fbff', b:'#7bcddf'}, rows:[
    '..........xxxxxx', '........xx......xx', '.........xxxxxxxx', '..........kqbbk',
    '.........kbqqbbk', '........khqbbqbhk', '.......khhqbbbhhHk', '.......khhhkkhhhHk',
    '......khhksSSskhHk', '......khhksqqskhHk', '.......khkSSSSkhk', '.......khkaaaakhk',
    '......kkhaaaaaahkk', '.....kaaakqaaakaaaAk', '....kaaaakhqhhkaaaaAk', '....kAaaakhbhhkAaaaAk',
    '.....kAakHhbHHkAaaAk', '......kkAHhbHHAkkak', '......kAAHhbHHaaAAk', '.....kAaAHhbHHaaaAAk',
    '.....kAAAHHHHHaaaAAk', '......kkkkkkkkkkkkk', '.........kLLk.kLLk', '.........kkkk.kkkk']},
  gunner: {pal:{a:'#6e9180', A:'#345457', h:'#526f65', H:'#2b4249', x:'#f6b560', q:'#ffdd90', b:'#b28b65', B:'#685547'}, rows:[
    '', '', '', '.........kkkkkkk',
    '.......kkhhhhhhHkk', '......khhhhhhhhHHHk', '.....khhahhhhhhHHHHk', '.....kHHHHHHHHHHHHHHk',
    '....kkaakxqqqqqxkkHk', '...khkAAkxxxxxxkkHHk', '...khkHHkkssssSSkHk', '...kHkHHHkkSSSSkkk',
    '...kHkkkaaaxbbAAAAk', '...kHHkaaaAxbbAAaaAk', '...kHHkaaAAxbbaAkaaAk', '...kkHkaAAxbbAAkbbkk',
    '....kkkAAAAxbAAkBBk', '......kbbbbbBbbAkk', '.......kbBkkkBBk', '.......kbBk.kBBk',
    '.......kABk.kBAk', '.......kAAk.kAAk', '......kLAAk.kAALk', '......kkkkk.kkkkk']},
  knight: {pal:{a:'#c8e0e9', A:'#6c8da1', h:'#526e8c', H:'#2a405d', x:'#eb9d76', q:'#b9faff', b:'#426a9d'}, rows:[
    '.........kkxxxk', '.......kkxxxxk', '......kxxkkkAAk', '.....kxkkaaAAkkk',
    '.....kkkaaaaaAAkk', '.......kaaaaaaaAAk', '......kaaaaaAAAkkk', '......kaAAkkkqqqqk',
    '......kAAkhhhkkkkk', '.......khhhhhAAAkk', '......kkkHHHkkkkak', '...kkkkaaaaabbbAAkk',
    '..kaaaaaaakbbbbkAAaakk', '.kaaaaAAAkbbxbbbkaaaAAk', '.kAAAAAAkbbxxxbbkAAAAAk', '..kkkkkakbbbxbbkkAAAkk',
    '...kHHkAAkbbbbkAAkkk', '...kHHkaaakAAkaaAk', '...kHHHkAAaaaAAk', '..kHHHkAAkkkAAk',
    '..kHHkAaAk.kAaAk', '..kkkkaaAk.kaAAk', '......kAAk.kAAAkk', '......kkkk.kkkkkk']},
};
const costumes = {
  aurora: {cls:'mage', name:'極光の魔女', color:'#9eeaff', pal:{a:'#386cac', A:'#292b74', h:'#8ce4fa', H:'#5340a6', n:'#303068', q:'#ecfaff', g:'#cff8ff'}},
  ember: {cls:'mage', name:'熾火の魔女', color:'#ffb77a', pal:{a:'#51414e', A:'#291e2a', h:'#ffad62', H:'#8c4031', n:'#31242d', q:'#fff1a1', g:'#ed8146'}},
  moon: {cls:'sage', name:'月影の賢者', color:'#c2b2ff', pal:{a:'#8078af', A:'#493e71', h:'#39304b', H:'#231e3c', x:'#e5d8fc', q:'#f5e8ff', b:'#c9a0ff'}},
  dawn: {cls:'sage', name:'黎明の賢者', color:'#ffe19b', pal:{a:'#fff1c0', A:'#bb7552', h:'#bc5341', H:'#713f47', x:'#fff1a0', q:'#fff8cc', b:'#efb458'}},
  tundra: {cls:'gunner', name:'白雪の射手', color:'#b4e3ea', pal:{a:'#d7e1e6', A:'#647c8b', h:'#8ba7b3', H:'#4d6475', x:'#5abeff', q:'#e2faff', b:'#8fa8b1', B:'#546776'}},
  desert: {cls:'gunner', name:'砂海の射手', color:'#f2c695', pal:{a:'#c58f5f', A:'#80503c', h:'#d2a779', H:'#624436', x:'#56b99d', q:'#bbfaad', b:'#a77044', B:'#573c33'}},
  copper: {cls:'knight', name:'紅銅の騎士', color:'#f6a779', pal:{a:'#d98d5d', A:'#9a4d45', h:'#69445c', H:'#3d3247', x:'#fec382', q:'#fff1ab', b:'#703f57'}},
  jade: {cls:'knight', name:'翡翠の騎士', color:'#aeead0', pal:{a:'#afecd1', A:'#539a8f', h:'#447c74', H:'#294e53', x:'#ffe28d', q:'#ffffc0', b:'#457568'}},
};
function characterFrames({rows, pal}, overrides = {}) {
  const padded = pad(rows, 24);
  const palette = {...BASE, ...pal, ...overrides};
  const frames = [padded, stepRows(padded, 0), padded, stepRows(padded, 1)].map(row => spr(row, palette));
  const left = frames.map(flip);
  return {R:frames, L:left, WR:frames.map(f => tint(f, '#ffffff')), WL:left.map(f => tint(f, '#ffffff'))};
}
const chars = {};
for (const [key, data] of Object.entries(CH)) chars[key] = characterFrames(data);
for (const [key, costume] of Object.entries(costumes)) chars[key] = characterFrames(CH[costume.cls], costume.pal);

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
    const wingY = fl ? 2 : 10;
    const shape = (color, points) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(...points[0]);
      for (const point of points.slice(1)) g.lineTo(...point);
      g.closePath();
      g.fill();
    };

    // 奥の翼。関節から伸びる骨の間に翼膜を張る
    shape('#231624', [[35,25],[37,wingY+6],[54,wingY],[63,wingY+4],[59,wingY+16],[54,wingY+14],[49,wingY+21],[44,wingY+21],[40,28]]);
    shape('#883e55', [[37,22],[40,wingY+7],[54,wingY+2],[61,wingY+5],[58,wingY+13],[53,wingY+12],[48,wingY+19],[44,wingY+18]]);
    shape('#512439', [[40,22],[51,wingY+6],[62,wingY+4],[54,wingY+13],[52,wingY+11],[47,wingY+19]]);

    // 尾、脚、胴体
    shape('#231624', [[32,23],[44,21],[46,30],[43,37],[44,41],[35,41],[34,36],[26,38],[25,42],[17,42],[19,35],[13,37],[4,35],[1,29],[6,30],[9,32],[17,29],[23,25]]);
    shape('#af394c', [[31,24],[42,23],[43,30],[40,35],[41,39],[36,39],[34,34],[25,36],[23,40],[19,40],[21,33],[13,35],[6,34],[3,31],[10,33],[18,31],[24,27]]);
    shape('#f08d69', [[24,28],[35,25],[41,25],[41,28],[36,32],[25,34],[17,34]]);
    shape('#ffd6a1', [[20,39],[24,39],[24,41],[18,41]]);
    shape('#ffd6a1', [[37,39],[42,39],[43,40],[36,40]]);

    // 手前の翼。薄い膜と明るい骨で翼の形を読ませる
    shape('#231624', [[32,27],[26,wingY+9],[16,wingY+3],[6,wingY],[1,wingY+4],[5,wingY+16],[12,wingY+14],[17,wingY+24],[22,wingY+20],[29,30]]);
    shape('#bf5663', [[30,26],[24,wingY+10],[15,wingY+5],[6,wingY+2],[3,wingY+5],[6,wingY+13],[12,wingY+12],[17,wingY+21],[22,wingY+18],[28,28]]);
    shape('#793649', [[27,25],[20,wingY+13],[12,wingY+7],[4,wingY+4],[12,wingY+12],[17,wingY+21],[21,wingY+17]]);
    shape('#f1a184', [[29,26],[23,wingY+12],[14,wingY+6],[5,wingY+3],[16,wingY+5],[25,wingY+9],[32,27]]);

    // 首と頭。目と角に一番明るい色を使う
    shape('#231624', [[36,29],[38,20],[43,15],[42,7],[47,11],[50,7],[52,14],[57,16],[60,22],[57,25],[49,25],[46,32],[38,33]]);
    shape('#f3c491', [[45,14],[44,9],[48,13],[50,9],[51,15]]);
    shape('#d65957', [[38,29],[40,21],[46,15],[52,15],[56,18],[58,22],[55,23],[49,23],[45,30]]);
    shape('#f18c6d', [[42,21],[47,16],[52,16],[56,19],[50,19],[47,23]]);
    shape('#7a2c40', [[54,20],[57,20],[58,22],[53,22]]);
    g.fillStyle = '#ffeb9a';
    g.fillRect(50, 18, 3, 2);
    g.fillStyle = '#2b1b22';
    g.fillRect(52, 18, 1, 2);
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
return {mk, spr, flip, tint, scale, pixelize, chars, costumes, weapons, mobs, trees, rocks, boxes, potion, gem, armor, fireball, bigfire, icebolt, nade, orb, meteor, star, glyph, tile, roundBtn, url, OUT};
})();
