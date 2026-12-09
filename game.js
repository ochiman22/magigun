'use strict';
(() => {
const $ = id => document.getElementById(id);
const A = window.ART;
const TAU = Math.PI * 2, MAP = 9000, K = 0.62, S = 0.23;
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const hyp = Math.hypot, ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FONT = 'system-ui, sans-serif';

/* ---------- データ ---------- */
const CLS = {
  mage:  {n:'炎の魔法使い', hp:90, sp:250, sk:'blink', skn:'ブリンク', skc:4, col:'#f48883', ic:'blink', role:'魔法・範囲', d:'着弾で爆発する火球。スキルで瞬間移動', st:[2, 4, 4, 3]},
  sage:  {n:'雷の賢者', hp:95, sp:245, sk:'heal', skn:'癒しの陣', skc:10, col:'#eed88d', ic:'cross', role:'魔法・支援', d:'敵から敵へ連鎖する雷。スキルで回復', st:[2, 3, 3, 4]},
  gunner:{n:'ガンナー', hp:110, sp:240, sk:'grenade', skn:'グレネード', skc:5, col:'#9acbb4', ic:'bomb', role:'銃・連射', d:'ライフルで連射。スキルで手榴弾', st:[3, 3, 3, 5]},
  knight:{n:'剣士', hp:150, sp:255, sk:'charge', skn:'突進斬り', skc:4, col:'#9dbff0', ic:'sword', role:'近接・タンク', d:'大剣でなぎ払う。スキルで突進', st:[5, 4, 5, 1]},
};
// 職業専用武器はレベルに応じて強化される
const WB = {
  mage:  {names:['見習いの杖', '炎の杖', '業火の杖', '不死鳥の杖'], dmg:26, spd:560, cd:.55, sp:.03, life:1, boom:66, kind:'fire'},
  sage:  {names:['雷の小杖', '雷の杖', '天雷の杖', '神鳴りの杖'], dmg:22, cd:.7, chain:3, rng:430},
  gunner:{names:['旧式ライフル', 'アサルトライフル', '精鋭ライフル', '黄金ライフル'], dmg:11, spd:1050, cd:.14, sp:.07, life:.6, kind:'bullet'},
  knight:{names:['鉄の剣', '鋼の大剣', '魔剣', '聖剣'], dmg:34, rng:82, cd:.5, arc:1.25, melee:1},
};
const TIER = [{n:'コモン', c:'#c9c2d6', m:1, cd:1}, {n:'レア', c:'#4fa8ff', m:1.25, cd:.92}, {n:'エピック', c:'#c27bff', m:1.55, cd:.85}, {n:'レジェンド', c:'#ffb02e', m:1.9, cd:.78}];
const weaponRank = lv => lv >= 10 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0;
function weapon(p) {
  const b = WB[p.cls], t = TIER[p.wt];
  return {...b, name:b.names[p.wt], dmg:b.dmg * t.m, cd:b.cd * t.cd, chain:b.chain ? b.chain + (p.wt >= 2) + (p.wt >= 3) : 0,
    boom:b.boom ? b.boom * (1 + p.wt * .12) : 0, rng:b.rng ? b.rng * (1 + p.wt * (b.melee ? .08 : .06)) : 0};
}
const AB = {
  fireball:{n:'自動火球', c:'#e8503a', ic:'flame', d:'近くの敵へ火球を自動発射'},
  bolt:    {n:'自動雷撃', c:'#e8c440', ic:'bolt', d:'連鎖する雷を自動で落とす', dk:1},
  orbit:   {n:'衛星オーブ', c:'#9b6bff', ic:'orbit', d:'周りを回る光の玉'},
  nova:    {n:'氷の波動', c:'#3ab0e0', ic:'snow', d:'周囲を凍らせて減速'},
  meteor:  {n:'隕石召喚', c:'#e07a2a', ic:'meteor', d:'離れた敵に隕石'},
  hp:      {n:'体力アップ', c:'#3fb85a', ic:'heart', d:'最大HP+25、全回復'},
  regen:   {n:'自然回復', c:'#6fcf6a', ic:'leaf', d:'毎秒HPが回復'},
  speed:   {n:'俊足', c:'#3a8ad0', ic:'speed', d:'移動速度+12%'},
  power:   {n:'怪力', c:'#d0406a', ic:'power', d:'全ダメージ+15%'},
  vamp:    {n:'吸血', c:'#a01a3a', ic:'drop', d:'与ダメの一部を回復'},
  haste:   {n:'早撃ち', c:'#e0a020', ic:'clock', d:'攻撃速度+12%', dk:1},
  cool:    {n:'集中', c:'#6a4ac0', ic:'hourglass', d:'スキルのクールダウン-12%'},
};
const MOB = {
  slime: {n:'スライム', hp:34, r:18, spd:80, dmg:5, xp:6, c:'#7ee06a', ag:260},
  bat:   {n:'コウモリ', hp:18, r:13, spd:180, dmg:5, xp:5, c:'#8a5ad0', ag:340},
  golem: {n:'ゴーレム', hp:200, r:30, spd:60, dmg:14, xp:34, c:'#9a958c', ag:230},
  skel:  {n:'骸骨弓兵', hp:45, r:15, spd:90, dmg:9, xp:12, c:'#e8e2d0', ag:420, shoot:1},
  dragon:{n:'ドラゴン', hp:2200, r:56, spd:95, dmg:30, xp:420, c:'#c2264b', ag:760, boss:1},
};
const ARM = [null, {n:'革のよろい', v:.2, c:'#b07a42'}, {n:'鉄のよろい', v:.35, c:'#cfd6de'}, {n:'ミスリル', v:.5, c:'#5ff0ff'}];
const BOT_NAMES = ['なっつ', 'ProGamer', 'まほうしょうじょ', 'ぽんず', 'Zed', 'たこやき', 'ねむい', 'KING', 'ゆうしゃ', 'マグロ', 'Ruka', 'おもち', 'Shadow', 'ぴよ', 'あめ', '鬼神', 'つな', 'Noob123', 'はるまき', 'Luna', 'ゲスト42', 'もちもち'];

/* ---------- 画面（小さなバッファに描いて拡大する） ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'), game = $('game');
const buf = A.mk(16, 16); let bx = buf.getContext('2d');
let VW, VH, dpr, PX = 2, NPX = 2, BW = 0, BH = 0, rotOk = false;
function resize() {
  dpr = Math.min(3, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
  // 1ドット＝デバイスの整数ピクセル。縦におよそ290ドット見える遠めのカメラ
  NPX = Math.max(2, Math.round(VH * dpr / 290)); PX = NPX / dpr;
  BW = Math.ceil(VW * dpr / NPX); BH = Math.ceil(VH * dpr / NPX); buf.width = BW; buf.height = BH; bx = buf.getContext('2d'); bx.imageSmoothingEnabled = false;
  $('rot').hidden = !$('home').hidden || !$('menu').hidden || !$('collection').hidden || !(matchMedia('(pointer:coarse)').matches && VH > VW && !rotOk);
}
addEventListener('resize', () => {
  resize();
  if (!$('rot').hidden) clearInput();
  draw();
});
resize();
$('rotOk').onclick = () => { rotOk = true; resize(); };

/* ---------- 空間グリッド ---------- */
const CELL = 300, GN = Math.ceil(MAP / CELL);
let grid, qid = 0;
const cells = (o, f) => { for (let cx = Math.max(0, o.x0 / CELL | 0); cx <= Math.min(GN - 1, o.x1 / CELL | 0); cx++) for (let cy = Math.max(0, o.y0 / CELL | 0); cy <= Math.min(GN - 1, o.y1 / CELL | 0); cy++) f(grid[cy * GN + cx]); };
const gAdd = o => cells(o, c => c.push(o));
const gRem = o => cells(o, c => { const i = c.indexOf(o); if (i >= 0) c.splice(i, 1); });
function query(x0, y0, x1, y1) {
  const out = []; qid++;
  cells({x0, y0, x1, y1}, c => { for (const o of c) if (o._q !== qid) { o._q = qid; out.push(o); } });
  return out;
}
const circ = (t, x, y, r, e) => Object.assign({t, x, y, r, x0:x - r, y0:y - r, x1:x + r, y1:y + r}, e);
const rect = (t, x0, y0, x1, y1, e) => Object.assign({t, x0, y0, x1, y1, x:(x0 + x1) / 2, y:(y0 + y1) / 2}, e);
const hitStatic = (o, x, y, r) => o.r != null ? hyp(o.x - x, o.y - y) < o.r + r : x > o.x0 - r && x < o.x1 + r && y > o.y0 - r && y < o.y1 + r;
function freeAt(x, y, r) { for (const o of query(x - r - 60, y - r - 60, x + r + 60, y + r + 60)) if (hitStatic(o, x, y, r)) return false; for (const b of buildings) if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r && !b.inside(x, y, r)) return false; return true; }

/* ---------- ワールド ---------- */
let buildings, P, me, mobs, loot, orbs, bul, fx, clock = 0, cam, respawnQ, bossT, lbT, mmT, groundC, paths;
const ROOF = ['#b5523b', '#4b6c9e', '#7a5a8e', '#4a4f63', '#9e6a3a'];
function makeWorld() {
  grid = Array.from({length:GN * GN}, () => []); buildings = []; respawnQ = []; paths = [];
  let tries = 0;
  while (buildings.length < 46 && tries++ < 2000) {
    const w = R(360, 680) | 0, h = R(300, 520) | 0, x = R(200, MAP - w - 200) | 0, y = R(200, MAP - h - 200) | 0;
    if (buildings.some(b => x < b.x1 + 220 && x + w > b.x0 - 220 && y < b.y1 + 220 && y + h > b.y0 - 220)) continue;
    makeBuilding(x, y, w, h);
  }
  for (const b of buildings) { let n = null, bd = 1e9; for (const o of buildings) { if (o === b) continue; const d = hyp(o.x0 - b.x0, o.y0 - b.y0); if (d < bd) { bd = d; n = o; } } if (n && bd < 2600) paths.push([b.door, n.door]); }
  for (let i = 0; i < 900; i++) {
    const tree = Math.random() < .75, r = tree ? R(18, 24) : R(22, 34), x = R(80, MAP - 80), y = R(80, MAP - 80);
    if (buildings.some(b => x > b.x0 - 90 && x < b.x1 + 90 && y > b.y0 - 90 && y < b.y1 + 130)) continue;
    if (paths.some(([a, c]) => segDist(x, y, a, c) < 70)) continue;
    if (!freeAt(x, y, r + 30)) continue;
    gAdd(circ(tree ? 'tree' : 'rock', x, y, r, {v:tree ? (Math.random() < .25 ? 2 : Math.random() < .5 ? 1 : 0) : Math.random() < .5 ? 1 : 0}));
  }
  for (let i = 0; i < 260; i++) addBox(pick(['crate', 'crate', 'crate', 'barrel']));
  buildGround();
}
function segDist(x, y, a, b) { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hyp(x - a.x - dx * t, y - a.y - dy * t); }
function makeBuilding(x, y, w, h) {
  const T = 20, H = 74, D = 110, b = {x0:x, y0:y, x1:x + w, y1:y + h, H, roofA:1, col:pick(ROOF), door:{x:x + w / 2, y:y + h + 30}};
  b.inside = (px, py, r = 0) => px > x + T + r && px < x + w - T - r && py > y + T + r && py < y + h - T - r;
  const doors = {s:1, n:Math.random() < .5, w:Math.random() < .5, e:Math.random() < .5};
  const side = (key, x0, y0, x1, y1, horiz) => {
    if (!doors[key]) return gAdd(rect('wall', x0, y0, x1, y1, {H, b}));
    const len = horiz ? x1 - x0 : y1 - y0, at = key === 's' ? (len - D) / 2 : R(T + 30, len - D - T - 30);
    if (key === 's') b.door = {x:x0 + at + D / 2, y:y1 + 30};
    if (horiz) { gAdd(rect('wall', x0, y0, x0 + at, y1, {H, b})); gAdd(rect('wall', x0 + at + D, y0, x1, y1, {H, b})); }
    else { gAdd(rect('wall', x0, y0, x1, y0 + at, {H, b})); gAdd(rect('wall', x0, y0 + at + D, x1, y1, {H, b})); }
  };
  side('n', x, y, x + w, y + T, 1); side('s', x, y + h - T, x + w, y + h, 1);
  side('w', x, y + T, x + T, y + h - T, 0); side('e', x + w - T, y + T, x + w, y + h - T, 0);
  buildings.push(b);
  const n = 2 + (Math.random() * 2 | 0);
  for (let i = 0; i < n; i++) placeBox('tansu', x + T + 50 + (w - 2 * T - 100) * (i + .5) / n, y + T + 16, b);
  if (Math.random() < .55) placeBox('chest', x + w / 2 + R(-60, 60), y + h / 2 + R(-20, 40), b);
  if (Math.random() < .6) placeBox('crate', x + T + 40, y + h - T - 40, b);
}
const BOX = {crate:{s:20, d:20, hp:30}, barrel:{s:16, d:16, hp:25}, tansu:{s:28, d:12, hp:45}, chest:{s:22, d:14, hp:60}};
function placeBox(k, x, y, b) { const B = BOX[k], o = rect('box', x - B.s, y - B.d, x + B.s, y + B.d, {k, hp:B.hp, max:B.hp, home:{x, y, k}, bld:b}); o.x = x; o.y = y; gAdd(o); return o; }
function addBox(k) { for (let j = 0; j < 30; j++) { const x = R(100, MAP - 100), y = R(100, MAP - 100); if (freeAt(x, y, 50) && !buildings.some(b => x > b.x0 - 60 && x < b.x1 + 60 && y > b.y0 - 60 && y < b.y1 + 60)) return placeBox(k, x, y, null); } }

// 地面は一度だけ大きなドット絵として描いておく
function buildGround() {
  const W = Math.ceil(MAP * S), H = Math.ceil(MAP * K * S);
  groundC = A.mk(W, H); const g = groundC.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const GS = 22, gw = Math.ceil(W / GS) + 2, gh = Math.ceil(H / GS) + 2, nz = new Float32Array(gw * gh).map(() => Math.random());
  const nz2 = new Float32Array(gw * gh).map(() => Math.random());
  const C = [[58, 100, 74], [66, 112, 78], [76, 123, 84], [96, 129, 88], [48, 90, 69]];
  for (let y = 0; y < H; y++) {
    const fy = y / GS, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < W; x++) {
      const fx = x / GS, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), i0 = iy * gw + ix;
      const v = (nz[i0] * (1 - sx) + nz[i0 + 1] * sx) * (1 - sy) + (nz[i0 + gw] * (1 - sx) + nz[i0 + gw + 1] * sx) * sy;
      const v2 = (nz2[i0] * (1 - sx) + nz2[i0 + 1] * sx) * (1 - sy) + (nz2[i0 + gw] * (1 - sx) + nz2[i0 + gw + 1] * sx) * sy;
      let c = v < .36 ? C[0] : v < .62 ? C[1] : C[2]; if (v2 > .8) c = C[3];
      const r = Math.random(), o = (y * W + x) * 4;
      if (r < .035) c = C[4]; else if (r < .06) c = C[2];
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // 草の房と花
  for (let i = 0; i < 9000; i++) { const x = R(0, W) | 0, y = R(0, H) | 0; g.fillStyle = '#39694d'; g.fillRect(x, y, 1, 2); g.fillRect(x + 2, y, 1, 2); g.fillStyle = '#65996b'; g.fillRect(x + 1, y - 1, 1, 3); }
  for (let i = 0; i < 2600; i++) { const x = R(0, W) | 0, y = R(0, H) | 0; g.fillStyle = '#345f49'; g.fillRect(x, y + 1, 1, 2); g.fillStyle = pick(['#ffffff', '#ffe066', '#ff8fb0', '#a8c8ff']); g.fillRect(x, y, 1, 1); }
  // 土の道
  for (const [a, b] of paths) {
    const x0 = a.x * S, y0 = a.y * K * S, x1 = b.x * S, y1 = b.y * K * S, n = Math.ceil(hyp(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); g.fillStyle = '#a8845a'; g.fillRect(x - 3, y - 2, 7, 5); }
    for (let i = 0; i <= n; i += 2) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); g.fillStyle = pick(['#c49c68', '#94744c', '#b8925e']); g.fillRect(x + R(-3, 3) | 0, y + R(-2, 2) | 0, 1, 1); }
  }
  // 建物の床
  for (const b of buildings) {
    const x0 = Math.round(b.x0 * S), y0 = Math.round(b.y0 * K * S), w = Math.round((b.x1 - b.x0) * S), h = Math.round((b.y1 - b.y0) * K * S);
    for (let y = 0; y < h; y++) { g.fillStyle = (y >> 2) % 2 ? '#b8936a' : '#ab875f'; g.fillRect(x0, y0 + y, w, 1); }
    g.fillStyle = '#8f6c48'; for (let y = 0; y < h; y += 4) { const off = ((y >> 2) * 7) % 13; for (let x = off; x < w; x += 13) g.fillRect(x0 + x, y0 + y, 1, 4); }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0, y0, w, 3);
    // 敷物
    g.fillStyle = '#8a2a3a'; const rw = w * .4 | 0, rh = h * .35 | 0, rx = x0 + (w - rw) / 2 | 0, ry = y0 + (h - rh) / 2 | 0; g.fillRect(rx, ry, rw, rh); g.fillStyle = '#ffcf4a'; g.fillRect(rx + 1, ry + 1, rw - 2, 1); g.fillRect(rx + 1, ry + rh - 2, rw - 2, 1);
  }
}
const patternCache = {};
function pat(key, w, h, fn) { if (!patternCache[key]) { const c = A.mk(w, h); fn(c.getContext('2d')); patternCache[key] = bx.createPattern(c, 'repeat'); } return patternCache[key]; }
const brick = () => pat('brick', 8, 6, g => { g.fillStyle = '#b8a888'; g.fillRect(0, 0, 8, 6); g.fillStyle = '#8f8068'; g.fillRect(0, 2, 8, 1); g.fillRect(0, 5, 8, 1); g.fillRect(3, 0, 1, 2); g.fillRect(7, 3, 1, 2); g.fillStyle = '#cbbd9e'; g.fillRect(0, 0, 3, 1); g.fillRect(4, 3, 3, 1); });
const roofPat = col => pat('roof' + col, 6, 4, g => { g.fillStyle = col; g.fillRect(0, 0, 6, 4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 3, 6, 1); g.fillRect(2, 0, 1, 3); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(3, 0, 3, 1); });

/* ---------- エンティティ ---------- */
function freeSpawn(minD) {
  for (let k = 0; k < 120; k++) {
    const x = R(200, MAP - 200), y = R(200, MAP - 200);
    if (!freeAt(x, y, 40) || buildings.some(b => x > b.x0 - 30 && x < b.x1 + 30 && y > b.y0 - 30 && y < b.y1 + 30)) continue;
    if (P.every(q => !q.alive || hyp(q.x - x, q.y - y) > minD)) return {x, y};
  }
  return {x:MAP / 2, y:MAP / 2};
}
const maxHp = p => CLS[p.cls].hp + 25 * (p.ab.hp || 0);
const spd = p => CLS[p.cls].sp * (1 + .12 * (p.ab.speed || 0)) * (p.slow > 0 ? .55 : 1);
const dmul = p => 1 + .15 * (p.ab.power || 0);
function spawnPlayer(p, cls) {
  const s = freeSpawn(900);
  Object.assign(p, {cls, skin:cls, x:s.x, y:s.y, r:18, wt:0, ab:{}, t:{}, lv:1, xp:0, next:25, score:0, kills:0, armor:0, alive:true, spawn:3,
    cd:0, scd:0, dcd:0, dash:0, charge:0, hot:0, slow:0, flash:0, walk:0, moving:0, dir:R(0, TAU), goal:null, think:0, strafe:1, born:clock, hitSet:null, swing:0});
  p.hp = maxHp(p); return p;
}
const mkPlayer = (name, bot) => ({kind:'pl', id:Math.random(), name, bot});
function spawnMob(k, around) {
  k = k || (Math.random() < .08 ? 'golem' : Math.random() < .2 ? 'skel' : Math.random() < .45 ? 'bat' : 'slime');
  const M = MOB[k];
  for (let j = 0; j < 30; j++) {
    const angle = R(0, TAU), distance = R(260, 440);
    const x = around ? around.x + Math.cos(angle) * distance : R(150, MAP - 150);
    const y = around ? around.y + Math.sin(angle) * distance : R(150, MAP - 150);
    if (x < 80 || y < 80 || x > MAP - 80 || y > MAP - 80 || !freeAt(x, y, M.r + 6)) continue;
    if (around ? mobs.some(m => hyp(m.x - x, m.y - y) < 75) : P.some(q => q.alive && !q.bot && hyp(q.x - x, q.y - y) < 750)) continue;
    const m = {kind:'mob', k, x, y, r:M.r, hp:M.hp, max:M.hp, cd:R(0, 1), slow:0, flash:0, wx:x, wy:y, ph:R(0, TAU), hx:x, hy:y, face:1};
    mobs.push(m); return m;
  }
}
function reset() {
  clock = 0; P = []; mobs = []; loot = []; orbs = []; bul = []; fx = []; bossT = 45; lbT = 0; mmT = 0;
  makeWorld();
  me = mkPlayer('あなた', false); P.push(me); spawnPlayer(me, 'mage'); me.alive = false;
  BOT_NAMES.forEach(n => { const b = mkPlayer(n, true); P.push(b); spawnPlayer(b, pick(Object.keys(CLS))); gainXP(b, Math.random() < .5 ? R(0, 600) | 0 : R(0, 120) | 0); });
  for (let i = 0; i < 230; i++) spawnMob();
  cam = {x:MAP / 2, y:MAP / 2};
}

/* ---------- 演出 ---------- */
function msg(t, sub, d = 1.6) { $('msgT').textContent = t; $('msgS').textContent = sub || ''; const m = $('msg'); m.classList.add('on'); clearTimeout(msg.h); msg.h = setTimeout(() => m.classList.remove('on'), d * 1000); }
function feedEl(build, mine) { const d = document.createElement('div'); if (mine) d.className = 'mine'; build(d); $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 5000); }
const feed = t => feedEl(d => { d.textContent = t; });
function feedKill(kn, kc, vn, mine) { feedEl(d => { const a = document.createElement('b'); a.textContent = kn; a.style.color = kc; const i = document.createElement('img'); i.src = ICON_URL.skull; i.className = 'pi'; const v = document.createElement('span'); v.textContent = vn; d.append(a, i, v); }, mine); }
const txt = (x, y, s, col, big) => fx.push({k:'txt', x, y, z:60, s, col, big, life:.8});
function burst(x, y, col, n = 10, sp = 220, z = 20) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(40, sp); fx.push({k:'p', x, y, z, vz:R(60, 260), vx:Math.cos(a) * v, vy:Math.sin(a) * v, col, sz:Math.random() < .3 ? 2 : 1, life:R(.3, .7)}); } }
const near = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.y - b.y) < d;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let shake = 0;

/* ---------- 戦闘 ---------- */
function enemiesOf(p, range) { const o = []; for (const q of P) if (q.alive && q !== p && near(q, p, range)) o.push(q); for (const m of mobs) if (m !== p && near(m, p, range)) o.push(m); return o; }
function nearest(p, rng, list) { let b = null, bd = rng; for (const t of list || enemiesOf(p, rng)) { const d = hyp(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; b = t; } } return b; }
const boxesNear = (p, r) => query(p.x - r, p.y - r, p.x + r, p.y + r).filter(o => o.t === 'box');

function damage(t, a, src) {
  if (t.dead) return;
  if (t.kind === 'pl') { if (!t.alive || t.spawn > 0 || t.dash > 0 || t.charge > 0) return; a *= 1 - (ARM[t.armor]?.v || 0); }
  if (t.kind === 'mob' && src && src.kind === 'mob') return;
  if (src && src.kind === 'pl') { a *= dmul(src); if (src.spawn > 0) src.spawn = 0; }
  a = Math.max(1, Math.round(a)); t.hp -= a; t.flash = .1;
  if (src === me || t === me) txt(t.x + R(-10, 10), t.y, a, t === me ? '#ff5a6a' : '#ffffff', a >= 40);
  if (src && src.kind === 'pl' && src.ab.vamp && t.t !== 'box') src.hp = Math.min(maxHp(src), src.hp + a * .05 * src.ab.vamp);
  if (t.hp > 0) return;
  if (t.t === 'box') breakBox(t); else if (t.kind === 'mob') killMob(t, src); else killPlayer(t, src);
}
function breakBox(b) {
  if (b.dead) return; b.dead = 1; gRem(b);
  burst(b.x, b.y, b.k === 'tansu' ? '#8a5a3a' : b.k === 'chest' ? '#ffcf4a' : '#b07a42', 14);
  const n = b.k === 'chest' ? 2 : 1;
  for (let i = 0; i < n; i++) dropLoot(b.x, b.y + 30, b.k === 'tansu' ? tansuLoot() : b.k === 'chest' ? chestLoot() : crateLoot());
  respawnQ.push({at:clock + R(40, 70), h:b.home, bld:b.bld});
}
function killMob(m, src) {
  m.dead = 1; const M = MOB[m.k]; burst(m.x, m.y, M.c, M.boss ? 60 : 16, M.boss ? 500 : 220);
  const per = M.boss ? 10 : 5, n = Math.ceil(M.xp / per);
  for (let i = 0; i < n; i++) orbs.push({x:m.x + R(-30, 30) * (M.boss ? 3 : 1), y:m.y + R(-30, 30) * (M.boss ? 3 : 1), v:M.xp / n});
  if (M.boss) {
    if (src === me) grantTicket();
    const hunter = src?.name || '誰か';
    feed(hunter + ' がドラゴンを討伐！');
    msg('ドラゴン討伐', src === me ? '召喚チケット +1' : hunter + ' が討伐', 2.5);
    bossT = 100;
  }
}
let killedBy = '', deathRank = 0;
function killPlayer(t, src) {
  t.alive = false; t.hp = 0; burst(t.x, t.y, CLS[t.cls].col, 30, 320);
  const kn = src && src.kind === 'pl' ? src.name : src && src.kind === 'mob' ? MOB[src.k].n : '???';
  feedKill(kn, src && src.kind === 'pl' ? CLS[src.cls].col : '#c9c2d6', t.name, src === me || t === me);
  if (src && src.kind === 'pl') { src.kills++; if (src === me) msg('撃破！', t.name + '（Lv' + t.lv + '）を倒した', 1.3); }
  const pool = 15 + t.score * .45, n = clamp(Math.ceil(pool / 8), 3, 40);
  for (let i = 0; i < n; i++) orbs.push({x:t.x + R(-50, 50), y:t.y + R(-50, 50), v:pool / n});
  t.deadAt = clock;
  if (t === me) { killedBy = kn; deathRank = 1 + P.filter(p => p.alive && p.score > me.score).length; $('pauseButton').hidden = true; setTimeout(showDeath, 1000); }
}
const wl = o => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return +k; } };
const crateLoot = () => Math.random() < .7 ? {pot:1} : {a:1};
const tansuLoot = () => Math.random() < .22 ? {pot:1} : {a:wl({1:55, 2:37, 3:8})};
const chestLoot = () => ({a:wl({2:65, 3:35})});
const dropLoot = (x, y, it) => loot.push({x:x + R(-14, 14), y:y + R(-14, 14), it, born:clock});
const lootName = it => it.a ? ARM[it.a].n : '回復ポーション';
const lootCol = it => it.a ? ARM[it.a].c : '#ff7a9c';
function wantLoot(p, it) { return it.pot ? p.hp < maxHp(p) - 15 : it.a > p.armor; }
function takeLoot(p, l) {
  const it = l.it; l.dead = 1;
  if (it.pot) { p.hp = Math.min(maxHp(p), p.hp + 45); if (p === me) txt(p.x, p.y, '+45', '#5fef7a'); }
  if (it.a) p.armor = it.a;
  if (p === me) { msg(lootName(it), it.a ? '防御 -' + ARM[it.a].v * 100 + '%' : '', 1.1); burst(p.x, p.y, lootCol(it), 14, 160, 30); }
}
function gainXP(p, v) {
  p.xp += v; p.score += v;
  while (p.xp >= p.next) {
    p.xp -= p.next; p.lv++; p.next = Math.round(25 + p.lv * 13); p.hp = Math.min(maxHp(p), p.hp + 20);
    const oldRank = p.wt;
    p.wt = weaponRank(p.lv);
    if (p === me) {
      if (p.lv === 3) grantTicket();
      if (p.wt !== oldRank) msg('武器強化 · ' + weapon(p).name, p.lv === 3 ? '召喚チケット +1' : TIER[p.wt].n, 2);
      pend++;
      if (pend === 1) showLvl();
      fx.push({k:'lvup', x:p.x, y:p.y, life:.8});
    } else {
      const picks = choices(p);
      if (picks.length) learn(p, pick(picks));
    }
  }
}
function choices(p) { const ks = Object.keys(AB).filter(k => (p.ab[k] || 0) < 5); for (let i = ks.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ks[i], ks[j]] = [ks[j], ks[i]]; } return ks.slice(0, 3); }
function learn(p, k) { p.ab[k] = (p.ab[k] || 0) + 1; if (k === 'hp') p.hp = maxHp(p); }
let pend = 0, curPicks = [];

function shoot(p, x, y, a, o) { bul.push({x, y, vx:Math.cos(a) * o.spd, vy:Math.sin(a) * o.spd, life:o.life, dmg:o.dmg, own:p, r:o.r || 5, boom:o.boom, slow:o.slow, kind:o.kind}); }
function attack(p) {
  if (p.cd > 0 || !p.alive || p.charge > 0) return;
  const w = weapon(p); p.cd = w.cd / (1 + .12 * (p.ab.haste || 0)); if (p.spawn > 0) p.spawn = 0;
  const hx = p.x + Math.cos(p.dir) * (p.r + 8), hy = p.y + Math.sin(p.dir) * (p.r + 8);
  if (w.melee) {
    p.swing = .18; fx.push({k:'arc', x:p.x, y:p.y, a:p.dir, r:w.rng + p.r, arc:w.arc, life:.16, col:p.wt >= 3 ? '#ffe08a' : p.wt === 2 ? '#e0a8ff' : '#ffffff'});
    for (const t of [...enemiesOf(p, 200), ...boxesNear(p, 140)]) {
      const d = hyp(t.x - p.x, t.y - p.y), tr = t.r || 24; if (d > w.rng + p.r + tr) continue;
      let da = ang(p, t) - p.dir; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < w.arc || d < p.r + tr + 4) damage(t, w.dmg, p);
    }
  } else if (w.chain) {
    let t = null, bd = w.rng;
    for (const e of [...enemiesOf(p, w.rng), ...boxesNear(p, w.rng)]) { const d = hyp(e.x - p.x, e.y - p.y); let da = ang(p, e) - p.dir; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (d < bd && da < .5) { bd = d; t = e; } }
    if (t) chain(p, hx, hy, t, w.chain, w.dmg); else fx.push({k:'bolt', pts:[[hx, hy], [hx + Math.cos(p.dir) * 220, hy + Math.sin(p.dir) * 220]], life:.12});
  } else {
    shoot(p, hx, hy, p.dir + R(-w.sp, w.sp), {...w, r:w.boom ? 10 : 5});
    if (w.kind === 'bullet') fx.push({k:'flash', x:hx, y:hy, life:.05});
  }
}
function chain(p, x, y, t, n, dmg) {
  const hit = [t], pts = [[x, y], [t.x, t.y]]; damage(t, dmg, p); let c = t;
  for (let i = 1; i < n; i++) { let b = null, bd = 240; for (const e of enemiesOf(c, 240)) { if (e === p || hit.includes(e)) continue; const d = hyp(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; b = e; } } if (!b) break; hit.push(b); pts.push([b.x, b.y]); damage(b, dmg * .8, p); c = b; }
  fx.push({k:'bolt', pts, life:.18});
}
function boom(x, y, r, dmg, src) {
  fx.push({k:'boom', x, y, r, life:.4}); burst(x, y, '#ff5a36', 16, r * 3); burst(x, y, '#ffd23f', 10, r * 2);
  if (src === me || hyp(me.x - x, me.y - y) < 500) shake = Math.max(shake, 4);
  for (const t of [...enemiesOf({x, y}, r + 60), ...boxesNear({x, y}, r + 30)]) if (t !== src && hyp(t.x - x, t.y - y) < r + (t.r || 20)) damage(t, dmg, src);
}
function useSkill(p) {
  if (!p.alive || p.scd > 0) return;
  const c = CLS[p.cls]; p.scd = c.skc * (1 - .12 * (p.ab.cool || 0)); p.spawn = 0;
  if (c.sk === 'blink') {
    burst(p.x, p.y, '#ff9a3a', 14); let d = 0;
    for (let s = 20; s <= 300; s += 20) { const x = p.x + Math.cos(p.dir) * s, y = p.y + Math.sin(p.dir) * s; if (x < 30 || y < 30 || x > MAP - 30 || y > MAP - 30) break; if (freeAt(x, y, p.r)) d = s; }
    p.x += Math.cos(p.dir) * d; p.y += Math.sin(p.dir) * d; burst(p.x, p.y, '#ff5a36', 18); fx.push({k:'ring', x:p.x, y:p.y, r:60, life:.3, col:'#ff9a3a'});
  }
  if (c.sk === 'heal') { p.hp = Math.min(maxHp(p), p.hp + 35); p.hot = 4; fx.push({k:'ring', x:p.x, y:p.y, r:110, life:.5, col:'#9df0a8'}); burst(p.x, p.y, '#9df0a8', 18, 160); if (p === me) txt(p.x, p.y, '+35', '#5fef7a'); }
  if (c.sk === 'grenade') { const dist = p.aimD ? clamp(p.aimD, 120, 520) : 380; fx.push({k:'nade', sx:p.x, sy:p.y, tx:p.x + Math.cos(p.dir) * dist, ty:p.y + Math.sin(p.dir) * dist, x:p.x, y:p.y, z:0, t:0, life:.75, src:p}); }
  if (c.sk === 'charge') { p.charge = .32; p.hitSet = new Set(); }
}
function abilities(p, dt) {
  const ab = p.ab, T = p.t, tick = (k, iv) => { T[k] = (T[k] || 0) - dt; if (T[k] <= 0) { T[k] = iv; return true; } };
  if (ab.regen) p.hp = Math.min(maxHp(p), p.hp + ab.regen * 1.4 * dt);
  if (p.hot > 0) { p.hot -= dt; p.hp = Math.min(maxHp(p), p.hp + 8 * dt); }
  if (ab.fireball && tick('fireball', 2.5 - .28 * ab.fireball)) { const t = nearest(p, 520); if (t) shoot(p, p.x, p.y, ang(p, t), {spd:600, life:1, dmg:14 + 6 * ab.fireball, r:10, boom:55 + 5 * ab.fireball, kind:'fire'}); }
  if (ab.bolt && tick('bolt', 3.3 - .33 * ab.bolt)) { const t = nearest(p, 460); if (t) chain(p, p.x, p.y, t, 1 + ab.bolt, 14 + 6 * ab.bolt); }
  if (ab.nova && tick('nova', 4.6 - .45 * ab.nova)) { const r = 120 + 18 * ab.nova; fx.push({k:'ring', x:p.x, y:p.y, r, life:.4, col:'#9ff0ff'}); for (const t of [...enemiesOf(p, r + 60), ...boxesNear(p, r)]) if (hyp(t.x - p.x, t.y - p.y) < r + (t.r || 20)) { damage(t, 10 + 5 * ab.nova, p); t.slow = 1.6; } }
  if (ab.meteor && tick('meteor', 6.2 - .7 * ab.meteor)) { const ts = enemiesOf(p, 720); if (ts.length) { const t = pick(ts); fx.push({k:'met', x:t.x + R(-30, 30), y:t.y + R(-30, 30), life:.9, src:p, dmg:34 + 12 * ab.meteor}); } }
  if (ab.orbit) {
    const list = [...enemiesOf(p, 120), ...boxesNear(p, 110)];
    for (let i = 0; i < ab.orbit; i++) {
      const a = clock * 3.2 + i * TAU / ab.orbit, ox = p.x + Math.cos(a) * 72, oy = p.y + Math.sin(a) * 72;
      for (const t of list) if (hyp(t.x - ox, t.y - oy) < (t.r || 22) + 11) { t._oh = t._oh || {}; if (clock - (t._oh[p.id] || -9) > .45) { t._oh[p.id] = clock; damage(t, 8 + 4 * ab.orbit, p); } }
    }
  }
}
function collide(e) {
  for (const o of query(e.x - e.r - 40, e.y - e.r - 40, e.x + e.r + 40, e.y + e.r + 40)) {
    if (o.r != null) { const d = hyp(e.x - o.x, e.y - o.y), m = o.r + e.r; if (d < m && d > 0) { e.x = o.x + (e.x - o.x) / d * m; e.y = o.y + (e.y - o.y) / d * m; e.bump = 1; } }
    else {
      const cx = clamp(e.x, o.x0, o.x1), cy = clamp(e.y, o.y0, o.y1), dx = e.x - cx, dy = e.y - cy, d = hyp(dx, dy);
      if (d < e.r) {
        if (d > 0) { e.x = cx + dx / d * e.r; e.y = cy + dy / d * e.r; }
        else { const l = e.x - o.x0, r = o.x1 - e.x, t = e.y - o.y0, b = o.y1 - e.y, m = Math.min(l, r, t, b); if (m === l) e.x = o.x0 - e.r; else if (m === r) e.x = o.x1 + e.r; else if (m === t) e.y = o.y0 - e.r; else e.y = o.y1 + e.r; }
        e.bump = 1;
      }
    }
  }
  e.x = clamp(e.x, e.r, MAP - e.r); e.y = clamp(e.y, e.r, MAP - e.r);
}

/* ---------- ボット ---------- */
function botThink(p) {
  const hpR = p.hp / maxHp(p), weak = p.wt === 0 && p.lv < 4; p.tgt = null;
  const foes = P.filter(q => q.alive && q !== p && q.spawn <= 0 && near(q, p, 560));
  const foe = nearest(p, weak ? 260 : 520, foes);
  const scary = nearest(p, 200, mobs.filter(m => near(m, p, 220)));
  if (scary && (hpR < .35 || ((scary.k === 'golem' || scary.k === 'dragon') && p.lv < 8))) { const a = ang(scary, p); p.goal = {x:p.x + Math.cos(a) * 300, y:p.y + Math.sin(a) * 300}; return; }
  const lt = loot.filter(l => near(l, p, 900) && wantLoot(p, l.it)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0];
  if (lt && hyp(lt.x - p.x, lt.y - p.y) < (weak ? 900 : 420) && !(foe && hyp(foe.x - p.x, foe.y - p.y) < 220)) { p.goal = {x:lt.x, y:lt.y}; return; }
  if (foe && (hpR > .45 || hyp(foe.x - p.x, foe.y - p.y) < 160)) { p.tgt = foe; return; }
  if (foe && hpR <= .45) { const a = ang(foe, p); p.goal = {x:p.x + Math.cos(a) * 320, y:p.y + Math.sin(a) * 320}; if (CLS[p.cls].sk === 'heal' || CLS[p.cls].sk === 'blink') { p.dir = a; useSkill(p); } else if (p.dcd <= 0) { p.dash = .2; p.dcd = 2.4; } return; }
  const mob = nearest(p, 420, mobs.filter(m => near(m, p, 440) && (m.k !== 'golem' || hpR > .6) && (m.k !== 'dragon' || p.lv >= 12)));
  if (mob) { p.tgt = mob; return; }
  if (weak || Math.random() < .5) { const b = nearest(p, 700, boxesNear(p, 700)); if (b) { p.tgt = b; return; } }
  if (!p.goal || hyp(p.goal.x - p.x, p.goal.y - p.y) < 60 || p.bump) {
    const b = Math.random() < .5 ? pick(buildings) : null;
    p.goal = b && hyp(b.door.x - p.x, b.door.y - p.y) < 2500 ? {x:b.door.x, y:b.door.y - 60} : {x:clamp(p.x + R(-1200, 1200), 200, MAP - 200), y:clamp(p.y + R(-1200, 1200), 200, MAP - 200)};
  }
}

/* ---------- 入力 ---------- */
const keys = {}, inp = {mx:0, my:0, ax:0, ay:0, fire:false, tap:false, auto:false};
let mouse = null; const sticks = {};

/* ---------- 更新 ---------- */
function update(dt) {
  clock += dt; shake = Math.max(0, shake - dt * 20); bossT -= dt;
  if (bossT <= 0 && !mobs.some(m => m.k === 'dragon')) { const m = spawnMob('dragon'); bossT = m ? 0 : 1; if (m) { msg('ドラゴン出現！', 'ミニマップの赤い印', 2.2); feed('ドラゴンが現れた'); } }
  for (const q of respawnQ) if (clock > q.at && !q.done && P.every(p => !p.alive || hyp(p.x - q.h.x, p.y - q.h.y) > 120)) { placeBox(q.h.k, q.h.x, q.h.y, q.bld); q.done = 1; }
  respawnQ = respawnQ.filter(q => !q.done);
  for (const p of P) if (p.bot && !p.alive && clock - p.deadAt > 5) { spawnPlayer(p, pick(Object.keys(CLS))); if (Math.random() < .4) gainXP(p, R(0, 300) | 0); }

  for (const p of P) {
    if (!p.alive) continue;
    for (const k of ['cd', 'scd', 'dcd', 'spawn', 'dash', 'slow', 'flash', 'think', 'charge', 'swing']) p[k] -= dt;
    abilities(p, dt);
    let mx = 0, my = 0;
    if (!p.bot) {
      mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + inp.mx; my = (keys.s ? 1 : 0) - (keys.w ? 1 : 0) + inp.my;
      if (mouse) { const wx = cam.x + (mouse.x / PX - BW / 2) / S, wy = (cam.y * K + (mouse.y / PX - BH / 2) / S + 30) / K; p.dir = Math.atan2(wy - p.y, wx - p.x); p.aimD = hyp(wx - p.x, wy - p.y); }
      if (inp.fire || inp.tap) {
        inp.tap = false;
        if (inp.auto) { const w = weapon(p), range = w.melee ? w.rng + p.r + 26 : w.rng || w.spd * w.life; const t = nearest(p, range) || nearest(p, range, boxesNear(p, range)); if (t) { p.dir = ang(p, t); p.aimD = hyp(t.x - p.x, t.y - p.y); } }
        else if (inp.ax || inp.ay) { p.dir = Math.atan2(inp.ay, inp.ax); p.aimD = 380; }
        attack(p);
      }
    } else {
      if (p.think <= 0) { botThink(p); p.think = R(.2, .4); if (Math.random() < .15) p.strafe *= -1; }
      p.bump = 0; const t = p.tgt;
      if (t && (t.alive === false || t.dead)) p.tgt = null;
      if (p.tgt) {
        const w = weapon(p), d = hyp(t.x - p.x, t.y - p.y), rng = w.melee ? w.rng + (t.r || 22) : w.chain ? w.rng : w.spd * w.life;
        const want = w.melee ? 0 : t.t === 'box' ? 70 : Math.min(rng * .6, 360), a = ang(p, t) + R(-.12, .12); p.dir = a; p.aimD = d;
        const fw = d > want + 30 ? 1 : d < want - 40 ? -1 : 0, st = t.kind === 'pl' ? .7 : 0;
        mx = Math.cos(a) * fw + Math.cos(a + TAU / 4) * p.strafe * st; my = Math.sin(a) * fw + Math.sin(a + TAU / 4) * p.strafe * st;
        if (d < rng + 10) attack(p);
        if (t.kind && p.scd <= 0) { const sk = CLS[p.cls].sk; if ((sk === 'grenade' && d < 460 && d > 120) || (sk === 'charge' && d < 280) || (sk === 'blink' && d > 450 && t.kind === 'pl')) useSkill(p); }
      } else if (p.goal) { const a = ang(p, p.goal); mx = Math.cos(a); my = Math.sin(a); if (!WB[p.cls].melee) p.dir = a; }
    }
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    if (l > .1 && !p.bot && !inp.fire && !mouse) p.dir = Math.atan2(my, mx);
    let s = spd(p);
    if (p.dash > 0) { s *= 3.2; if (l < .1) { mx = Math.cos(p.dir); my = Math.sin(p.dir); } }
    if (p.charge > 0) {
      s *= 3.6; mx = Math.cos(p.dir); my = Math.sin(p.dir);
      for (const t of [...enemiesOf(p, 90), ...boxesNear(p, 80)]) if (!p.hitSet.has(t) && hyp(t.x - p.x, t.y - p.y) < (t.r || 24) + p.r + 14) { p.hitSet.add(t); damage(t, 38 * TIER[p.wt].m, p); burst(t.x, t.y, '#dfe6ef', 8); }
      fx.push({k:'ghost', x:p.x, y:p.y, skin:p.skin, f:Math.cos(p.dir) < 0, life:.2});
    }
    p.x += mx * s * dt; p.y += my * s * dt; collide(p);
    p.moving = l > .1 || p.dash > 0; p.walk += p.moving ? s * dt * .03 : 0;
    if (p.dash > 0 && Math.random() < .6) fx.push({k:'ghost', x:p.x, y:p.y, skin:p.skin, f:Math.cos(p.dir) < 0, life:.2});
    for (const l2 of loot) if (!l2.dead && near(l2, p, 40) && hyp(l2.x - p.x, l2.y - p.y) < p.r + 18 && wantLoot(p, l2.it)) takeLoot(p, l2);
  }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (!a.alive || !b.alive || !near(a, b, 40)) continue; const d = hyp(b.x - a.x, b.y - a.y), m = a.r + b.r; if (d < m && d > 0) { const k = (m - d) / 2 / d, dx = (b.x - a.x) * k, dy = (b.y - a.y) * k; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy; } }
  for (const m of mobs) {
    const M = MOB[m.k]; m.cd -= dt; m.slow -= dt; m.flash -= dt;
    let t = null, bd = M.ag; for (const q of P) { if (!q.alive || !near(q, m, M.ag)) continue; const d = hyp(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; t = q; } }
    let tx = m.wx, ty = m.wy, sp = M.spd * (m.slow > 0 ? .45 : 1);
    if (m.slam) {
      sp = 0;
      m.slam.time -= dt;
      if (m.slam.time <= 0) {
        const {x, y, r} = m.slam;
        boom(x, y, r, 34, m);
        m.slam = null;
        m.cd = m.hp < m.max * .45 ? 1.3 : 2.2;
      }
    } else if (t) {
      tx = t.x; ty = t.y;
      if (M.shoot) { if (bd < 260) { const a = ang(t, m); tx = m.x + Math.cos(a) * 100; ty = m.y + Math.sin(a) * 100; } else if (bd < 380) sp = 0; if (m.cd <= 0 && bd < 420) { shoot(m, m.x, m.y, ang(m, t) + R(-.06, .06), {spd:520, life:.9, dmg:M.dmg, r:4, kind:'arrow'}); m.cd = 1.5; } }
      else if (M.boss) {
        if (m.cd <= 0 && bd < 580) {
          m.face = t.x < m.x ? -1 : 1;
          sp = 0;
          if (m.lastAttack !== 'slam') {
            const duration = m.hp < m.max * .45 ? .85 : 1.15;
            m.slam = {x:t.x, y:t.y, r:m.hp < m.max * .45 ? 215 : 175, duration, time:duration};
            m.lastAttack = 'slam';
          } else {
            const a = ang(m, t);
            for (let k = -2; k <= 2; k++) shoot(m, m.x, m.y, a + k * .21, {spd:420, life:1.6, dmg:22, r:13, boom:60, kind:'dragonfire'});
            m.lastAttack = 'fire';
            m.cd = 2.4;
          }
        }
        if (bd < m.r + t.r + 8 && (m.bite || 0) < clock) { damage(t, M.dmg, m); m.bite = clock + 1; }
      }
      else if (bd < m.r + t.r + 6 && m.cd <= 0) { damage(t, M.dmg, m); m.cd = .9; }
    } else { sp *= .45; if (hyp(tx - m.x, ty - m.y) < 20) { m.wx = clamp(m.hx + R(-300, 300), 50, MAP - 50); m.wy = clamp(m.hy + R(-300, 300), 50, MAP - 50); } }
    const a = Math.atan2(ty - m.y, tx - m.x); if (sp > 0) m.face = Math.cos(a) < 0 ? -1 : 1;
    m.x += Math.cos(a) * sp * dt; m.y += Math.sin(a) * sp * dt;
    if (!M.boss && m.k !== 'bat') collide(m); else { m.x = clamp(m.x, 60, MAP - 60); m.y = clamp(m.y, 60, MAP - 60); }
  }
  mobs = mobs.filter(m => !m.dead);
  if (mobs.length < 230 && Math.random() < dt * 4) spawnMob();
  for (const b of bul) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let hit = null;
    if (b.kind !== 'dragonfire') for (const o of query(b.x - 50, b.y - 50, b.x + 50, b.y + 50)) if (hitStatic(o, b.x, b.y, b.r)) { hit = o; break; }
    if (!hit) for (const t of P) if (t.alive && t !== b.own && near(t, b, 60) && hyp(t.x - b.x, t.y - b.y) < t.r + b.r) { hit = t; break; }
    if (!hit && b.own.kind !== 'mob') for (const t of mobs) if (near(t, b, 90) && hyp(t.x - b.x, t.y - b.y) < t.r + b.r) { hit = t; break; }
    if (hit || b.life <= 0) {
      b.dead = 1;
      if (b.boom) boom(b.x, b.y, b.boom, b.dmg, b.own);
      else if (hit && (hit.kind || hit.t === 'box')) { damage(hit, b.dmg, b.own); if (b.slow) hit.slow = 1.4; burst(b.x, b.y, '#fff2a8', 4, 120); }
      else if (hit) burst(b.x, b.y, '#d8d0c0', 3, 90);
    }
  }
  bul = bul.filter(b => !b.dead);
  for (const l of loot) if (clock - l.born > 90) l.dead = 1;
  loot = loot.filter(l => !l.dead);
  for (const o of orbs) {
    let t = null, bd = 130; for (const p of P) { if (!p.alive || !near(p, o, 130)) continue; const d = hyp(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; t = p; } }
    if (t) { const a = ang(o, t); o.x += Math.cos(a) * 480 * dt; o.y += Math.sin(a) * 480 * dt; if (bd < t.r + 8) { o.dead = 1; gainXP(t, o.v); } }
  }
  orbs = orbs.filter(o => !o.dead); if (orbs.length > 1500) orbs.splice(0, orbs.length - 1500);
  for (const f of fx) {
    f.life -= dt;
    if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .92; f.vy *= .92; f.z = Math.max(0, f.z + f.vz * dt); f.vz -= 600 * dt; }
    if (f.k === 'txt') f.z += 40 * dt;
    if (f.k === 'met' && f.life <= 0) boom(f.x, f.y, 95, f.dmg, f.src);
    if (f.k === 'nade') { f.t += dt; const k = Math.min(1, f.t / .75); f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k; f.z = Math.sin(k * Math.PI) * 120; if (f.life <= 0) boom(f.tx, f.ty, 125, 48 * TIER[f.src.wt].m, f.src); }
  }
  fx = fx.filter(f => f.life > 0); if (fx.length > 900) fx.splice(0, fx.length - 900);
  for (const b of buildings) { const inside = me.alive && me.x > b.x0 && me.x < b.x1 && me.y > b.y0 && me.y < b.y1; b.roofA += ((inside ? 0 : 1) - b.roofA) * Math.min(1, dt * 8); }
}

/* ---------- 描画（ドット） ---------- */
let OX = 0, OY = 0;
const X = x => Math.round(OX + x * S), Y = (y, z = 0) => Math.round(OY + (y * K - z) * S);
const shadows = {};
function shadow(x, y, w) {
  w = Math.max(4, w | 0); if (!shadows[w]) { const h = Math.max(2, Math.round(w * .38)), c = A.mk(w, h), g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < h; i++) { const t = (i + .5) / h * 2 - 1, hw = Math.round(w / 2 * Math.sqrt(1 - t * t)); g.fillRect(w / 2 - hw, i, hw * 2, 1); } shadows[w] = c; }
  const c = shadows[w]; bx.drawImage(c, X(x) - (w >> 1), Y(y) - (c.height >> 1));
}
function pixRing(cx, cy, r, col, k = K, th = 1) { bx.fillStyle = col; const n = Math.max(12, r * 6 | 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; for (let t = 0; t < th; t++) bx.fillRect(Math.round(cx + Math.cos(a) * (r - t)), Math.round(cy + Math.sin(a) * (r - t) * k), 1, 1); } }
function pixDisc(cx, cy, r, col, k = K) { bx.fillStyle = col; const ry = Math.max(1, Math.round(r * k)); for (let y = -ry; y <= ry; y++) { const hw = Math.round(r * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))); bx.fillRect(Math.round(cx) - hw, Math.round(cy) + y, hw * 2 + 1, 1); } }
function pixLine(x0, y0, x1, y1, col, w = 1) { bx.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) bx.fillRect(Math.round(x0 + (x1 - x0) * i / n - (w >> 1)), Math.round(y0 + (y1 - y0) * i / n - (w >> 1)), w, w); }
const OV = []; // 高解像度で上に描く文字
const otext = (x, y, s, col, size = 12, center = true) => OV.push({x, y, s, col, size, center});

function drawChar(p) {
  const sp = A.chars[p.skin], left = Math.cos(p.dir) < 0, fi = p.moving ? (p.walk | 0) % 4 : 0;
  const x = X(p.x), y = Y(p.y), bob = p.moving && fi % 2 ? -1 : 0;
  shadow(p.x, p.y, 18);
  if (p === me) pixRing(x, y + 1, 10, '#dcff57', .38);
  if (p.spawn > 0 && (clock * 8 | 0) % 2) pixRing(x, y - 11, 15, '#ffffff', 1.15);
  if (p.ab.orbit) drawOrbs(p, true);
  const wimg = A.weapons[p.cls][p.wt], back = Math.sin(p.dir) < -.35;
  const drawW = () => {
    bx.save(); const hx = x + (left ? -5 : 5), hy = y - 10 + bob;
    let a = Math.atan2(Math.sin(p.dir) * K, Math.cos(p.dir));
    if (p.swing > 0) a += (left ? 1 : -1) * (p.swing / .18 - .5) * 2.2;
    bx.translate(hx, hy); bx.rotate(a); if (left) bx.scale(1, -1);
    bx.drawImage(wimg, -3, -(wimg.height >> 1)); bx.restore();
  };
  if (back) drawW();
  const img = p.flash > 0 ? (left ? sp.WL : sp.WR)[fi] : (left ? sp.L : sp.R)[fi];
  bx.drawImage(img, x - img.width / 2, y - img.height + bob);
  if (p.armor) { bx.fillStyle = ARM[p.armor].c; bx.fillRect(x - 8, y - 11 + bob, 1, 2); bx.fillRect(x + 7, y - 11 + bob, 1, 2); }
  if (!back) drawW();
  if (p.ab.orbit) drawOrbs(p, false);
  // HPバー
  const hr = clamp(p.hp / maxHp(p), 0, 1), bw = 19, by = y - img.height - 5;
  bx.fillStyle = A.OUT; bx.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 4);
  bx.fillStyle = '#3a2a3a'; bx.fillRect(x - bw / 2, by, bw, 2);
  bx.fillStyle = p === me ? (hr < .3 ? '#ff4d5e' : '#5fef7a') : hr < .3 ? '#ff4d5e' : '#ff9a5e'; bx.fillRect(x - bw / 2, by, Math.ceil(bw * hr), 2);
  if (p.armor) { bx.fillStyle = ARM[p.armor].c; bx.fillRect(x - bw / 2, by + 2, Math.ceil(bw * p.armor / 3), 1); }
  OV.push({k:'plate', x, y:by - 1, p});
}
function drawOrbs(p, behind) { for (let i = 0; i < p.ab.orbit; i++) { const a = clock * 3.2 + i * TAU / p.ab.orbit; if ((Math.sin(a) < 0) !== behind) continue; bx.drawImage(A.orb, X(p.x + Math.cos(a) * 72) - 2, Y(p.y + Math.sin(a) * 72, 30) - 2); } }
function drawMob(m) {
  const set = A.mobs[m.k], M = MOB[m.k], x = X(m.x), y = Y(m.y);
  let fi = 0, z = 0;
  if (m.k === 'slime') fi = (clock * 3 + m.ph) % 2 | 0;
  if (m.k === 'bat') { fi = (clock * 10 + m.ph) % 2 | 0; z = 40 + Math.sin(clock * 4 + m.ph) * 6; }
  if (m.k === 'skel') fi = (clock * 4 + m.ph) % 2 | 0;
  if (m.k === 'dragon') { fi = (clock * 3) % 2 | 0; z = 70 + Math.sin(clock * 2) * 8; }
  const img = m.flash > 0 ? set.W[fi] : (m.face < 0 ? set.L : set.R)[fi];
  shadow(m.x, m.y, m.k === 'dragon' ? 40 : m.k === 'golem' ? 18 : m.k === 'bat' ? 8 : 12);
  const ix = x - (img.width >> 1), iy = Y(m.y, z) - img.height;
  if (m.slow > 0) { bx.globalAlpha = .65; } bx.drawImage(img, ix, iy); bx.globalAlpha = 1;
  if (m.slow > 0) { bx.fillStyle = 'rgba(160,230,255,.5)'; bx.fillRect(ix + 2, iy + 2, img.width - 4, img.height - 4); }
  if (m.hp < m.max) { const w = Math.max(10, img.width - 4); bx.fillStyle = A.OUT; bx.fillRect(x - w / 2 - 1, iy - 4, w + 2, 3); bx.fillStyle = '#ff9a3a'; bx.fillRect(x - w / 2, iy - 3, Math.ceil(w * m.hp / m.max), 1); }
  if (M.boss) OV.push({k:'boss', x, y:iy - 6});
}
function drawStatic(o) {
  if (o.t === 'tree') { const img = A.trees[o.v]; shadow(o.x + 8, o.y + 4, 22); bx.drawImage(img, X(o.x) - 15, Y(o.y) - img.height + 2); }
  else if (o.t === 'rock') { const img = A.rocks[o.v]; bx.drawImage(img, X(o.x) - 10, Y(o.y) - 10); }
  else if (o.t === 'wall') {
    const x0 = X(o.x0), x1 = X(o.x1), yt = Y(o.y0, o.H), yf = Y(o.y1, o.H), yb = Y(o.y1), w = x1 - x0;
    const fade = o.b.roofA < .95 && o.y1 > o.b.y1 - 30; if (fade) bx.globalAlpha = .4;
    const br = brick(); if (br.setTransform && typeof DOMMatrix === 'function') br.setTransform(new DOMMatrix().translate(OX, OY)); bx.fillStyle = br; bx.fillRect(x0, yf, w, yb - yf);
    bx.fillStyle = '#ddd2bc'; bx.fillRect(x0, yt, w, yf - yt); bx.fillStyle = '#efe6d2'; bx.fillRect(x0, yt, w, 1);
    bx.fillStyle = A.OUT; bx.fillRect(x0 - 1, yt - 1, w + 2, 1); bx.fillRect(x0 - 1, yb, w + 2, 1); bx.fillRect(x0 - 1, yt, 1, yb - yt); bx.fillRect(x1, yt, 1, yb - yt); bx.fillRect(x0, yf, w, 1);
    bx.globalAlpha = 1;
  } else if (o.t === 'box') {
    const img = A.boxes[o.k]; bx.drawImage(img, X(o.x) - (img.width >> 1), Y(o.y1) - img.height + 1);
    if (o.hp < o.max) { bx.fillStyle = A.OUT; bx.fillRect(X(o.x) - 6, Y(o.y1) - img.height - 4, 12, 3); bx.fillStyle = '#ffcf4a'; bx.fillRect(X(o.x) - 5, Y(o.y1) - img.height - 3, Math.ceil(10 * o.hp / o.max), 1); }
  }
}
function drawRoof(b) {
  if (b.roofA < .03) return; bx.globalAlpha = b.roofA;
  const x0 = X(b.x0) - 2, x1 = X(b.x1) + 2, y0 = Y(b.y0, b.H) - 4, y1 = Y(b.y1, b.H) + 2, w = x1 - x0;
  const rp = roofPat(b.col); if (rp.setTransform && typeof DOMMatrix === 'function') rp.setTransform(new DOMMatrix().translate(OX, OY)); bx.fillStyle = rp; bx.fillRect(x0, y0, w, y1 - y0);
  bx.fillStyle = 'rgba(255,255,255,.18)'; bx.fillRect(x0, y0 + 1, w, 1);
  bx.fillStyle = 'rgba(0,0,0,.35)'; bx.fillRect(x0, y1, w, 2);
  const mid = Math.round((y0 + y1) / 2); bx.fillStyle = 'rgba(0,0,0,.2)'; bx.fillRect(x0, mid, w, 1);
  bx.fillStyle = A.OUT; bx.fillRect(x0 - 1, y0 - 1, w + 2, 1); bx.fillRect(x0 - 1, y1 + 2, w + 2, 1); bx.fillRect(x0 - 1, y0, 1, y1 - y0 + 2); bx.fillRect(x1, y0, 1, y1 - y0 + 2);
  // 煙突
  const cx = x0 + (w * .72 | 0); bx.fillStyle = '#8f8068'; bx.fillRect(cx, y0 - 6, 5, 8); bx.fillStyle = A.OUT; bx.fillRect(cx - 1, y0 - 7, 7, 1); bx.fillRect(cx - 1, y0 - 6, 1, 7); bx.fillRect(cx + 5, y0 - 6, 1, 7);
  bx.globalAlpha = 1;
}
function drawLoot(l) {
  const it = l.it, x = X(l.x), y = Y(l.y), bob = Math.round(Math.sin(clock * 4 + l.x) * 1.5), col = lootCol(it);
  // 光の柱
  bx.globalAlpha = .28 + Math.sin(clock * 5 + l.x) * .08; bx.fillStyle = col; bx.fillRect(x - 1, y - 30, 3, 28); bx.globalAlpha = .5; bx.fillRect(x, y - 30, 1, 28); bx.globalAlpha = 1;
  pixRing(x, y, 6, col, .5);
  const img = it.a ? A.armor[it.a] : A.potion;
  bx.drawImage(img, x - (img.width >> 1), y - img.height - 3 + bob);
  if (me.alive && near(l, me, 300)) OV.push({k:'loot', x, y:y - img.height - 6 + bob, s:lootName(it), col});
}

function draw() {
  if (me.alive) { cam.x += (me.x - cam.x) * .15; cam.y += (me.y - cam.y) * .15; }
  else cam.x += Math.sin(clock * .1) * .6;
  const sx = shake > .5 && !reducedMotion.matches ? Math.round(R(-shake, shake)) : 0, sy = shake > .5 && !reducedMotion.matches ? Math.round(R(-shake, shake)) : 0;
  OX = Math.round(BW / 2 - cam.x * S) + sx; OY = Math.round(BH / 2 - cam.y * K * S) + sy; OV.length = 0;
  // 海と砂浜
  bx.fillStyle = '#244d60'; bx.fillRect(0, 0, BW, BH);
  bx.fillStyle = '#3a6a79'; for (let i = 0; i < 40; i++) { const wx = ((i * 97 + clock * 6) % (BW + 20)) - 10, wy = (i * 53) % BH; bx.fillRect(wx | 0, wy, 4, 1); }
  bx.fillStyle = '#b8ae86'; bx.fillRect(OX - 6, OY - 5, Math.ceil(MAP * S) + 12, Math.ceil(MAP * K * S) + 10);
  bx.fillStyle = '#8d8060'; bx.fillRect(OX - 6, OY + Math.ceil(MAP * K * S) + 3, Math.ceil(MAP * S) + 12, 2);
  // 地面（事前描画から切り出し）
  const gx = Math.max(0, -OX), gy = Math.max(0, -OY), gw = Math.min(groundC.width - gx, BW - Math.max(0, OX)), gh = Math.min(groundC.height - gy, BH - Math.max(0, OY));
  if (gw > 0 && gh > 0) bx.drawImage(groundC, gx, gy, gw, gh, Math.max(0, OX), Math.max(0, OY), gw, gh);
  const hw = BW / S / 2 + 200, hh = BH / S / K / 2 + 200, x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh + 300;
  const vis = o => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
  // ドラゴンの着弾地点と、着弾までの進行を表示
  for (const m of mobs) if (m.slam && vis(m.slam)) {
    const {x, y, r, time, duration} = m.slam;
    const radius = Math.round(r * S);
    pixDisc(X(x), Y(y), radius, 'rgba(197, 49, 60, .42)');
    pixRing(X(x), Y(y), radius, '#ff9a83', K, 2);
    pixDisc(X(x), Y(y), Math.round(radius * (1 - time / duration)), 'rgba(255, 138, 91, .45)');
  }
  // 地面の上の物
  for (const o of orbs) if (vis(o)) { const g = A.gem[o.v > 9 ? 1 : 0], b = Math.round(Math.sin(clock * 5 + o.x) * 1); bx.drawImage(g, X(o.x) - (g.width >> 1), Y(o.y) - g.height - 1 + b); }
  for (const f of fx) {
    if (f.k === 'ring') pixRing(X(f.x), Y(f.y), Math.round(f.r * S * (1.2 - f.life)), f.col, K, 2);
    if (f.k === 'met') { const k = 1 - f.life / .9; pixRing(X(f.x), Y(f.y), Math.round(95 * S * k), '#ff3a1a', K, 1); bx.globalAlpha = .25; pixDisc(X(f.x), Y(f.y), Math.round(95 * S * k), '#ff3a1a'); bx.globalAlpha = 1; }
    if (f.k === 'lvup') pixRing(X(f.x), Y(f.y), Math.round(20 + (1 - f.life) * 40), '#ffcf4a', K, 2);
  }
  // 奥行きで並べて描く
  const L = [];
  for (const o of query(x0, y0, x1, y1)) L.push([o.t === 'tree' || o.t === 'rock' ? o.y : o.y1, 0, o]);
  for (const b of buildings) if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1 + 300) L.push([b.y1 + 1, 1, b]);
  for (const l of loot) if (vis(l)) L.push([l.y, 2, l]);
  for (const m of mobs) if (vis(m)) L.push([m.y + (m.k === 'bat' ? 30 : m.k === 'dragon' ? 120 : 0), 3, m]);
  for (const p of P) if (p.alive && vis(p)) L.push([p.y, 4, p]);
  for (const b of bul) if (vis(b)) L.push([b.y, 5, b]);
  for (const f of fx) if ((f.k === 'p' || f.k === 'nade' || f.k === 'ghost' || f.k === 'flash' || f.k === 'arc') && vis(f)) L.push([f.y + 1, 6, f]);
  L.sort((a, b) => a[0] - b[0]);
  for (const [, t, o] of L) {
    if (t === 0) drawStatic(o); else if (t === 1) drawRoof(o); else if (t === 2) drawLoot(o); else if (t === 3) drawMob(o); else if (t === 4) drawChar(o);
    else if (t === 5) {
      const x = X(o.x), z = o.kind === 'dragonfire' ? 60 : 28, y = Y(o.y, z);
      shadow(o.x, o.y, o.kind === 'dragonfire' ? 8 : 4);
      if (o.kind === 'fire') { const f = A.fireball[(clock * 12 | 0) % 2]; bx.drawImage(f, x - 2, y - 2); bx.fillStyle = '#ffb030'; bx.fillRect(Math.round(x - o.vx * .006), Math.round(y - o.vy * K * .006), 1, 1); }
      else if (o.kind === 'dragonfire') bx.drawImage(A.bigfire, x - 3, y - 3);
      else if (o.slow) bx.drawImage(A.icebolt, x - 2, y - 2);
      else { const l = hyp(o.vx, o.vy), ux = o.vx / l, uy = o.vy / l * K; pixLine(x - ux * 3, y - uy * 3, x, y, o.kind === 'arrow' ? '#e8e2d0' : '#fff2a8'); }
    } else {
      const f = o;
      if (f.k === 'p') { bx.globalAlpha = Math.min(1, f.life * 2); bx.fillStyle = f.col; bx.fillRect(X(f.x), Y(f.y, f.z), f.sz, f.sz); bx.globalAlpha = 1; }
      if (f.k === 'nade') { shadow(f.x, f.y, 4); bx.drawImage(A.nade, X(f.x) - 2, Y(f.y, f.z + 10) - 2); }
      if (f.k === 'ghost') { const sp = A.chars[f.skin]; bx.globalAlpha = f.life * 2.2; const img = (f.f ? sp.WL : sp.WR)[0]; bx.drawImage(img, X(f.x) - img.width / 2, Y(f.y) - img.height); bx.globalAlpha = 1; }
      if (f.k === 'flash') { bx.fillStyle = '#fff6b0'; bx.fillRect(X(f.x) - 1, Y(f.y, 28) - 1, 3, 3); }
      if (f.k === 'arc') { const n = 18, cx = X(f.x), cy = Y(f.y, 22), r = f.r * S; bx.fillStyle = f.col; bx.globalAlpha = f.life / .16; for (let i = 0; i <= n; i++) { const a = f.a - f.arc + 2 * f.arc * i / n; for (let t = 0; t < 3; t++) bx.fillRect(Math.round(cx + Math.cos(a) * (r - t * 1.5)), Math.round(cy + Math.sin(a) * (r - t * 1.5) * K), 1, 1); } bx.globalAlpha = 1; }
    }
  }
  for (const f of fx) {
    if (f.k === 'bolt') for (let i = 1; i < f.pts.length; i++) { const [ax, ay] = f.pts[i - 1], [cx, cy] = f.pts[i]; let px = X(ax), py = Y(ay, 28); for (let k = 1; k <= 5; k++) { const nx = X(ax + (cx - ax) * k / 5) + (k < 5 ? R(-3, 3) | 0 : 0), ny = Y(ay + (cy - ay) * k / 5, 28) + (k < 5 ? R(-3, 3) | 0 : 0); pixLine(px, py, nx, ny, '#fff36b', 2); pixLine(px, py, nx, ny, '#ffffff'); px = nx; py = ny; } }
    if (f.k === 'boom') { const k = 1 - f.life / .4, r = Math.round(f.r * S * (.4 + k * .8)); if (k < .35) pixDisc(X(f.x), Y(f.y, 10), r, k < .15 ? '#ffffff' : '#ffd23f'); pixRing(X(f.x), Y(f.y, 10), r, '#ff6a2a', K, 2); }
    if (f.k === 'met') { const k = 1 - f.life / .9, h = (1 - k) * 500; bx.drawImage(A.meteor, X(f.x + h * .3) - 7, Y(f.y, h) - 7); }
    if (f.k === 'txt') OV.push({k:'dmg', x:X(f.x), y:Y(f.y, f.z), s:f.s, col:f.col, big:f.big, a:Math.min(1, f.life * 3)});
  }
  // スティック表示
  for (const id in sticks) { const s = sticks[id], cx = s.ox / PX, cy = s.oy / PX; pixRing(cx, cy, Math.round(42 / PX), 'rgba(255,255,255,.55)', 1, 2); pixDisc(cx + s.dx / PX, cy + s.dy / PX, Math.round(17 / PX), s.side === 'L' ? 'rgba(255,255,255,.6)' : 'rgba(255,110,80,.75)', 1); }
  // 拡大して表示
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, BW * NPX, BH * NPX);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (me.alive && (me.flash > 0 || me.hp / maxHp(me) < .3)) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .3, VW / 2, VH / 2, Math.max(VW, VH) * .7); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(231,48,57,${me.flash > 0 ? .46 : .28})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  drawOverlay();
}
function outlined(s, x, y, col, size) {
  ctx.font = `${size}px ${FONT}`; const o = Math.max(1, Math.round(size / 12));
  ctx.fillStyle = '#120e1a'; for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o]]) ctx.fillText(s, x + dx, y + dy);
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function drawOverlay() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const fs = VH < 520 ? 10 : 12;
  for (const o of OV) {
    const x = Math.round(o.x * PX), y = Math.round(o.y * PX);
    if (o.k === 'plate') { const p = o.p; ctx.font = `${fs}px ${FONT}`; const lv = 'Lv' + p.lv, wl = ctx.measureText(lv).width, wn = ctx.measureText(p.name).width, x0 = x - (wl + 4 + wn) / 2; ctx.textAlign = 'left'; outlined(lv, x0, y, p.cls === 'knight' ? '#8fb0ff' : CLS[p.cls].col, fs); outlined(p.name, x0 + wl + 4, y, p === me ? '#ffcf4a' : '#ffffff', fs); ctx.textAlign = 'center'; }
    else if (o.k === 'loot') outlined(o.s, x, y, o.col, fs);
    else if (o.k === 'boss') outlined('ドラゴン', x, y, '#ff6a7a', fs + 3);
    else if (o.k === 'dmg') { ctx.globalAlpha = o.a; outlined('' + o.s, x, y, o.col, o.big ? fs * 1.7 : fs * 1.3); ctx.globalAlpha = 1; }
  }
}

/* ---------- HUD ---------- */
const ICON_URL = {};
for (const n of ['skull', 'trophy', 'crown', 'star', 'shield', 'heart']) ICON_URL[n] = A.url(A.pixelize(14, 14, g => { g.drawImage(A.glyph(n, 12, n === 'skull' ? '#ff6a7a' : n === 'heart' ? '#ff5a7a' : n === 'shield' ? '#cfd6de' : '#ffcf4a'), 1, 1); }));
const TILE_URL = {}; for (const [k, a] of Object.entries(AB)) TILE_URL[k] = A.url(A.tile(a.ic, a.c, a.dk));
const SK_URL = {}; for (const [k, c] of Object.entries(CLS)) SK_URL[k] = A.url(A.glyph(c.ic, 14));
const DASH_URL = A.url(A.glyph('dash', 14, '#f6d9a0'));
const WEP_URL = {}; for (const k in CLS) WEP_URL[k] = A.weapons[k].map(A.url);
const ARM_URL = [null, ...[1, 2, 3].map(i => A.url(A.armor[i]))];
const PORT_URL = {}, FULL_URL = {};
for (const cls in A.chars) {
  const sprite = A.chars[cls].R[0];
  const portrait = A.mk(16, 16);
  portrait.getContext('2d').drawImage(sprite, 3, 0, 16, 16, 0, 0, 16, 16);
  PORT_URL[cls] = A.url(portrait);
  FULL_URL[cls] = A.url(sprite);
}
$('dashI').src = DASH_URL;
document.querySelectorAll('[data-ic]').forEach(e => { e.src = ICON_URL[e.dataset.ic]; });

const mm = $('mm'), mg = mm.getContext('2d');
function drawMini() {
  const W = mm.width, k = W / MAP;
  mg.fillStyle = '#23393c'; mg.fillRect(0, 0, W, W);
  mg.fillStyle = '#2b4344'; for (let i = 0; i < W; i += 8) for (let j = (i / 8) % 2 * 8; j < W; j += 16) mg.fillRect(i, j, 8, 8);
  mg.fillStyle = '#748278'; for (const [a, b] of paths) { const n = 20; for (let i = 0; i <= n; i++) mg.fillRect(Math.round((a.x + (b.x - a.x) * i / n) * k), Math.round((a.y + (b.y - a.y) * i / n) * k), 1, 1); }
  for (const b of buildings) { const x = Math.round(b.x0 * k), y = Math.round(b.y0 * k), w = Math.max(2, Math.round((b.x1 - b.x0) * k)), h = Math.max(2, Math.round((b.y1 - b.y0) * k)); mg.fillStyle = A.OUT; mg.fillRect(x - 1, y - 1, w + 2, h + 2); mg.fillStyle = b.col; mg.fillRect(x, y, w, h); }
  const vw = Math.round(BW / S * k), vh = Math.round(BH / S / K * k), vx = Math.round(cam.x * k - vw / 2), vy = Math.round(cam.y * k - vh / 2);
  mg.fillStyle = 'rgba(255,255,255,.6)'; mg.fillRect(vx, vy, vw, 1); mg.fillRect(vx, vy + vh, vw, 1); mg.fillRect(vx, vy, 1, vh); mg.fillRect(vx + vw, vy, 1, vh + 1);
  const top = [...P].filter(p => p.alive).sort((a, b) => b.score - a.score)[0];
  if (top && top !== me) { const x = Math.round(top.x * k), y = Math.round(top.y * k); mg.fillStyle = A.OUT; mg.fillRect(x - 3, y - 3, 7, 5); mg.fillStyle = '#ffcf4a'; mg.fillRect(x - 2, y - 1, 5, 2); mg.fillRect(x - 2, y - 2, 1, 1); mg.fillRect(x, y - 2, 1, 1); mg.fillRect(x + 2, y - 2, 1, 1); }
  for (const m of mobs) if (m.k === 'dragon') { const x = Math.round(m.x * k), y = Math.round(m.y * k); mg.fillStyle = (clock * 4 | 0) % 2 ? '#ffffff' : A.OUT; mg.fillRect(x - 3, y - 3, 7, 7); mg.fillStyle = '#ff2a4a'; mg.fillRect(x - 2, y - 2, 5, 5); }
  if (me.alive) { const x = Math.round(me.x * k), y = Math.round(me.y * k); mg.fillStyle = A.OUT; mg.fillRect(x - 2, y - 2, 5, 5); mg.fillStyle = (clock * 3 | 0) % 2 ? '#ffffff' : '#ffcf4a'; mg.fillRect(x - 1, y - 1, 3, 3); }
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const fmt = v => { v = Math.floor(v); return v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(v); };
function drawLB() {
  const s = [...P].filter(p => p.alive).sort((a, b) => b.score - a.score), mi = s.indexOf(me);
  $('online').textContent = s.length + '人';
  const row = (p, i) => `<li class="${p === me ? 'me ' : ''}${i < 3 ? 'g' + (i + 1) : ''}"><span class="r">${i === 0 ? `<img class="pi" src="${ICON_URL.crown}" alt="1">` : i + 1}</span><span class="n" style="--cc:${CLS[p.cls].col}">${esc(p.name)}</span><span class="s">${fmt(p.score)}</span></li>`;
  let h = s.slice(0, 8).map(row).join(''); if (mi >= 8) h += row(me, mi);
  $('lbl').innerHTML = h;
}
let hc = '';
function hud(dt) {
  lbT -= dt; mmT -= dt;
  if (lbT <= 0) { drawLB(); lbT = .5; }
  if (mmT <= 0) { drawMini(); mmT = .15; }
  const boss = mobs.find(m => m.k === 'dragon' && !m.dead);
  $('bossHealth').hidden = !boss;
  $('objectiveName').textContent = boss ? 'ドラゴン出現中' : 'ドラゴン襲来まで';
  $('objectiveStatus').textContent = boss ? (boss.slam && near(boss.slam, me, 350) ? '範囲攻撃に注意' : 'ミニマップの赤い印') : Math.ceil(Math.max(0, bossT)) + ' 秒';
  if (boss) $('bossHealth').firstElementChild.style.width = clamp(boss.hp / boss.max * 100, 0, 100) + '%';
  const c = CLS[me.cls], mh = maxHp(me), w = weapon(me);
  setCd($('bSkill'), clamp(me.scd / (c.skc * (1 - .12 * (me.ab.cool || 0))), 0, 1), me.scd);
  setCd($('bDash'), clamp(me.dcd / 2.4, 0, 1), me.dcd);
  const s = [Math.ceil(me.hp), mh, me.lv, Math.floor(me.xp), me.armor, Math.floor(me.score), me.wt, me.skin, me.name, me.kills].join();
  if (s === hc) return; hc = s;
  $('nm').textContent = me.name; $('lv').textContent = 'Lv' + me.lv; $('portI').src = PORT_URL[me.skin];
  const hr = clamp(me.hp / mh, 0, 1); $('hpB').style.width = hr * 100 + '%'; $('hpBar').classList.toggle('low', hr < .3);
  $('hpT').textContent = Math.max(0, Math.ceil(me.hp)) + '/' + mh;
  $('xpB').style.width = clamp(me.xp / me.next, 0, 1) * 100 + '%';
  $('wImg').src = WEP_URL[me.cls][me.wt]; $('wSlot').style.setProperty('--rc', TIER[me.wt].c);
  $('wName').textContent = w.name; $('wName').style.color = TIER[me.wt].c; $('wTier').textContent = TIER[me.wt].n + ' ・ 攻撃 ' + Math.round(w.dmg * dmul(me));
  $('aSlot').classList.toggle('empty', !me.armor); $('aImg').src = me.armor ? ARM_URL[me.armor] : ARM_URL[1]; $('aSlot').style.setProperty('--rc', me.armor ? ARM[me.armor].c : '#3d3456');
  $('aTxt').textContent = me.armor ? '-' + ARM[me.armor].v * 100 + '%' : 'なし';
  $('score').textContent = fmt(me.score); $('kills').textContent = me.kills;
  $('skI').src = SK_URL[me.cls]; $('skN').textContent = c.skn;
  document.documentElement.style.setProperty('--meh', $('me').offsetHeight + 'px');
}
function setCd(el, f, sec) {
  const st = el._s || (el._s = {cd:el.querySelector('.cd'), sec:el.querySelector('.sec'), last:-1});
  const steps = Math.ceil(f * 12); if (steps === st.last) return; st.last = steps;
  st.cd.style.height = (steps / 12 * 100) + '%'; st.sec.textContent = f > 0 ? Math.ceil(sec) : '';
  el.classList.toggle('ready', f <= 0); el.classList.toggle('cool', f > 0);
}
function drawAbil() { $('abil').innerHTML = Object.entries(me.ab).map(([k, l]) => `<span class="ab" title="${AB[k].n}"><img src="${TILE_URL[k]}" alt="${AB[k].n}"><em>${'■'.repeat(l)}</em></span>`).join(''); hc = ''; }
function showLvl() {
  curPicks = choices(me); if (!curPicks.length) { pend = 0; $('lvl').hidden = true; return; }
  $('lvl').innerHTML = `<div class="tag">アビリティを選択${pend > 1 ? ' ×' + pend : ''}</div><div class="row">` + curPicks.map((k, i) => { const a = AB[k], l = me.ab[k] || 0; return `<button data-i="${i}" class="pf"><span class="key">${i + 1}</span>${l ? `<span class="lvt">Lv${l + 1}</span>` : '<span class="nw">NEW</span>'}<img src="${TILE_URL[k]}" alt=""><b>${a.n}</b><small>${a.d}</small></button>`; }).join('') + '</div>';
  $('lvl').hidden = false;
}
function choose(i) { if (!pend || !curPicks[i] || !me.alive) return; learn(me, curPicks[i]); pend--; drawAbil(); if (pend) showLvl(); else $('lvl').hidden = true; }
$('lvl').addEventListener('click', e => { const b = e.target.closest('button'); if (b && active()) choose(+b.dataset.i); });

/* ---------- ロビー ---------- */
let myCls = 'mage';
try { const sv = JSON.parse(localStorage.getItem('magigun') || '{}'); if (sv.name) $('name').value = sv.name; if (CLS[sv.cls]) myCls = sv.cls; } catch (e) {}
/* ---------- コレクション ---------- */
const costumes = Object.entries(A.costumes);
const profile = {tickets:2, unlocked:[], equipped:{}};
try {
  const saved = JSON.parse(localStorage.getItem('magigun-collection') || '{}');
  if (Number.isSafeInteger(saved.tickets) && saved.tickets >= 0) profile.tickets = saved.tickets;
  if (Array.isArray(saved.unlocked)) profile.unlocked = costumes.filter(([id]) => saved.unlocked.includes(id)).map(([id]) => id);
  for (const [id, costume] of costumes) {
    if (profile.unlocked.includes(id) && saved.equipped?.[costume.cls] === id) profile.equipped[costume.cls] = id;
  }
} catch {}
function refreshTickets() {
  $('homeTickets').textContent = profile.tickets + '枚';
  $('ticketCount').textContent = profile.tickets + '枚';
  $('drawCostume').disabled = profile.tickets === 0 || profile.unlocked.length === costumes.length;
}
function saveProfile() {
  try { localStorage.setItem('magigun-collection', JSON.stringify(profile)); } catch {}
  refreshTickets();
}
function grantTicket() { profile.tickets++; saveProfile(); }
const equippedSkin = cls => profile.equipped[cls] || cls;
function renderCollection() {
  refreshTickets();
  $('costumeList').innerHTML = Object.entries(CLS).map(([cls, data]) => {
    const options = [[cls, {name:'標準衣装', color:data.col}], ...costumes.filter(([, costume]) => costume.cls === cls)];
    const cards = options.map(([id, costume]) => {
      const owned = id === cls || profile.unlocked.includes(id);
      const selected = equippedSkin(cls) === id;
      return `<button class="costume" data-skin="${id}" data-cls="${cls}" style="--skin:${costume.color}" aria-pressed="${selected}" ${owned ? '' : 'disabled'}><img src="${FULL_URL[id]}" alt=""><strong>${costume.name}</strong><small>${selected ? '装備中' : owned ? '装備する' : '未入手'}</small></button>`;
    });
    return `<section><h2>${data.n}</h2><div>${cards.join('')}</div></section>`;
  }).join('');
}
$('openCollection').onclick = () => {
  $('drawResult').textContent = profile.unlocked.length === costumes.length ? 'すべての外見を入手済み' : '';
  renderCollection();
  $('home').hidden = true;
  $('collection').hidden = false;
  $('closeCollection').focus();
};
$('closeCollection').onclick = () => {
  $('collection').hidden = true;
  $('home').hidden = false;
  $('openCollection').focus();
};
$('drawCostume').onclick = () => {
  const available = costumes.filter(([id]) => !profile.unlocked.includes(id));
  if (profile.tickets <= 0 || !available.length) return;
  const [id, costume] = pick(available);
  profile.tickets--;
  profile.unlocked.push(id);
  saveProfile();
  renderCollection();
  $('drawResult').innerHTML = `<img src="${FULL_URL[id]}" alt=""> ${costume.name}を入手！`;
};
$('costumeList').onclick = e => {
  const button = e.target.closest('button[data-skin]');
  if (!button || button.disabled) return;
  const {skin, cls} = button.dataset;
  if (skin === cls) delete profile.equipped[cls];
  else profile.equipped[cls] = skin;
  saveProfile();
  renderCollection();
  $('costumeList').querySelector(`[data-skin="${skin}"]`)?.focus();
};

function buildClassCards() {
  const pips = v => [1, 2, 3, 4, 5].map(i => `<u class="${i <= v ? 'on' : ''}"></u>`).join('');
  $('cls2').innerHTML = Object.entries(CLS).map(([k, c]) => `<button data-k="${k}" class="pf" style="--class-color:${c.col}" aria-pressed="${k === myCls}"><img class="cimg" src="${FULL_URL[equippedSkin(k)]}" alt=""><span class="ct"><b>${c.n}</b><img class="cw" src="${WEP_URL[k][0]}" alt=""></span><span class="bars"><span>体力</span><i>${pips(c.st[0])}</i><span>火力</span><i>${pips(c.st[2])}</i><span>射程</span><i>${pips(c.st[3])}</i></span></button>`).join('');
  setHero();
}
$('cls2').onclick = e => { const b = e.target.closest('button'); if (!b) return; myCls = b.dataset.k; [...$('cls2').children].forEach(x => x.setAttribute('aria-pressed', x === b)); setHero(); };
function setHero() {
  const c = CLS[myCls];
  const costume = A.costumes[equippedSkin(myCls)];
  heroC.style.setProperty('--class-color', costume?.color || c.col);
  $('equippedCostume').textContent = costume ? '装備中 · ' + costume.name : '装備中 · 標準衣装';
  $('cRole').textContent = c.role; $('cName').textContent = c.n; $('cDesc').textContent = c.d;
  $('cWeps').innerHTML = WEP_URL[myCls].map((u, i) => `<span style="--rc:${TIER[i].c}"><img src="${u}" alt=""><em>${esc(WB[myCls].names[i])}</em></span>`).join('');
}
const heroC = $('heroC'), hg = heroC.getContext('2d');
function drawHero(t) {
  const W = heroC.width, H = heroC.height, c = CLS[myCls], cx = W / 2, gy = H - 12;
  hg.clearRect(0, 0, W, H);
  const save = bx; bx = hg;
  bx.globalAlpha = .35; pixDisc(cx, gy, 30, c.col, .35); bx.globalAlpha = 1;
  const rot = t * .6;
  bx.fillStyle = '#ffcf4a'; for (let i = 0; i < 40; i++) { const a = rot + i / 40 * TAU; bx.fillRect(Math.round(cx + Math.cos(a) * 30), Math.round(gy + Math.sin(a) * 30 * .35), 1, 1); }
  for (let i = 0; i < 5; i++) { const a1 = rot + i * TAU * 2 / 5, a2 = rot + (i + 1) * TAU * 2 / 5; pixLine(cx + Math.cos(a1) * 24, gy + Math.sin(a1) * 24 * .35, cx + Math.cos(a2) * 24, gy + Math.sin(a2) * 24 * .35, '#e09a1f'); }
  for (let i = 0; i < 10; i++) { const ph = (t * .4 + i / 10) % 1, a = i * 2.4; bx.globalAlpha = 1 - ph; bx.fillStyle = '#ffe08a'; bx.fillRect(Math.round(cx + Math.cos(a) * 26), Math.round(gy - ph * 40), 1, 1); } bx.globalAlpha = 1;
  const img = A.chars[equippedSkin(myCls)].R[0], bob = reducedMotion.matches ? 0 : Math.round(Math.sin(t * 2.5));
  bx.fillStyle = 'rgba(0,0,0,.35)'; bx.fillRect(cx - 6, gy - 1, 12, 2);
  const wimg = A.weapons[myCls][0];
  bx.imageSmoothingEnabled = false;
  bx.drawImage(img, cx - img.width, gy - img.height * 2 + bob, img.width * 2, img.height * 2);
  bx.save();
  bx.translate(cx + 10, gy - 20 + bob);
  bx.rotate(myCls === 'gunner' ? -.12 : -.6);
  bx.drawImage(wimg, -6, -wimg.height, wimg.width * 2, wimg.height * 2);
  bx.restore();
  bx = save;
}
function start() {
  if ($('menu').hidden || !$('rot').hidden) return;
  clearInput();
  const name = ($('name').value || '').trim().slice(0, 10) || 'ななし';
  try { localStorage.setItem('magigun', JSON.stringify({name, cls:myCls})); } catch (e) {}
  me.name = name; spawnPlayer(me, myCls); me.skin = equippedSkin(myCls); pend = 0; $('lvl').hidden = true; drawAbil(); hc = '';
  cam.x = me.x; cam.y = me.y; playT = 0; $('hint').classList.remove('off');
  bul = bul.filter(b => b.own !== me);
  fx = fx.filter(f => f.src !== me);
  for (let i = 0; i < 5; i++) spawnMob(i === 4 ? 'bat' : 'slime', me);
  if (!boxesNear(me, 340).length) {
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      const x = me.x + Math.cos(a) * 180, y = me.y + Math.sin(a) * 180;
      if (!freeAt(x, y, 35)) continue;
      placeBox('crate', x, y, null);
      break;
    }
  }
  $('menu').hidden = true;
  $('pauseButton').hidden = false;
  resize();
  msg(CLS[myCls].n + ' 出撃', '敵を倒してLv3・6・10で武器を強化', 1.8);
}
function showDeath() {
  const t = Math.floor(clock - me.born);
  $('deadT').textContent = 'やられた… ' + killedBy + ' に倒された'; $('deadT').hidden = false;
  $('stats').innerHTML = `<div>順位<b>${deathRank || '-'}</b></div><div>スコア<b>${fmt(me.score)}</b></div><div>レベル<b>${me.lv}</b></div><div>キル<b>${me.kills}</b></div><div>生存<b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b></div>`;
  $('stats').hidden = false; $('start').textContent = 'もう一度'; $('menu').hidden = false; $('lvl').hidden = true; pend = 0;
}
$('start').onclick = start;
function showPreparation() {
  if ($('prepare').disabled) return;
  $('home').hidden = true;
  $('menu').hidden = false;
  buildClassCards();
  $('start').focus();
}
$('prepare').onclick = showPreparation;
$('homeBack').onclick = () => {
  $('menu').hidden = true;
  $('home').hidden = false;
  refreshTickets();
  $('prepare').focus();
};
$('fs').onclick = async () => { try { if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); try { await screen.orientation.lock('landscape'); } catch (e) {} } else await document.exitFullscreen(); } catch (e) { msg('全画面にできません', 'ホーム画面に追加すると全画面で遊べます', 2); } };
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('inst').hidden = false; });
$('inst').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('inst').hidden = true; };
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|claudeusercontent/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- 入力 ---------- */
const active = () => me.alive && $('home').hidden && $('menu').hidden && $('pause').hidden && $('rot').hidden;
const doDash = () => { if (active() && me.dcd <= 0) { me.dash = .2; me.dcd = 2.4; } };
const doSkill = () => { if (active()) useSkill(me); };
for (const [id, fn] of [['bDash', doDash], ['bSkill', doSkill]]) { const el = $(id); el.addEventListener('click', e => { if (e.detail === 0) fn(); }); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.classList.add('press'); fn(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => el.classList.remove('press')); }
cv.addEventListener('pointerdown', e => {
  if (!active()) return;
  const p = {x:e.clientX, y:e.clientY};
  if (e.pointerType === 'mouse') { mouse = p; if (e.button === 2) doSkill(); else if (e.button === 0) { inp.fire = true; inp.tap = true; inp.auto = false; } return; }
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const L = p.x < VW / 2; if (Object.values(sticks).some(s => s.side === (L ? 'L' : 'R'))) return;
  sticks[e.pointerId] = {side:L ? 'L' : 'R', ox:p.x, oy:p.y, dx:0, dy:0};
  if (!L) { mouse = null; inp.fire = true; inp.auto = true; inp.tap = true; }
});
cv.addEventListener('pointermove', e => {
  const p = {x:e.clientX, y:e.clientY}; if (e.pointerType === 'mouse') { mouse = p; return; }
  const s = sticks[e.pointerId]; if (!s) return;
  let dx = p.x - s.ox, dy = p.y - s.oy; const l = Math.hypot(dx, dy), M = 56; if (l > M) { dx *= M / l; dy *= M / l; } s.dx = dx; s.dy = dy;
  if (s.side === 'L') { inp.mx = dx / M; inp.my = dy / M; } else if (l > 14) { inp.auto = false; inp.ax = dx; inp.ay = dy / K; }
});
const up = e => { if (e.pointerType === 'mouse') { if (e.button !== 2) inp.fire = false; return; } const s = sticks[e.pointerId]; if (!s) return; if (s.side === 'L') { inp.mx = inp.my = 0; } else { inp.fire = false; inp.ax = inp.ay = 0; } delete sticks[e.pointerId]; };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
cv.addEventListener('lostpointercapture', up);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.isComposing) return;
  if (e.key === 'Escape' && !$('collection').hidden) { $('closeCollection').click(); return; }
  if (e.key === 'Escape' && !$('pauseButton').hidden && !e.repeat) { setPaused($('pause').hidden); return; }
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') start(); return; }
  if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === 'Enter' && !$('home').hidden && e.target.tagName !== 'SUMMARY') {
    showPreparation();
    return;
  }
  if (!$('menu').hidden && e.key === 'Enter') start();
  if (!active()) return;
  const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1) keys[k] = 1;
  if (k === ' ') { e.preventDefault(); doDash(); } if (k === 'q' || k === 'e' || k === 'shift') doSkill();
  if ('123'.includes(k) && k.length === 1) choose(+k - 1);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
function clearInput() {
  for (const k in keys) keys[k] = 0;
  for (const id in sticks) delete sticks[id];
  Object.assign(inp, {fire:false, tap:false, auto:false, mx:0, my:0, ax:0, ay:0});
}
function setPaused(paused) {
  clearInput();
  $('pause').hidden = !paused;
  $(paused ? 'resume' : 'pauseButton').focus();
  if (!paused) $('pauseButton').blur();
}
$('pauseButton').onclick = () => setPaused(true);
$('resume').onclick = () => setPaused(false);
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });

/* ---------- ループ ---------- */
let last = 0, playT = 0;
function loop(t) {
  const dt = Math.min(.033, (t - last) / 1000 || 0); last = t;
  const playing = $('collection').hidden && $('home').hidden && $('menu').hidden && $('pause').hidden && $('rot').hidden;
  if (playing) {
    update(dt);
    draw();
    hud(dt);
  }
  if (!$('menu').hidden) drawHero(reducedMotion.matches ? 0 : t / 1000);
  else if (playing && me.alive) { playT += dt; if (playT > 9) $('hint').classList.add('off'); }
  requestAnimationFrame(loop);
}
reset();
buildClassCards();
const coverDragon = $('coverDragon');
const cover = coverDragon.getContext('2d');
const dragonSprite = A.mobs.dragon.R[1];
cover.drawImage(dragonSprite, Math.floor((coverDragon.width - dragonSprite.width) / 2), Math.floor((coverDragon.height - dragonSprite.height) / 2));
draw();
hud(0);
$('startupStatus').hidden = true;
$('prepare').disabled = false;
$('openCollection').disabled = false;
refreshTickets();
requestAnimationFrame(t => { last = t; loop(t); });
})();
