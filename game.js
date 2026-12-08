'use strict';
(() => {
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, MAP = 9000, K = 0.62;
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const hyp = Math.hypot, ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- データ ---------- */
const WP = {
  fist:   {n:'素手', c:'#c9b8a0', melee:1, dmg:12, rng:44, cd:.38, arc:.9, rar:0},
  pistol: {n:'ピストル', c:'#9fb0b8', dmg:15, spd:950, cd:.3, sp:.05, life:.65, rar:1, gun:18},
  rifle:  {n:'アサルトライフル', c:'#6fd18a', dmg:11, spd:1050, cd:.13, sp:.07, life:.6, rar:2, gun:30},
  smg:    {n:'マシンガン', c:'#5fc8ff', dmg:8, spd:1000, cd:.085, sp:.16, life:.5, rar:2, gun:24},
  shotgun:{n:'ショットガン', c:'#ff9a3a', dmg:9, spd:850, cd:.85, sp:.42, pel:7, life:.36, rar:2, gun:28},
  sniper: {n:'スナイパー', c:'#c27bff', dmg:75, spd:1900, cd:1.3, sp:0, life:.75, rar:3, gun:42},
  sword:  {n:'大剣', c:'#dfe6ef', melee:1, dmg:34, rng:82, cd:.5, arc:1.25, rar:2},
  fire:   {n:'炎の杖', c:'#ff5a36', dmg:26, spd:560, cd:.55, sp:.03, life:1, boom:72, rar:2, staff:1},
  ice:    {n:'氷の杖', c:'#7fe0ff', dmg:15, spd:780, cd:.3, sp:.06, life:.7, slow:1, rar:2, staff:1},
  thunder:{n:'雷の杖', c:'#fff36b', dmg:24, cd:.7, chain:3, rng:430, rar:3, staff:1},
};
const CLS = {
  mage:  {n:'炎の魔法使い', w:'fire', hp:90, sp:250, sk:'blink', skn:'ブリンク', skc:4, col:'#c0392b', d:'爆発する火球／瞬間移動', ic:'blink', role:'魔法・範囲', st:[2,4,4,3]},
  sage:  {n:'雷の賢者', w:'thunder', hp:95, sp:245, sk:'heal', skn:'癒しの陣', skc:10, col:'#e0b31a', d:'連鎖する雷／回復', ic:'cross', role:'魔法・支援', st:[2,3,3,4]},
  gunner:{n:'ガンナー', w:'rifle', hp:110, sp:240, sk:'grenade', skn:'グレネード', skc:5, col:'#2e7d5b', d:'連射ライフル／爆弾投げ', ic:'bomb', role:'銃・連射', st:[3,3,3,5]},
  knight:{n:'剣士', w:'sword', hp:150, sp:255, sk:'charge', skn:'突進斬り', skc:4, col:'#3d5a99', d:'大剣でなぎ払う／突進', ic:'sword', role:'近接・タンク', st:[5,4,5,1]},
};
const AB = {
  fireball:{n:'自動火球', c:'#ff5a36', d:'近くの敵へ火球を自動発射', ic:'flame'},
  bolt:    {n:'自動雷撃', c:'#fff36b', d:'連鎖する雷を自動で落とす', ic:'bolt'},
  orbit:   {n:'衛星オーブ', c:'#b98cff', d:'周りを回る光の玉', ic:'orbit'},
  nova:    {n:'氷の波動', c:'#7fe0ff', d:'周囲を凍らせて減速', ic:'snow'},
  meteor:  {n:'隕石召喚', c:'#ff9a3a', d:'離れた敵に隕石', ic:'meteor'},
  hp:      {n:'体力アップ', c:'#4be36b', d:'最大HP+25、全回復', ic:'heart'},
  regen:   {n:'自然回復', c:'#9df0a8', d:'毎秒HPが回復', ic:'leaf'},
  speed:   {n:'俊足', c:'#5fc8ff', d:'移動速度+12%', ic:'speed'},
  power:   {n:'怪力', c:'#ff7a9c', d:'全ダメージ+15%', ic:'power'},
  vamp:    {n:'吸血', c:'#e0304a', d:'与ダメの一部を回復', ic:'drop'},
  haste:   {n:'早撃ち', c:'#ffd23f', d:'攻撃速度+12%', ic:'clock'},
  cool:    {n:'集中', c:'#a874ff', d:'スキルのクールダウン-12%', ic:'hourglass'},
};
const MOB = {
  slime: {n:'スライム', hp:34, r:18, spd:80, dmg:5, xp:6, c:'#7ee06a', ag:260},
  bat:   {n:'コウモリ', hp:18, r:13, spd:180, dmg:5, xp:5, c:'#9a6bd8', ag:340},
  golem: {n:'ゴーレム', hp:200, r:30, spd:60, dmg:14, xp:34, c:'#9a958c', ag:230},
  skel:  {n:'骸骨弓兵', hp:45, r:15, spd:90, dmg:9, xp:12, c:'#e8e2d0', ag:420, shoot:1},
  dragon:{n:'ドラゴン', hp:2200, r:56, spd:95, dmg:30, xp:420, c:'#c2264b', ag:760, boss:1},
};
const ARM = [null, {n:'革のよろい', v:.2, c:'#b07a42'}, {n:'鉄のよろい', v:.35, c:'#cfd6de'}, {n:'ミスリル', v:.5, c:'#5ff0ff'}];
const BOT_NAMES = ['なっつ','ProGamer','まほうしょうじょ','ぽんず','Zed','たこやき','ねむい','KING','ゆうしゃ','マグロ','Ruka','おもち','Shadow','ぴよ','あめ','鬼神','つな','Noob123','はるまき','Luna','ゲスト42','もちもち'];

/* ---------- 画面 ---------- */
const cv = $('cv'), game = $('game');
let ctx = cv.getContext('2d');
let VW, VH, dpr, ZM = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight;
  cv.width = VW * dpr; cv.height = VH * dpr;
  const touch = matchMedia('(pointer:coarse)').matches;
  $('rot').hidden = !(touch && VH > VW && !rotOk);
}
let rotOk = false;
addEventListener('resize', resize); resize();
$('rotOk').onclick = () => { rotOk = true; resize(); };

/* ---------- 空間グリッド（動かない物） ---------- */
const CELL = 300, GN = Math.ceil(MAP / CELL);
let grid, qid = 0;
function gAdd(o) { for (let cx = o.x0 / CELL | 0; cx <= (o.x1 / CELL | 0); cx++) for (let cy = o.y0 / CELL | 0; cy <= (o.y1 / CELL | 0); cy++) if (cx >= 0 && cy >= 0 && cx < GN && cy < GN) grid[cy * GN + cx].push(o); }
function gRem(o) { for (let cx = o.x0 / CELL | 0; cx <= (o.x1 / CELL | 0); cx++) for (let cy = o.y0 / CELL | 0; cy <= (o.y1 / CELL | 0); cy++) if (cx >= 0 && cy >= 0 && cx < GN && cy < GN) { const c = grid[cy * GN + cx], i = c.indexOf(o); if (i >= 0) c.splice(i, 1); } }
function query(x0, y0, x1, y1) {
  const out = []; qid++;
  for (let cx = Math.max(0, x0 / CELL | 0); cx <= Math.min(GN - 1, x1 / CELL | 0); cx++)
    for (let cy = Math.max(0, y0 / CELL | 0); cy <= Math.min(GN - 1, y1 / CELL | 0); cy++)
      for (const o of grid[cy * GN + cx]) if (o._q !== qid) { o._q = qid; out.push(o); }
  return out;
}
const circ = (t, x, y, r, extra) => Object.assign({t, x, y, r, x0:x - r, y0:y - r, x1:x + r, y1:y + r}, extra);
const rect = (t, x0, y0, x1, y1, extra) => Object.assign({t, x0, y0, x1, y1, x:(x0 + x1) / 2, y:(y0 + y1) / 2}, extra);
function hitStatic(o, x, y, r) {
  if (o.r != null) return hyp(o.x - x, o.y - y) < o.r + r;
  return x > o.x0 - r && x < o.x1 + r && y > o.y0 - r && y < o.y1 + r;
}
function freeAt(x, y, r) { for (const o of query(x - r - 60, y - r - 60, x + r + 60, y + r + 60)) if (hitStatic(o, x, y, r)) return false; for (const b of buildings) if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r && !b.inside(x, y, r)) return false; return true; }

/* ---------- ワールド ---------- */
let buildings, patches, P, me, mobs, loot, orbs, bul, fx, clock, cam, respawnQ, bossT, lbT, mmT;
function makeWorld() {
  grid = Array.from({length: GN * GN}, () => []);
  buildings = []; patches = []; respawnQ = [];
  for (let i = 0; i < 160; i++) patches.push({x:R(0, MAP), y:R(0, MAP), r:R(120, 380), c:pick(['#58a63e', '#67b84b', '#6fbf52', '#7a9a48'])});
  // 建物
  let tries = 0;
  while (buildings.length < 46 && tries++ < 2000) {
    const w = R(360, 680) | 0, h = R(300, 520) | 0, x = R(200, MAP - w - 200) | 0, y = R(200, MAP - h - 200) | 0;
    if (buildings.some(b => x < b.x1 + 220 && x + w > b.x0 - 220 && y < b.y1 + 220 && y + h > b.y0 - 220)) continue;
    makeBuilding(x, y, w, h);
  }
  // 木と岩
  for (let i = 0; i < 900; i++) {
    const tree = Math.random() < .75, r = tree ? R(16, 22) : R(22, 40), x = R(80, MAP - 80), y = R(80, MAP - 80);
    if (buildings.some(b => x > b.x0 - 90 && x < b.x1 + 90 && y > b.y0 - 90 && y < b.y1 + 90)) continue;
    if (!freeAt(x, y, r + 30)) continue;
    gAdd(circ(tree ? 'tree' : 'rock', x, y, r, {s:R(.85, 1.3), hue:R(-10, 10)}));
  }
  // 外の木箱
  for (let i = 0; i < 260; i++) addBox(pick(['crate', 'crate', 'crate', 'barrel']));
}
function makeBuilding(x, y, w, h) {
  const T = 20, H = 74, D = 110, b = {x0:x, y0:y, x1:x + w, y1:y + h, H, roofA:1, col:pick(['#b5523b', '#4b6c9e', '#7a5a8e', '#5f8a4b', '#9e7a3a'])};
  b.inside = (px, py, r = 0) => px > x + T + r && px < x + w - T - r && py > y + T + r && py < y + h - T - r;
  const doors = {s:1, n:Math.random() < .5, w:Math.random() < .5, e:Math.random() < .5};
  const side = (key, x0, y0, x1, y1, horiz) => {
    if (!doors[key]) return gAdd(rect('wall', x0, y0, x1, y1, {H, b}));
    const len = horiz ? x1 - x0 : y1 - y0, at = R(T + 30, len - D - T - 30);
    if (horiz) { gAdd(rect('wall', x0, y0, x0 + at, y1, {H, b})); gAdd(rect('wall', x0 + at + D, y0, x1, y1, {H, b})); }
    else { gAdd(rect('wall', x0, y0, x1, y0 + at, {H, b})); gAdd(rect('wall', x0, y0 + at + D, x1, y1, {H, b})); }
  };
  side('n', x, y, x + w, y + T, 1); side('s', x, y + h - T, x + w, y + h, 1);
  side('w', x, y + T, x + T, y + h - T, 0); side('e', x + w - T, y + T, x + w, y + h - T, 0);
  buildings.push(b);
  // 中身：北の壁沿いにタンス、たまに宝箱
  const n = 2 + (Math.random() * 2 | 0);
  for (let i = 0; i < n; i++) placeBox('tansu', x + T + 50 + (w - 2 * T - 100) * (i + .5) / n, y + T + 18, b);
  if (Math.random() < .55) placeBox('chest', x + w / 2 + R(-60, 60), y + h / 2 + R(-20, 40), b);
  if (Math.random() < .6) placeBox('crate', x + T + 40, y + h - T - 40, b);
}
const BOX = {crate:{s:20, d:20, H:36, hp:30}, barrel:{s:16, d:16, H:40, hp:25}, tansu:{s:28, d:14, H:66, hp:45}, chest:{s:22, d:15, H:28, hp:60}};
function placeBox(k, x, y, b) { const B = BOX[k], o = rect('box', x - B.s, y - B.d, x + B.s, y + B.d, {k, H:B.H, hp:B.hp, max:B.hp, home:{x, y, k}, bld:b}); o.x = x; o.y = y; gAdd(o); return o; }
function addBox(k) { for (let j = 0; j < 30; j++) { const x = R(100, MAP - 100), y = R(100, MAP - 100); if (freeAt(x, y, 50) && !buildings.some(b => x > b.x0 - 60 && x < b.x1 + 60 && y > b.y0 - 60 && y < b.y1 + 60)) return placeBox(k, x, y, null); } }

/* ---------- エンティティ ---------- */
function freeSpawn(minD) {
  for (let k = 0; k < 120; k++) {
    const x = R(200, MAP - 200), y = R(200, MAP - 200);
    if (!freeAt(x, y, 40)) continue;
    if (buildings.some(b => x > b.x0 - 30 && x < b.x1 + 30 && y > b.y0 - 30 && y < b.y1 + 30)) continue;
    if (P.every(q => !q.alive || hyp(q.x - x, q.y - y) > minD)) return {x, y};
  }
  return {x:MAP / 2, y:MAP / 2};
}
const maxHp = p => CLS[p.cls].hp + 25 * (p.ab.hp || 0);
const spd = p => CLS[p.cls].sp * (1 + .12 * (p.ab.speed || 0)) * (p.slow > 0 ? .55 : 1);
const dmul = p => 1 + .15 * (p.ab.power || 0);
function spawnPlayer(p, cls) {
  const s = freeSpawn(900);
  Object.assign(p, {cls, x:s.x, y:s.y, r:17, w:CLS[cls].w, ab:{}, t:{}, lv:1, xp:0, next:25, score:0, kills:0, armor:0, alive:true, spawn:3,
    cd:0, scd:0, dcd:0, dash:0, charge:0, hot:0, slow:0, flash:0, walk:0, dir:R(0, TAU), goal:null, think:0, strafe:1, born:clock, hitSet:null});
  p.hp = maxHp(p);
  return p;
}
function mkPlayer(name, bot) { return {kind:'pl', id:Math.random(), name, bot, col:pick(['#ff5a36', '#5fc8ff', '#ffd23f', '#a874ff', '#4be36b', '#ff8fc7', '#ffffff', '#ff9a3a'])}; }
function spawnMob(k) {
  k = k || (Math.random() < .08 ? 'golem' : Math.random() < .2 ? 'skel' : Math.random() < .45 ? 'bat' : 'slime');
  const M = MOB[k];
  for (let j = 0; j < 30; j++) {
    const x = R(150, MAP - 150), y = R(150, MAP - 150);
    if (!freeAt(x, y, M.r + 6)) continue;
    if (P.some(q => q.alive && !q.bot && hyp(q.x - x, q.y - y) < 750)) continue;
    const m = {kind:'mob', k, x, y, r:M.r, hp:M.hp, max:M.hp, cd:R(0, 1), slow:0, flash:0, wx:x, wy:y, ph:R(0, TAU), hx:x, hy:y};
    mobs.push(m); return m;
  }
}

function reset() {
  clock = 0; P = []; mobs = []; loot = []; orbs = []; bul = []; fx = []; bossT = 45; lbT = 0; mmT = 0;
  makeWorld();
  me = mkPlayer('あなた', false);
  P.push(me);
  BOT_NAMES.forEach(n => { const b = mkPlayer(n, true); P.push(b); spawnPlayer(b, pick(Object.keys(CLS))); grow(b, R(0, 1) < .5 ? R(0, 600) : R(0, 120)); });
  for (let i = 0; i < 230; i++) spawnMob();
  me.alive = false; me.x = MAP / 2; me.y = MAP / 2; me.cls = 'mage'; me.ab = {}; me.hp = 90; me.lv = 1; me.xp = 0; me.next = 25; me.score = 0; me.w = 'fire'; me.armor = 0; me.scd = 0; me.dcd = 0;
  cam = {x:MAP / 2, y:MAP / 2};
}
function grow(p, xp) { gainXP(p, xp | 0); }

/* ---------- 演出 ---------- */
const lighten = c => { const n = parseInt(c.slice(1), 16), f = v => Math.min(255, Math.round(v + (255 - v) * .45)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
function msg(t, sub, d = 1.6) { $('msgT').textContent = t; $('msgS').textContent = sub || ''; const m = $('msg'); m.classList.add('on'); clearTimeout(msg.h); msg.h = setTimeout(() => m.classList.remove('on'), d * 1000); }
function feedEl(build, cls, col) { const d = document.createElement('div'); if (cls) d.className = cls; if (col) d.style.setProperty('--c', col); build(d); $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 5000); }
function feed(t) { feedEl(d => { d.textContent = t; }, '', '#ff9a3a'); }
function feedKill(kn, kc, vn, mine) { feedEl(d => { const a = document.createElement('b'); a.textContent = kn; a.style.color = kc; const i = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); i.setAttribute('class', 'ic'); i.innerHTML = '<use href="#i-skull"/>'; const v = document.createElement('span'); v.textContent = vn; d.append(a, i, v); }, mine ? 'mine' : '', kc); }
function txt(x, y, s, col) { fx.push({k:'txt', x, y, z:50, s, col, life:.8}); }
function burst(x, y, col, n = 10, sp = 220, z = 20) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(40, sp); fx.push({k:'p', x, y, z, vz:R(60, 260), vx:Math.cos(a) * v, vy:Math.sin(a) * v, col, r:R(3, 7), life:R(.3, .7)}); } }
const near = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.y - b.y) < d;

/* ---------- 戦闘 ---------- */
function enemiesOf(p, range) {
  const o = [];
  for (const q of P) if (q.alive && q !== p && near(q, p, range)) o.push(q);
  for (const m of mobs) if (m !== p && near(m, p, range)) o.push(m);
  return o;
}
function nearest(p, rng, list) { let b = null, bd = rng; for (const t of list || enemiesOf(p, rng)) { const d = hyp(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; b = t; } } return b; }
const boxesNear = (p, r) => query(p.x - r, p.y - r, p.x + r, p.y + r).filter(o => o.t === 'box');

function damage(t, a, src) {
  if (t.kind === 'pl') { if (!t.alive || t.spawn > 0 || t.dash > 0 || t.charge > 0) return; a *= 1 - (ARM[t.armor]?.v || 0); }
  if (t.kind === 'mob' && src && src.kind === 'mob') return;
  if (src && src.kind === 'pl') { a *= dmul(src); if (src.spawn > 0) src.spawn = 0; }
  a = Math.max(1, Math.round(a)); t.hp -= a; t.flash = .12;
  if (src === me || t === me) txt(t.x + R(-10, 10), t.y, a, t === me ? '#ff5a5a' : '#fff');
  if (src && src.kind === 'pl' && src.ab.vamp && t.t !== 'box') src.hp = Math.min(maxHp(src), src.hp + a * .05 * src.ab.vamp);
  if (t.hp > 0) return;
  if (t.t === 'box') breakBox(t);
  else if (t.kind === 'mob') killMob(t, src);
  else killPlayer(t, src);
}
function breakBox(b) {
  if (b.dead) return; b.dead = 1; gRem(b);
  burst(b.x, b.y, b.k === 'tansu' ? '#8a5a3a' : b.k === 'chest' ? '#ffd23f' : '#b07a42', 14);
  const n = b.k === 'chest' ? 2 : 1;
  for (let i = 0; i < n; i++) dropLoot(b.x, b.y + 30, b.k === 'tansu' ? tansuLoot() : b.k === 'chest' ? chestLoot() : crateLoot());
  respawnQ.push({at:clock + R(40, 70), h:b.home, bld:b.bld});
}
function killMob(m, src) {
  m.dead = 1; const M = MOB[m.k]; burst(m.x, m.y, M.c, M.boss ? 60 : 16, M.boss ? 500 : 220);
  const per = M.boss ? 10 : 5, n = Math.ceil(M.xp / per);
  for (let i = 0; i < n; i++) orbs.push({x:m.x + R(-30, 30) * (M.boss ? 3 : 1), y:m.y + R(-30, 30) * (M.boss ? 3 : 1), v:Math.min(per, M.xp)});
  if (m.k === 'golem') dropLoot(m.x, m.y, Math.random() < .5 ? tansuLoot() : crateLoot());
  if (M.boss) { for (let i = 0; i < 3; i++) dropLoot(m.x + R(-60, 60), m.y + R(-60, 60), chestLoot()); feed((src?.name || '誰か') + ' がドラゴンを討伐！'); msg('ドラゴン討伐', (src?.name || '誰か') + ' がやった', 2); bossT = 100; }
}
function killPlayer(t, src) {
  t.alive = false; t.hp = 0; burst(t.x, t.y, CLS[t.cls].col, 30, 320);
  feedKill(src && src.kind === 'pl' ? src.name : src && src.kind === 'mob' ? MOB[src.k].n : '???', src && src.kind === 'pl' ? lighten(CLS[src.cls].col) : '#c9c2d6', t.name, src === me || t === me);
  if (src && src.kind === 'pl') { src.kills++; if (src === me) msg('撃破！', t.name + '（Lv' + t.lv + '）を倒した', 1.3); }
  if (t.w !== CLS[t.cls].w && t.w !== 'fist') dropLoot(t.x, t.y, {w:t.w});
  if (t.armor) dropLoot(t.x + 24, t.y, {a:t.armor});
  const pool = 15 + t.score * .45, n = clamp(Math.ceil(pool / 8), 3, 40);
  for (let i = 0; i < n; i++) orbs.push({x:t.x + R(-50, 50), y:t.y + R(-50, 50), v:pool / n});
  t.deadAt = clock;
  if (t === me) { killedBy = src ? (src.kind === 'pl' ? src.name : MOB[src.k].n) : '???'; setTimeout(showDeath, 1200); }
}
let killedBy = '';

const wl = o => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } };
const crateLoot = () => Math.random() < .25 ? {pot:1} : {w:wl({pistol:30, smg:16, shotgun:16, rifle:10, sword:12, sniper:5, fire:6, ice:6})};
const tansuLoot = () => { const r = Math.random(); return r < .45 ? {a:+wl({1:60, 2:30, 3:10})} : r < .75 ? {w:wl({fire:4, ice:4, thunder:3, sniper:1})} : {pot:1}; };
const chestLoot = () => Math.random() < .5 ? {a:+wl({2:60, 3:40})} : {w:wl({sniper:3, thunder:3, shotgun:2, rifle:2, fire:2})};
function dropLoot(x, y, it, who) { loot.push({x:x + R(-14, 14), y:y + R(-14, 14), it, who, wt:who ? 1.5 : 0, born:clock}); }
const lootName = it => it.w ? WP[it.w].n : it.a ? ARM[it.a].n : '回復ポーション';
function wantLoot(p, it) { if (it.pot) return p.hp < maxHp(p) - 20; if (it.a) return it.a > p.armor; if (it.w) return p.bot ? WP[it.w].rar > WP[p.w].rar : it.w !== p.w; return false; }
function takeLoot(p, l) {
  const it = l.it; l.dead = 1;
  if (it.pot) { p.hp = Math.min(maxHp(p), p.hp + 45); if (p === me) txt(p.x, p.y, '+45', '#4be36b'); }
  if (it.a) { if (p.armor) dropLoot(p.x, p.y, {a:p.armor}, p); p.armor = it.a; }
  if (it.w) { if (p.w !== 'fist') dropLoot(p.x, p.y, {w:p.w}, p); p.w = it.w; p.cd = .2; }
  if (p === me) msg(lootName(it), '', .9);
}

function gainXP(p, v) {
  p.xp += v; p.score += v;
  while (p.xp >= p.next) {
    p.xp -= p.next; p.lv++; p.next = Math.round(25 + p.lv * 13); p.hp = Math.min(maxHp(p), p.hp + 20);
    if (p === me) { pend++; if (pend === 1) showLvl(); }
    else { const c = choices(p); if (c.length) learn(p, pick(c)); }
  }
}
function choices(p) { const ks = Object.keys(AB).filter(k => (p.ab[k] || 0) < 5); for (let i = ks.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ks[i], ks[j]] = [ks[j], ks[i]]; } return ks.slice(0, 3); }
function learn(p, k) { p.ab[k] = (p.ab[k] || 0) + 1; if (k === 'hp') p.hp = maxHp(p); }
let pend = 0, curPicks = [];
const isLight = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 175; };
const pipsH = (n, max = 5) => Array.from({length:max}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
function showLvl() {
  curPicks = choices(me);
  if (!curPicks.length) { pend = 0; $('lvl').hidden = true; return; }
  $('lvl').innerHTML = `<span class="tag">レベルアップ！ ${pend > 1 ? 'あと' + pend + '回' : 'アビリティを選ぼう'}</span><div class="row">` + curPicks.map((k, i) => { const a = AB[k], l = me.ab[k] || 0; return `<button data-i="${i}" style="--c:${a.c}"><span class="key">${i + 1}</span>${l ? '' : '<span class="nw">NEW</span>'}<span class="t" style="color:${isLight(a.c) ? '#1d1530' : '#fff'}"><svg class="ic"><use href="#i-${a.ic}"/></svg></span><b>${a.n}${l ? ' Lv' + (l + 1) : ''}</b><small>${a.d}</small></button>`; }).join('') + '</div>';
  $('lvl').hidden = false;
}
function choose(i) { if (!pend || !curPicks[i] || !me.alive) return; learn(me, curPicks[i]); pend--; drawAbil(); if (pend) showLvl(); else $('lvl').hidden = true; }
$('lvl').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); choose(+b.dataset.i); } });
function drawAbil() { $('abil').innerHTML = Object.entries(me.ab).map(([k, l]) => `<span class="ab" style="--c:${AB[k].c};color:${isLight(AB[k].c) ? '#1d1530' : '#fff'}" title="${AB[k].n}"><svg class="ic"><use href="#i-${AB[k].ic}"/></svg><em>${pipsH(l)}</em></span>`).join(''); hc = ''; }

function shoot(p, x, y, a, o) { bul.push({x, y, vx:Math.cos(a) * o.spd, vy:Math.sin(a) * o.spd, life:o.life, dmg:o.dmg, own:p, col:o.c, r:o.r || 5, boom:o.boom, slow:o.slow, kind:o.kind || (o.staff ? 'magic' : 'bullet')}); }
function attack(p) {
  if (p.cd > 0 || !p.alive || p.charge > 0) return;
  const w = WP[p.w]; p.cd = w.cd / (1 + .12 * (p.ab.haste || 0)); if (p.spawn > 0) p.spawn = 0;
  const hx = p.x + Math.cos(p.dir) * (p.r + 8), hy = p.y + Math.sin(p.dir) * (p.r + 8);
  if (w.melee) {
    fx.push({k:'arc', x:p.x, y:p.y, a:p.dir, r:w.rng + p.r, arc:w.arc, life:.15, col:w.c});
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
    for (let i = 0; i < (w.pel || 1); i++) { const a = p.dir + (w.pel ? (i / (w.pel - 1) - .5) * w.sp : R(-w.sp, w.sp)); shoot(p, hx, hy, a, {...w, r:w.boom ? 10 : w.pel ? 4 : 5}); }
    if (!w.staff) fx.push({k:'flash', x:hx, y:hy, life:.06});
  }
}
function chain(p, x, y, t, n, dmg) {
  const hit = [t], pts = [[x, y], [t.x, t.y]]; damage(t, dmg, p); let c = t;
  for (let i = 1; i < n; i++) { let b = null, bd = 240; for (const e of enemiesOf(c, 240)) { if (e === p || hit.includes(e)) continue; const d = hyp(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; b = e; } } if (!b) break; hit.push(b); pts.push([b.x, b.y]); damage(b, dmg * .8, p); c = b; }
  fx.push({k:'bolt', pts, life:.18});
}
function boom(x, y, r, dmg, src) {
  fx.push({k:'ring', x, y, r, life:.35, col:'#ff9a3a'}); burst(x, y, '#ff5a36', 16, r * 3); burst(x, y, '#ffd23f', 8, r * 2);
  if (src === me || hyp(me.x - x, me.y - y) < 500) shake = Math.max(shake, 7);
  for (const t of [...enemiesOf({x, y}, r + 60), ...boxesNear({x, y}, r + 30)]) if (t !== src && hyp(t.x - x, t.y - y) < r + (t.r || 20)) damage(t, dmg, src);
}
let shake = 0;

/* ---------- スキル ---------- */
function useSkill(p) {
  if (!p.alive || p.scd > 0) return;
  const c = CLS[p.cls]; p.scd = c.skc * (1 - .12 * (p.ab.cool || 0)); p.spawn = 0;
  if (c.sk === 'blink') {
    burst(p.x, p.y, '#ff9a3a', 14); let d = 0;
    for (let s = 20; s <= 300; s += 20) { const x = p.x + Math.cos(p.dir) * s, y = p.y + Math.sin(p.dir) * s; if (x < 30 || y < 30 || x > MAP - 30 || y > MAP - 30) break; if (freeAt(x, y, p.r)) d = s; }
    p.x += Math.cos(p.dir) * d; p.y += Math.sin(p.dir) * d; burst(p.x, p.y, '#ff5a36', 18); fx.push({k:'ring', x:p.x, y:p.y, r:60, life:.3, col:'#ff9a3a'});
  }
  if (c.sk === 'heal') { p.hp = Math.min(maxHp(p), p.hp + 35); p.hot = 4; fx.push({k:'ring', x:p.x, y:p.y, r:110, life:.5, col:'#9df0a8'}); burst(p.x, p.y, '#9df0a8', 18, 160); if (p === me) txt(p.x, p.y, '+35', '#4be36b'); }
  if (c.sk === 'grenade') {
    const dist = p.aimD ? clamp(p.aimD, 120, 520) : 380, tx = p.x + Math.cos(p.dir) * dist, ty = p.y + Math.sin(p.dir) * dist;
    fx.push({k:'nade', sx:p.x, sy:p.y, tx, ty, x:p.x, y:p.y, t:0, life:.75, src:p});
  }
  if (c.sk === 'charge') { p.charge = .32; p.hitSet = new Set(); }
}

function abilities(p, dt) {
  const ab = p.ab, T = p.t, tick = (k, iv) => { T[k] = (T[k] || 0) - dt; if (T[k] <= 0) { T[k] = iv; return true; } };
  if (ab.regen) p.hp = Math.min(maxHp(p), p.hp + ab.regen * 1.4 * dt);
  if (p.hot > 0) { p.hot -= dt; p.hp = Math.min(maxHp(p), p.hp + 8 * dt); }
  if (ab.fireball && tick('fireball', 2.5 - .28 * ab.fireball)) { const t = nearest(p, 520); if (t) shoot(p, p.x, p.y, ang(p, t), {spd:600, life:1, dmg:14 + 6 * ab.fireball, c:'#ff5a36', r:10, boom:55 + 5 * ab.fireball, kind:'magic'}); }
  if (ab.bolt && tick('bolt', 3.3 - .33 * ab.bolt)) { const t = nearest(p, 460); if (t) chain(p, p.x, p.y, t, 1 + ab.bolt, 14 + 6 * ab.bolt); }
  if (ab.nova && tick('nova', 4.6 - .45 * ab.nova)) { const r = 120 + 18 * ab.nova; fx.push({k:'ring', x:p.x, y:p.y, r, life:.4, col:'#7fe0ff'}); for (const t of [...enemiesOf(p, r + 60), ...boxesNear(p, r)]) if (hyp(t.x - p.x, t.y - p.y) < r + (t.r || 20)) { damage(t, 10 + 5 * ab.nova, p); t.slow = 1.6; } }
  if (ab.meteor && tick('meteor', 6.2 - .7 * ab.meteor)) { const ts = enemiesOf(p, 720); if (ts.length) { const t = pick(ts); fx.push({k:'met', x:t.x + R(-30, 30), y:t.y + R(-30, 30), life:.9, src:p, dmg:34 + 12 * ab.meteor}); } }
  if (ab.orbit) {
    const list = [...enemiesOf(p, 120), ...boxesNear(p, 110)];
    for (let i = 0; i < ab.orbit; i++) {
      const a = clock * 3.2 + i * TAU / ab.orbit, ox = p.x + Math.cos(a) * 72, oy = p.y + Math.sin(a) * 72;
      for (const t of list) if (hyp(t.x - ox, t.y - oy) < (t.r || 22) + 11) { t._oh = t._oh || {}; if (clock - (t._oh[p.id] || -9) > .45) { t._oh[p.id] = clock; damage(t, 8 + 4 * ab.orbit, p); } }
    }
  }
}

/* ---------- 当たり判定 ---------- */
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
  const hpR = p.hp / maxHp(p); p.tgt = null;
  const foes = P.filter(q => q.alive && q !== p && q.spawn <= 0 && near(q, p, 560));
  const fr = p.w === 'fist' ? 140 : 520;
  const foe = nearest(p, fr, foes);
  const scary = nearest(p, 200, mobs.filter(m => near(m, p, 220)));
  if (scary && (hpR < .35 || ((scary.k === 'golem' || scary.k === 'dragon') && (p.w === 'fist' || p.lv < 8)))) { const a = ang(scary, p); p.goal = {x:p.x + Math.cos(a) * 300, y:p.y + Math.sin(a) * 300}; return; }
  const lt = loot.filter(l => near(l, p, 900) && wantLoot(p, l.it) && !(l.who === p && l.wt > 0)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0];
  if (lt && hyp(lt.x - p.x, lt.y - p.y) < (p.w === 'fist' ? 900 : 420) && !(foe && hyp(foe.x - p.x, foe.y - p.y) < 220)) { p.goal = {x:lt.x, y:lt.y}; return; }
  if (foe && (hpR > .45 || hyp(foe.x - p.x, foe.y - p.y) < 160)) { p.tgt = foe; return; }
  if (foe && hpR <= .45) { const a = ang(foe, p); p.goal = {x:p.x + Math.cos(a) * 320, y:p.y + Math.sin(a) * 320}; if (CLS[p.cls].sk === 'heal' || CLS[p.cls].sk === 'blink') { p.dir = a; useSkill(p); } else if (p.dcd <= 0) { p.dash = .2; p.dcd = 2.4; } return; }
  const mob = nearest(p, 420, mobs.filter(m => near(m, p, 440) && (m.k !== 'golem' || (p.w !== 'fist' && hpR > .6)) && (m.k !== 'dragon' || p.lv >= 12)));
  if (mob) { p.tgt = mob; return; }
  if (p.w === 'fist' || Math.random() < .5) { const bx = nearest(p, 700, boxesNear(p, 700)); if (bx) { p.tgt = bx; return; } }
  if (!p.goal || hyp(p.goal.x - p.x, p.goal.y - p.y) < 60 || p.bump) {
    const b = Math.random() < .5 ? pick(buildings) : null;
    p.goal = b ? {x:(b.x0 + b.x1) / 2, y:b.y1 + 40} : {x:clamp(p.x + R(-1400, 1400), 200, MAP - 200), y:clamp(p.y + R(-1400, 1400), 200, MAP - 200)};
    if (b && hyp(p.goal.x - p.x, p.goal.y - p.y) > 2500) p.goal = {x:clamp(p.x + R(-1200, 1200), 200, MAP - 200), y:clamp(p.y + R(-1200, 1200), 200, MAP - 200)};
  }
}

/* ---------- 入力 ---------- */
const keys = {}, inp = {mx:0, my:0, ax:0, ay:0, fire:false, auto:false};
let mouse = null; const sticks = {};

/* ---------- 更新 ---------- */
function update(dt) {
  clock += dt;
  shake = Math.max(0, shake - dt * 30);
  bossT -= dt;
  if (bossT <= 0 && !mobs.some(m => m.k === 'dragon')) { const m = spawnMob('dragon'); bossT = 9999; if (m) { msg('ドラゴン出現！', 'ミニマップの赤い印', 2.2); feed('ドラゴンが現れた'); } }
  // 箱の復活
  for (const q of respawnQ) if (clock > q.at && !q.done) { if (P.every(p => !p.alive || hyp(p.x - q.h.x, p.y - q.h.y) > 120)) { placeBox(q.h.k, q.h.x, q.h.y, q.bld); q.done = 1; } }
  respawnQ = respawnQ.filter(q => !q.done);
  // ボット復活
  for (const p of P) if (p.bot && !p.alive && clock - p.deadAt > R(3, 7)) { spawnPlayer(p, pick(Object.keys(CLS))); if (Math.random() < .4) grow(p, R(0, 300)); }

  for (const p of P) {
    if (!p.alive) continue;
    p.cd -= dt; p.scd -= dt; p.dcd -= dt; p.spawn -= dt; p.dash -= dt; p.slow -= dt; p.flash -= dt; p.think -= dt; p.charge -= dt;
    abilities(p, dt);
    let mx = 0, my = 0;
    if (!p.bot) {
      mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + inp.mx; my = (keys.s ? 1 : 0) - (keys.w ? 1 : 0) + inp.my;
      if (mouse) { const wx = cam.x + (mouse.x - VW / 2) / ZM, wy = (cam.y * K + (mouse.y - VH / 2) / ZM + 28) / K; p.dir = Math.atan2(wy - p.y, wx - p.x); p.aimD = hyp(wx - p.x, wy - p.y); }
      if (inp.fire) {
        if (inp.auto) { const w = WP[p.w], t = nearest(p, w.melee ? 220 : 560) || nearest(p, 300, boxesNear(p, 300)); if (t) { p.dir = ang(p, t); p.aimD = hyp(t.x - p.x, t.y - p.y); } }
        else if (inp.ax || inp.ay) { p.dir = Math.atan2(inp.ay, inp.ax); p.aimD = 380; }
        attack(p);
      }
    } else {
      if (p.think <= 0) { botThink(p); p.think = R(.2, .4); if (Math.random() < .15) p.strafe *= -1; }
      p.bump = 0; const t = p.tgt;
      if (t && (t.alive === false || t.dead)) p.tgt = null;
      if (p.tgt) {
        const w = WP[p.w], d = hyp(t.x - p.x, t.y - p.y), rng = w.melee ? w.rng + (t.r || 22) : w.chain ? w.rng : w.spd * w.life;
        const want = w.melee ? 0 : t.t === 'box' ? 70 : Math.min(rng * .6, 360);
        const a = ang(p, t) + R(-.12, .12); p.dir = a; p.aimD = d;
        const fw = d > want + 30 ? 1 : d < want - 40 ? -1 : 0, st = t.kind === 'pl' ? .7 : 0;
        mx = Math.cos(a) * fw + Math.cos(a + TAU / 4) * p.strafe * st; my = Math.sin(a) * fw + Math.sin(a + TAU / 4) * p.strafe * st;
        if (d < rng + 10) attack(p);
        if (t.kind && p.scd <= 0) { const sk = CLS[p.cls].sk; if ((sk === 'grenade' && d < 460 && d > 120) || (sk === 'charge' && d < 280) || (sk === 'blink' && d > 450 && t.kind === 'pl')) useSkill(p); }
      } else if (p.goal) { const a = ang(p, p.goal); mx = Math.cos(a); my = Math.sin(a); if (!WP[p.w].melee) p.dir = a; }
    }
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    if (l > .1 && !p.bot && !inp.fire && !mouse) p.dir = Math.atan2(my, mx);
    let s = spd(p);
    if (p.dash > 0) { s *= 3.2; if (l < .1) { mx = Math.cos(p.dir); my = Math.sin(p.dir); } }
    if (p.charge > 0) {
      s *= 3.6; mx = Math.cos(p.dir); my = Math.sin(p.dir);
      for (const t of [...enemiesOf(p, 90), ...boxesNear(p, 80)]) if (!p.hitSet.has(t) && hyp(t.x - p.x, t.y - p.y) < (t.r || 24) + p.r + 14) { p.hitSet.add(t); damage(t, 38, p); burst(t.x, t.y, '#dfe6ef', 8); }
      fx.push({k:'p', x:p.x, y:p.y, z:20, vz:0, vx:0, vy:0, col:'rgba(160,190,255,.6)', r:14, life:.2});
    }
    p.x += mx * s * dt; p.y += my * s * dt; collide(p);
    p.walk += l * s * dt * .05;
    if (p.dash > 0 && Math.random() < .7) fx.push({k:'p', x:p.x, y:p.y, z:20, vz:0, vx:0, vy:0, col:'rgba(255,255,255,.5)', r:12, life:.25});
    for (const l2 of loot) {
      if (l2.dead || (l2.who === p && l2.wt > 0) || !near(l2, p, 40)) continue;
      if (hyp(l2.x - p.x, l2.y - p.y) < p.r + 18 && (p.bot ? wantLoot(p, l2.it) : (!l2.it.pot || p.hp < maxHp(p)))) takeLoot(p, l2);
    }
  }
  // プレイヤー同士の押し合い
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (!a.alive || !b.alive || !near(a, b, 40)) continue; const d = hyp(b.x - a.x, b.y - a.y), m = a.r + b.r; if (d < m && d > 0) { const k = (m - d) / 2 / d, dx = (b.x - a.x) * k, dy = (b.y - a.y) * k; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy; } }
  // モンスター
  for (const m of mobs) {
    const M = MOB[m.k]; m.cd -= dt; m.slow -= dt; m.flash -= dt;
    let t = null, bd = M.ag; for (const q of P) { if (!q.alive || !near(q, m, M.ag)) continue; const d = hyp(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; t = q; } }
    let tx = m.wx, ty = m.wy, sp = M.spd * (m.slow > 0 ? .45 : 1);
    if (t) {
      tx = t.x; ty = t.y;
      if (M.shoot) { if (bd < 260) { const a = ang(t, m); tx = m.x + Math.cos(a) * 100; ty = m.y + Math.sin(a) * 100; } else if (bd < 380) sp = 0; if (m.cd <= 0 && bd < 420) { shoot(m, m.x, m.y, ang(m, t) + R(-.06, .06), {spd:520, life:.9, dmg:M.dmg, c:'#e8e2d0', r:4, kind:'arrow'}); m.cd = 1.5; } }
      else if (M.boss) { if (m.cd <= 0) { const a = ang(m, t); for (let k = -2; k <= 2; k++) shoot(m, m.x, m.y, a + k * .18, {spd:420, life:1.6, dmg:22, c:'#ff6a2a', r:13, boom:60, kind:'magic'}); m.cd = 2.2; } if (bd < m.r + t.r + 8 && (m.bite || 0) < clock) { damage(t, M.dmg, m); m.bite = clock + 1; } }
      else if (bd < m.r + t.r + 6 && m.cd <= 0) { damage(t, M.dmg, m); m.cd = .9; }
    } else { sp *= .45; if (hyp(tx - m.x, ty - m.y) < 20) { m.wx = clamp(m.hx + R(-300, 300), 50, MAP - 50); m.wy = clamp(m.hy + R(-300, 300), 50, MAP - 50); } }
    const a = Math.atan2(ty - m.y, tx - m.x); m.x += Math.cos(a) * sp * dt; m.y += Math.sin(a) * sp * dt;
    if (!M.boss && m.k !== 'bat') collide(m); else { m.x = clamp(m.x, 60, MAP - 60); m.y = clamp(m.y, 60, MAP - 60); }
  }
  mobs = mobs.filter(m => !m.dead);
  if (mobs.length < 230 && Math.random() < dt * 4) spawnMob();
  // 弾
  for (const b of bul) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let hit = null;
    if (b.kind !== 'magic' || !b.own.boss) for (const o of query(b.x - 50, b.y - 50, b.x + 50, b.y + 50)) if (hitStatic(o, b.x, b.y, b.r)) { hit = o; break; }
    if (!hit) for (const t of P) if (t.alive && t !== b.own && near(t, b, 60) && hyp(t.x - b.x, t.y - b.y) < t.r + b.r) { hit = t; break; }
    if (!hit && b.own.kind !== 'mob') for (const t of mobs) if (near(t, b, 90) && hyp(t.x - b.x, t.y - b.y) < t.r + b.r) { hit = t; break; }
    if (hit || b.life <= 0) {
      b.dead = 1;
      if (b.boom) boom(b.x, b.y, b.boom, b.dmg, b.own);
      else if (hit && (hit.kind || hit.t === 'box')) { damage(hit, b.dmg, b.own); if (b.slow) hit.slow = 1.4; burst(b.x, b.y, b.col, 4, 120); }
      else if (hit) burst(b.x, b.y, '#d8d0c0', 3, 90);
    }
  }
  bul = bul.filter(b => !b.dead);
  for (const l of loot) { l.wt -= dt; if (clock - l.born > 90) l.dead = 1; }
  loot = loot.filter(l => !l.dead);
  for (const o of orbs) {
    let t = null, bd = 130; for (const p of P) { if (!p.alive || !near(p, o, 130)) continue; const d = hyp(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; t = p; } }
    if (t) { const a = ang(o, t); o.x += Math.cos(a) * 480 * dt; o.y += Math.sin(a) * 480 * dt; if (bd < t.r + 8) { o.dead = 1; gainXP(t, o.v); } }
  }
  orbs = orbs.filter(o => !o.dead);
  if (orbs.length > 1500) orbs.splice(0, orbs.length - 1500);
  for (const f of fx) {
    f.life -= dt;
    if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .92; f.vy *= .92; f.z = Math.max(0, f.z + f.vz * dt); f.vz -= 600 * dt; }
    if (f.k === 'txt') f.z += 40 * dt;
    if (f.k === 'met' && f.life <= 0) boom(f.x, f.y, 95, f.dmg, f.src);
    if (f.k === 'nade') { f.t += dt; const k = Math.min(1, f.t / .75); f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k; f.z = Math.sin(k * Math.PI) * 120; if (f.life <= 0) boom(f.tx, f.ty, 125, 48, f.src); }
  }
  fx = fx.filter(f => f.life > 0);
  if (fx.length > 900) fx.splice(0, fx.length - 900);
  // 屋根のフェード
  for (const b of buildings) { const inside = me.alive && me.x > b.x0 && me.x < b.x1 && me.y > b.y0 && me.y < b.y1; b.roofA += ((inside ? 0 : 1) - b.roofA) * Math.min(1, dt * 8); }
}

/* ---------- 描画 ---------- */
const SKIN = '#f1c9a5';
function shadow(x, y, rx, ry, a = .25) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y * K, rx, ry, 0, 0, TAU); ctx.fill(); }
function drawChar(p, gx, gy, preview) {
  const X = gx, Y = gy * K, c = CLS[p.cls], f = Math.cos(p.dir) >= 0 ? 1 : -1, wl = Math.sin(p.walk) * 4, fl = p.flash > 0;
  if (!preview) shadow(gx, gy, 16, 7);
  if (p.spawn > 0) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(X, Y - 26, 26, 34, 0, 0, TAU); ctx.stroke(); }
  if (p.ab && p.ab.orbit && !preview) for (let i = 0; i < p.ab.orbit; i++) { const a = clock * 3.2 + i * TAU / p.ab.orbit; if (Math.sin(a) < 0) orb(X + Math.cos(a) * 72, Y + Math.sin(a) * 72 * K - 24); }
  const w = WP[p.w], hx = X + Math.cos(p.dir) * 12, hy = Y - 24 + Math.sin(p.dir) * 12 * K, back = Math.sin(p.dir) < -.2;
  const weapon = () => {
    if (p.w === 'fist') return;
    const ca = Math.cos(p.dir), sa = Math.sin(p.dir) * K;
    ctx.lineCap = 'round';
    if (p.w === 'sword') { ctx.strokeStyle = '#7a5a40'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx - ca * 6, hy - sa * 6); ctx.lineTo(hx + ca * 4, hy + sa * 4); ctx.stroke(); ctx.strokeStyle = fl ? '#fff' : '#dfe6ef'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx + ca * 4, hy + sa * 4); ctx.lineTo(hx + ca * 46, hy + sa * 46 - 6); ctx.stroke(); }
    else if (w.staff) { ctx.strokeStyle = '#7a5a40'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx - ca * 14, hy - sa * 14 + 10); ctx.lineTo(hx + ca * 26, hy + sa * 26 - 14); ctx.stroke(); ctx.fillStyle = w.c; ctx.shadowColor = w.c; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(hx + ca * 28, hy + sa * 28 - 17, 6.5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; }
    else { const L = w.gun; ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx - ca * 4, hy - sa * 4); ctx.lineTo(hx + ca * L, hy + sa * L); ctx.stroke(); ctx.strokeStyle = w.c; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx - ca * 4, hy - sa * 4); ctx.lineTo(hx + ca * 6, hy + sa * 6); ctx.stroke(); }
  };
  if (back) weapon();
  // 脚
  ctx.fillStyle = fl ? '#fff' : '#3a3346';
  ctx.fillRect(X - 7, Y - 14 + Math.max(0, wl), 5, 14 - Math.max(0, wl)); ctx.fillRect(X + 2, Y - 14 + Math.max(0, -wl), 5, 14 - Math.max(0, -wl));
  // 体
  const body = fl ? '#fff' : c.col;
  ctx.fillStyle = body; ctx.strokeStyle = '#1d1b26'; ctx.lineWidth = 2;
  if (p.cls === 'mage' || p.cls === 'sage') { ctx.beginPath(); ctx.moveTo(X - 9, Y - 36); ctx.lineTo(X + 9, Y - 36); ctx.lineTo(X + 14, Y - 6); ctx.lineTo(X - 14, Y - 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(X - 2, Y - 34, 4, 26); }
  else { ctx.beginPath(); ctx.roundRect(X - 11, Y - 36, 22, 24, 6); ctx.fill(); ctx.stroke(); if (p.cls === 'gunner') { ctx.fillStyle = '#6b4a2a'; ctx.fillRect(X - 11, Y - 18, 22, 4); } else { ctx.fillStyle = '#cfd6de'; ctx.fillRect(X - 11, Y - 36, 22, 6); } }
  if (p.armor) { ctx.fillStyle = ARM[p.armor].c; ctx.beginPath(); ctx.arc(X - 11, Y - 32, 5, 0, TAU); ctx.arc(X + 11, Y - 32, 5, 0, TAU); ctx.fill(); }
  // 頭
  ctx.fillStyle = fl ? '#fff' : SKIN; ctx.strokeStyle = '#1d1b26'; ctx.beginPath(); ctx.arc(X, Y - 46, 10, 0, TAU); ctx.fill(); ctx.stroke();
  if (!back) { ctx.fillStyle = '#1d1b26'; ctx.beginPath(); ctx.arc(X + f * 3 - 3, Y - 46, 1.8, 0, TAU); ctx.arc(X + f * 3 + 3, Y - 46, 1.8, 0, TAU); ctx.fill(); }
  // 帽子
  ctx.fillStyle = fl ? '#fff' : c.col; ctx.lineWidth = 2;
  if (p.cls === 'mage') { ctx.beginPath(); ctx.ellipse(X, Y - 53, 15, 4, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X - 9, Y - 54); ctx.quadraticCurveTo(X - 2, Y - 70, X - f * 8, Y - 82); ctx.lineTo(X + 9, Y - 54); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (p.cls === 'sage') { ctx.fillStyle = fl ? '#fff' : '#f4efe6'; ctx.beginPath(); ctx.arc(X, Y - 49, 11, Math.PI * .95, Math.PI * 2.05); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(X, Y - 64, 9, 3, 0, 0, TAU); ctx.stroke(); }
  else if (p.cls === 'gunner') { ctx.fillStyle = fl ? '#fff' : '#2b3a2e'; ctx.beginPath(); ctx.arc(X, Y - 49, 10.5, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(X + (f > 0 ? 2 : -14), Y - 50, 12, 3); }
  else { ctx.fillStyle = fl ? '#fff' : '#b9c2cc'; ctx.beginPath(); ctx.arc(X, Y - 47, 11, Math.PI * .9, Math.PI * 2.1); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1d1b26'; ctx.fillRect(X + f * 2 - 6, Y - 48, 12, 3); ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.ellipse(X - f * 3, Y - 60, 4, 7, -f * .4, 0, TAU); ctx.fill(); }
  if (!back) weapon();
  if (p.ab && p.ab.orbit && !preview) for (let i = 0; i < p.ab.orbit; i++) { const a = clock * 3.2 + i * TAU / p.ab.orbit; if (Math.sin(a) >= 0) orb(X + Math.cos(a) * 72, Y + Math.sin(a) * 72 * K - 24); }
  if (preview) return;
  plate(p, X, Y - 98);
}
function plate(p, X, by) {
  const mine = p === me, c = CLS[p.cls];
  ctx.font = '800 11px "M PLUS 1p",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tw = Math.min(90, ctx.measureText(p.name).width), w = tw + 30, x0 = X - w / 2;
  ctx.fillStyle = mine ? 'rgba(60,42,6,.85)' : 'rgba(15,13,22,.78)'; ctx.beginPath(); ctx.roundRect(x0, by - 9, w, 18, 9); ctx.fill();
  if (mine) { ctx.strokeStyle = 'rgba(255,207,74,.8)'; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(x0 + 9, by, 7.5, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '9px "Russo One",sans-serif'; ctx.fillText(p.lv, x0 + 9, by + .5);
  ctx.textAlign = 'left'; ctx.font = '800 11px "M PLUS 1p",sans-serif'; ctx.fillStyle = mine ? '#ffcf4a' : '#f3eefb';
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 19, by - 9, tw + 2, 18); ctx.clip(); ctx.fillText(p.name, x0 + 20, by + .5); ctx.restore();
  const hw = 46, hr = Math.max(0, p.hp) / maxHp(p);
  ctx.fillStyle = 'rgba(15,13,22,.85)'; ctx.beginPath(); ctx.roundRect(X - hw / 2 - 1.5, by + 11, hw + 3, 7, 3.5); ctx.fill();
  ctx.fillStyle = mine ? (hr < .3 ? '#ff4d5e' : '#47e07a') : hr < .3 ? '#ff4d5e' : '#ff8a5e'; ctx.beginPath(); ctx.roundRect(X - hw / 2, by + 12.5, hw * hr, 4, 2); ctx.fill();
  if (p.armor) { ctx.fillStyle = ARM[p.armor].c; ctx.beginPath(); ctx.roundRect(X - hw / 2, by + 12.5, hw * Math.min(1, p.armor / 3), 1.5, 1); ctx.fill(); }
  ctx.textBaseline = 'alphabetic';
}
function orb(x, y) { ctx.fillStyle = '#e3d2ff'; ctx.shadowColor = '#b98cff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; }
function drawMob(m) {
  const M = MOB[m.k], X = m.x, Y = m.y * K, r = m.r, fl = m.flash > 0;
  ctx.strokeStyle = '#1d1b26'; ctx.lineWidth = 2.5;
  const col = fl ? '#fff' : m.slow > 0 ? '#bfefff' : M.c;
  if (m.k === 'slime') { const q = Math.abs(Math.sin(clock * 5 + m.ph)); shadow(m.x, m.y, r, r * .45); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X, Y - r * .7 - q * 8, r * (1.1 - q * .15), r * (.75 + q * .15), 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1d1b26'; ctx.beginPath(); ctx.arc(X - 5, Y - r * .9 - q * 8, 2.5, 0, TAU); ctx.arc(X + 5, Y - r * .9 - q * 8, 2.5, 0, TAU); ctx.fill(); }
  else if (m.k === 'bat') { const z = 42 + Math.sin(clock * 4 + m.ph) * 6, fp = Math.sin(clock * 22 + m.ph); shadow(m.x, m.y, 12, 5, .18); ctx.fillStyle = col; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X, Y - z); ctx.lineTo(X + s * 26, Y - z - 8 - fp * 10); ctx.lineTo(X + s * 16, Y - z + 8); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.arc(X, Y - z, 10, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(X - 5, Y - z - 3, 3, 3); ctx.fillRect(X + 2, Y - z - 3, 3, 3); }
  else if (m.k === 'golem') { shadow(m.x, m.y, r, r * .5); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(X - r, Y - r * 2.1, r * 2, r * 1.6, 8); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(X - r * .6, Y - r * 2.7, r * 1.2, r * .8, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9a3a'; ctx.fillRect(X - 9, Y - r * 2.4, 6, 5); ctx.fillRect(X + 3, Y - r * 2.4, 6, 5); ctx.fillStyle = '#7a766e'; ctx.fillRect(X - r - 8, Y - r * 1.9, 9, r * 1.3); ctx.fillRect(X + r - 1, Y - r * 1.9, 9, r * 1.3); }
  else if (m.k === 'skel') { shadow(m.x, m.y, 12, 5); ctx.fillStyle = col; ctx.fillRect(X - 6, Y - 14, 4, 14); ctx.fillRect(X + 2, Y - 14, 4, 14); ctx.beginPath(); ctx.roundRect(X - 8, Y - 34, 16, 20, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(X, Y - 42, 9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1d1b26'; ctx.fillRect(X - 5, Y - 44, 3, 3); ctx.fillRect(X + 2, Y - 44, 3, 3); ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X + 12, Y - 28, 12, -1.2, 1.2); ctx.stroke(); }
  else if (m.k === 'dragon') {
    const z = 70 + Math.sin(clock * 2) * 8, fp = Math.sin(clock * 6); shadow(m.x, m.y, r * 1.4, r * .55, .3);
    ctx.fillStyle = fl ? '#fff' : '#8a1a35'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X, Y - z - 10); ctx.lineTo(X + s * 120, Y - z - 50 - fp * 30); ctx.lineTo(X + s * 90, Y - z + 10); ctx.lineTo(X + s * 40, Y - z + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X, Y - z, r * .9, r * .55, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(X + 40, Y - z - 26, 22, 16, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(X + 48, Y - z - 30, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.moveTo(X + 30, Y - z - 40); ctx.lineTo(X + 24, Y - z - 58); ctx.lineTo(X + 38, Y - z - 42); ctx.fill();
  }
  if (m.hp < m.max) { const w = Math.max(30, r * 2), y = Y - (M.boss ? 150 : m.k === 'bat' ? 70 : m.k === 'golem' ? r * 2.9 : 58); ctx.fillStyle = 'rgba(29,27,38,.75)'; ctx.fillRect(X - w / 2, y, w, 5); ctx.fillStyle = '#ff9a3a'; ctx.fillRect(X - w / 2, y, w * m.hp / m.max, 5); if (M.boss) { ctx.font = '800 13px "M PLUS 1p",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('ドラゴン', X, y - 6); } }
}
function box3(x0, y0, x1, y1, H, top, front, stroke) {
  const tx = x0, ty = y0 * K - H, w = x1 - x0, d = (y1 - y0) * K;
  ctx.fillStyle = front; ctx.fillRect(tx, y1 * K - H, w, H);
  ctx.fillStyle = top; ctx.fillRect(tx, ty, w, d);
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(tx, ty, w, d + H); ctx.beginPath(); ctx.moveTo(tx, y1 * K - H); ctx.lineTo(tx + w, y1 * K - H); ctx.stroke(); }
}
function drawStatic(o) {
  if (o.t === 'tree') {
    const X = o.x, Y = o.y * K, s = o.s; shadow(o.x + 10, o.y + 6, 40 * s, 16 * s, .22);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(X - 7 * s, Y - 34 * s, 14 * s, 34 * s);
    ctx.fillStyle = '#2f7d32'; ctx.beginPath(); ctx.arc(X, Y - 62 * s, 34 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3f9442'; ctx.beginPath(); ctx.arc(X - 10 * s, Y - 70 * s, 22 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#58ad4f'; ctx.beginPath(); ctx.arc(X - 14 * s, Y - 76 * s, 10 * s, 0, TAU); ctx.fill();
  } else if (o.t === 'rock') {
    const X = o.x, Y = o.y * K, r = o.r; shadow(o.x + 6, o.y + 4, r * 1.1, r * .5, .25);
    ctx.fillStyle = '#7d7a74'; ctx.beginPath(); ctx.ellipse(X, Y - r * .45, r, r * .75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a19d95'; ctx.beginPath(); ctx.ellipse(X - r * .2, Y - r * .7, r * .6, r * .4, 0, 0, TAU); ctx.fill();
  } else if (o.t === 'wall') {
    const a = o.b.roofA < .95 && o.y1 > o.b.y1 - 30 ? .45 : 1; ctx.globalAlpha = a;
    box3(o.x0, o.y0, o.x1, o.y1, o.H, '#d9cdb8', '#a8987c', '#5d5244'); ctx.globalAlpha = 1;
  } else if (o.t === 'box') {
    const B = o;
    if (o.k === 'crate') { box3(o.x0, o.y0, o.x1, o.y1, o.H, '#d9a466', '#b07a42', '#6b4524'); ctx.strokeStyle = '#6b4524'; ctx.beginPath(); ctx.moveTo(o.x0, o.y1 * K - o.H); ctx.lineTo(o.x1, o.y1 * K); ctx.moveTo(o.x1, o.y1 * K - o.H); ctx.lineTo(o.x0, o.y1 * K); ctx.stroke(); }
    else if (o.k === 'barrel') { const X = o.x, Y = o.y1 * K; ctx.fillStyle = '#8a5a3a'; ctx.fillRect(X - 16, Y - o.H, 32, o.H); ctx.fillStyle = '#a8744c'; ctx.beginPath(); ctx.ellipse(X, Y - o.H, 16, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a4a52'; ctx.fillRect(X - 16, Y - o.H + 10, 32, 3); ctx.fillRect(X - 16, Y - 12, 32, 3); }
    else if (o.k === 'tansu') { box3(o.x0, o.y0, o.x1, o.y1, o.H, '#a8744c', '#7a4a2a', '#3e2414'); ctx.fillStyle = '#a8744c'; for (let i = 0; i < 3; i++) ctx.fillRect(o.x0 + 5, o.y1 * K - o.H + 6 + i * 20, o.x1 - o.x0 - 10, 15); ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(o.x, o.y1 * K - o.H + 13 + i * 20, 2.2, 0, TAU); ctx.fill(); } }
    else { box3(o.x0, o.y0, o.x1, o.y1, o.H, '#c0783a', '#8a4e22', '#3e2414'); ctx.fillStyle = '#ffd23f'; ctx.fillRect(o.x0, o.y1 * K - o.H + 8, o.x1 - o.x0, 4); ctx.fillRect(o.x - 4, o.y1 * K - o.H + 6, 8, 10); }
    if (B.hp < B.max) { ctx.fillStyle = 'rgba(29,27,38,.75)'; ctx.fillRect(o.x - 18, o.y0 * K - o.H - 10, 36, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(o.x - 18, o.y0 * K - o.H - 10, 36 * B.hp / B.max, 4); }
  }
}
function drawRoof(b) {
  if (b.roofA < .02) return; ctx.globalAlpha = b.roofA;
  const x = b.x0 - 8, w = b.x1 - b.x0 + 16, y = b.y0 * K - b.H - 14, d = (b.y1 - b.y0) * K + 10;
  ctx.fillStyle = b.col; ctx.fillRect(x, y, w, d);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < d; i += 16) ctx.fillRect(x, y + i, w, 3);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x, y + d, w, 10);
  ctx.strokeStyle = '#1d1b26'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, d + 10);
  ctx.globalAlpha = 1;
}
function drawLoot(l) {
  const it = l.it, c = it.w ? WP[it.w].c : it.a ? ARM[it.a].c : '#ff7a9c', b = Math.sin(clock * 4 + l.x) * 3, X = l.x, Y = l.y * K - 16 + b;
  shadow(l.x, l.y, 13, 5, .25);
  ctx.fillStyle = '#1d1b26'; ctx.beginPath(); ctx.arc(X, Y, 14, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X, Y, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(X - 3, Y - 3, 3, 0, TAU); ctx.fill();
  if (me.alive && near(l, me, 280)) { ctx.font = '800 11px "M PLUS 1p",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#1d1b26'; const n = lootName(it); ctx.strokeText(n, X, Y - 20); ctx.fillStyle = '#fff'; ctx.fillText(n, X, Y - 20); }
}

function draw() {
  ZM = clamp(Math.min(VH / 560, VW / 900), .5, 1.15);
  if (me.alive) { cam.x += (me.x - cam.x) * .15; cam.y += (me.y - cam.y) * .15; }
  else cam.x += Math.sin(clock * .1) * .6;
  const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#2b78a0'; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(dpr * ZM, 0, 0, dpr * ZM, dpr * (VW / 2 - cam.x * ZM + sx), dpr * (VH / 2 - cam.y * K * ZM + sy));
  const hw = VW / ZM / 2 + 140, hh = VH / ZM / K / 2 + 140, x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh + 260;
  const vis = o => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
  // 地面
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const o = 40 + i * 50 + Math.sin(clock * 1.5 + i) * 8; ctx.strokeRect(-o, -o * K, MAP + o * 2, (MAP + o * 2) * K); }
  ctx.fillStyle = '#e6d39a'; ctx.fillRect(-26, -26 * K, MAP + 52, (MAP + 52) * K);
  ctx.fillStyle = '#62b146'; ctx.fillRect(0, 0, MAP, MAP * K);
  for (const q of patches) if (q.x > x0 - q.r && q.x < x1 + q.r && q.y > y0 - q.r && q.y < y1 + q.r) { ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(q.x, q.y * K, q.r, q.r * K, 0, 0, TAU); ctx.fill(); }
  for (const b of buildings) if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1) {
    ctx.fillStyle = '#b8936a'; ctx.fillRect(b.x0, b.y0 * K, b.x1 - b.x0, (b.y1 - b.y0) * K);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let x = b.x0; x < b.x1; x += 40) ctx.fillRect(x, b.y0 * K, 2, (b.y1 - b.y0) * K);
  }
    ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#a88a10'; ctx.lineWidth = 1.5;
  for (const o of orbs) if (vis(o)) { const X = o.x, Y = o.y * K - 6 + Math.sin(clock * 5 + o.x) * 2, s = o.v > 9 ? 8 : 6; ctx.beginPath(); ctx.moveTo(X, Y - s); ctx.lineTo(X + s * .7, Y); ctx.lineTo(X, Y + s); ctx.lineTo(X - s * .7, Y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (const f of fx) if (f.k === 'ring' || f.k === 'met') {
    ctx.save(); ctx.translate(f.x, f.y * K); ctx.scale(1, K);
    if (f.k === 'ring') { ctx.strokeStyle = f.col; ctx.globalAlpha = Math.min(1, f.life * 3); ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, f.r * (1.2 - f.life), 0, TAU); ctx.stroke(); }
    else { const k = 1 - f.life / .9; ctx.fillStyle = 'rgba(255,60,30,.22)'; ctx.strokeStyle = '#ff3a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 95 * k, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // 奥行きでソートして描く
  const L = [];
  for (const o of query(x0, y0, x1, y1)) L.push([o.y1 != null && o.t !== 'tree' && o.t !== 'rock' ? o.y1 : o.y, 0, o]);
  for (const b of buildings) if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1 + 200) L.push([b.y1 + 1, 1, b]);
  for (const l of loot) if (vis(l)) L.push([l.y, 2, l]);
  for (const m of mobs) if (vis(m)) L.push([m.y + (m.k === 'bat' ? 30 : m.k === 'dragon' ? 120 : 0), 3, m]);
  for (const p of P) if (p.alive && vis(p)) L.push([p.y, 4, p]);
  for (const b of bul) if (vis(b)) L.push([b.y, 5, b]);
  for (const f of fx) if (f.k !== 'ring' && f.k !== 'met' && f.x != null && vis(f)) L.push([f.y + 1, 6, f]);
  L.sort((a, b) => a[0] - b[0]);
  for (const [, t, o] of L) {
    if (t === 0) drawStatic(o); else if (t === 1) drawRoof(o); else if (t === 2) drawLoot(o); else if (t === 3) drawMob(o); else if (t === 4) drawChar(o, o.x, o.y);
    else if (t === 5) {
      const X = o.x, Y = o.y * K - (o.own.boss ? 60 : 26);
      shadow(o.x, o.y, o.r, o.r * .4, .18);
      if (o.kind === 'magic') { ctx.fillStyle = o.col; ctx.shadowColor = o.col; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(X, Y, o.r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, o.r * .4, 0, TAU); ctx.fill(); }
      else { const l = hyp(o.vx, o.vy), ux = o.vx / l, uy = o.vy / l * K; ctx.strokeStyle = o.kind === 'arrow' ? '#e8e2d0' : '#fff2a8'; ctx.lineWidth = o.kind === 'arrow' ? 3 : o.r * .9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X - ux * 16, Y - uy * 16); ctx.lineTo(X, Y); ctx.stroke(); }
    } else {
      const f = o;
      if (f.k === 'p') { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y * K - f.z, f.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      if (f.k === 'txt') { ctx.font = '19px "Russo One",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1d1b26'; ctx.strokeText(f.s, f.x, f.y * K - f.z); ctx.fillStyle = f.col; ctx.fillText(f.s, f.x, f.y * K - f.z); }
      if (f.k === 'arc') { ctx.save(); ctx.translate(f.x, f.y * K - 24); ctx.scale(1, K); ctx.strokeStyle = f.col; ctx.globalAlpha = f.life / .15; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, f.r, f.a - f.arc, f.a + f.arc); ctx.stroke(); ctx.restore(); }
      if (f.k === 'flash') { ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(f.x, f.y * K - 26, 8, 0, TAU); ctx.fill(); }
      if (f.k === 'nade') { shadow(f.x, f.y, 8, 3); ctx.fillStyle = '#2b3a2e'; ctx.beginPath(); ctx.arc(f.x, f.y * K - f.z - 10, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff5a36'; ctx.fillRect(f.x - 2, f.y * K - f.z - 19, 4, 4); }
    }
  }
  for (const f of fx) if (f.k === 'bolt') { ctx.strokeStyle = '#fff36b'; ctx.lineWidth = 4; ctx.shadowColor = '#fff36b'; ctx.shadowBlur = 12; ctx.beginPath(); f.pts.forEach(([x, y], i) => { const Y = y * K - 26; if (!i) ctx.moveTo(x, Y); else { const [px, py] = f.pts[i - 1], PY = py * K - 26; for (let k = 1; k <= 4; k++) ctx.lineTo(px + (x - px) * k / 4 + (k < 4 ? R(-12, 12) : 0), PY + (Y - PY) * k / 4 + (k < 4 ? R(-12, 12) : 0)); } }); ctx.stroke(); ctx.shadowBlur = 0; }
  for (const f of fx) if (f.k === 'met') { const k = 1 - f.life / .9, h = (1 - k) * 500; ctx.fillStyle = '#5a3b2a'; ctx.beginPath(); ctx.arc(f.x + h * .3, f.y * K - h, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.arc(f.x + h * .3 + 6, f.y * K - h - 14, 12, 0, TAU); ctx.fill(); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (me.alive && me.hp / maxHp(me) < .3) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .3, VW / 2, VH / 2, Math.max(VW, VH) * .7); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,0,0,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  for (const id in sticks) { const s = sticks[id]; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 56, 0, TAU); ctx.stroke(); ctx.fillStyle = s.side === 'L' ? 'rgba(255,255,255,.55)' : 'rgba(255,90,54,.7)'; ctx.beginPath(); ctx.arc(s.ox + s.dx, s.oy + s.dy, 24, 0, TAU); ctx.fill(); }
}

/* ---------- HUD ---------- */
const mm = $('mm'), mx2 = mm.getContext('2d');
function drawMini() {
  const W = mm.width, k = W / MAP;
  const g = mx2.createLinearGradient(0, 0, W, W); g.addColorStop(0, '#4d8f3a'); g.addColorStop(1, '#3a7030');
  mx2.fillStyle = g; mx2.fillRect(0, 0, W, W);
  mx2.strokeStyle = 'rgba(255,255,255,.07)'; mx2.lineWidth = 1;
  for (let i = 1; i < 6; i++) { const v = W * i / 6; mx2.beginPath(); mx2.moveTo(v, 0); mx2.lineTo(v, W); mx2.moveTo(0, v); mx2.lineTo(W, v); mx2.stroke(); }
  for (const b of buildings) { mx2.fillStyle = 'rgba(0,0,0,.3)'; mx2.fillRect(b.x0 * k + 1, b.y0 * k + 1, Math.max(3, (b.x1 - b.x0) * k), Math.max(3, (b.y1 - b.y0) * k)); mx2.fillStyle = b.col; mx2.fillRect(b.x0 * k, b.y0 * k, Math.max(3, (b.x1 - b.x0) * k), Math.max(3, (b.y1 - b.y0) * k)); }
  const vw = VW / ZM * k, vh = VH / ZM / K * k;
  mx2.fillStyle = 'rgba(255,255,255,.08)'; mx2.fillRect(cam.x * k - vw / 2, cam.y * k - vh / 2, vw, vh);
  mx2.strokeStyle = 'rgba(255,255,255,.55)'; mx2.strokeRect(cam.x * k - vw / 2, cam.y * k - vh / 2, vw, vh);
  const top = [...P].filter(p => p.alive).sort((a, b) => b.score - a.score)[0];
  if (top && top !== me) { const x = top.x * k, y = top.y * k; mx2.fillStyle = '#ffcf4a'; mx2.strokeStyle = '#1d1b26'; mx2.lineWidth = 1.5; mx2.beginPath(); mx2.moveTo(x - 7, y + 4); mx2.lineTo(x - 7, y - 3); mx2.lineTo(x - 3.5, y); mx2.lineTo(x, y - 6); mx2.lineTo(x + 3.5, y); mx2.lineTo(x + 7, y - 3); mx2.lineTo(x + 7, y + 4); mx2.closePath(); mx2.fill(); mx2.stroke(); }
  for (const m of mobs) if (m.k === 'dragon') { const x = m.x * k, y = m.y * k, pr = 7 + Math.sin(clock * 6) * 2; mx2.fillStyle = 'rgba(255,42,74,.3)'; mx2.beginPath(); mx2.arc(x, y, pr + 5, 0, TAU); mx2.fill(); mx2.fillStyle = '#ff2a4a'; mx2.strokeStyle = '#fff'; mx2.lineWidth = 2; mx2.beginPath(); mx2.arc(x, y, 6, 0, TAU); mx2.fill(); mx2.stroke(); }
  if (me.alive) { const x = me.x * k, y = me.y * k, a = me.dir; mx2.save(); mx2.translate(x, y); mx2.rotate(a); mx2.fillStyle = '#fff'; mx2.strokeStyle = '#1d1b26'; mx2.lineWidth = 2; mx2.beginPath(); mx2.moveTo(8, 0); mx2.lineTo(-5, -5.5); mx2.lineTo(-2.5, 0); mx2.lineTo(-5, 5.5); mx2.closePath(); mx2.stroke(); mx2.fill(); mx2.restore(); }
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
let myRank = 0;
function drawLB() {
  const s = [...P].filter(p => p.alive).sort((a, b) => b.score - a.score), mi = s.indexOf(me);
  myRank = mi + 1; $('online').textContent = s.length;
  const row = (p, i) => `<li class="${p === me ? 'me ' : ''}${i < 3 ? 'g' + (i + 1) : ''}"><span class="r">${i + 1}</span><span class="n">${esc(p.name)}</span><span class="s">${fmt(p.score)}</span></li>`;
  let h = s.slice(0, 8).map(row).join('');
  if (mi >= 8) h += `<li class="gap">・・・</li>` + row(me, mi);
  $('lbl').innerHTML = h;
  $('pos').textContent = me.alive ? `${mi + 1}位 / ${s.length}` : '-';
}
const fmt = v => { v = Math.floor(v); return v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(v); };
const wIcon = w => w === 'fist' ? 'fist' : WP[w].melee ? 'sword' : WP[w].staff ? 'staff' : 'gun';
let hc = '', trailT = 0;
function hud(dt) {
  lbT -= dt; mmT -= dt;
  if (lbT <= 0) { drawLB(); lbT = .5; }
  if (mmT <= 0) { drawMini(); mmT = .15; }
  const c = CLS[me.cls], mh = maxHp(me);
  const scdMax = c.skc * (1 - .12 * (me.ab.cool || 0)), cdS = clamp(me.scd / scdMax, 0, 1), cdD = clamp(me.dcd / 2.4, 0, 1);
  setCd($('bSkill'), cdS, me.scd); setCd($('bDash'), cdD, me.dcd);
  const s = [Math.ceil(me.hp), mh, me.lv, Math.floor(me.xp), me.armor, Math.floor(me.score), me.w, me.cls, me.name, me.kills].join();
  if (s === hc) return; hc = s;
  $('nm').textContent = me.name || '-'; $('cls').textContent = c.n; $('lv').textContent = 'Lv' + me.lv;
  const hr = clamp(me.hp / mh, 0, 1);
  $('hpB').style.width = hr * 100 + '%'; $('hpTr').style.width = hr * 100 + '%'; $('hp').classList.toggle('low', hr < .3);
  $('seg').style.setProperty('--seg', (25 / mh * 100) + '%');
  $('hpT').textContent = Math.max(0, Math.ceil(me.hp)) + ' / ' + mh;
  $('xpR').style.strokeDashoffset = 163.4 * (1 - clamp(me.xp / me.next, 0, 1));
  $('arm').innerHTML = [1, 2, 3].map(i => `<svg class="ic ${i <= me.armor ? 'on' : ''}" style="--c:${ARM[me.armor]?.c || '#cfd6de'}"><use href="#i-shield"/></svg>`).join('');
  $('score').textContent = fmt(me.score); $('kills').textContent = me.kills; $('kills2').textContent = me.kills;
  $('wep').textContent = WP[me.w].n; $('wIc').setAttribute('href', '#i-' + wIcon(me.w));
  $('skN').textContent = c.skn; $('skI').setAttribute('href', '#i-' + c.ic);
  document.documentElement.style.setProperty('--meh', $('me').offsetHeight + 'px');
  if (portCls !== me.cls + me.w + me.armor) drawPortrait();
}
function setCd(el, f, sec) {
  const st = el._s || (el._s = {cd:el.querySelector('.cd'), sec:el.querySelector('.sec'), last:-1});
  const key = Math.round(f * 60);
  if (key === st.last) return; st.last = key;
  st.cd.style.background = f > 0 ? `conic-gradient(rgba(8,6,14,.72) ${f * 360}deg, transparent 0)` : 'none';
  st.sec.textContent = f > 0 ? Math.ceil(sec) : '';
  el.classList.toggle('ready', f <= 0); el.classList.toggle('cool', f > 0);
}
let portCls = '';
function drawPortrait() {
  portCls = me.cls + me.w + me.armor;
  const c = $('portC'), g = c.getContext('2d'), real = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96);
  g.setTransform(2.1, 0, 0, 2.1, 48, 140);
  ctx = g; drawChar({cls:me.cls, w:me.w, dir:.3, walk:0, flash:0, armor:me.armor, spawn:0}, 0, 0, true); ctx = real;
}

/* ---------- ロビー ---------- */
let myCls = 'mage';
try { const sv = JSON.parse(localStorage.getItem('magigun') || '{}'); if (sv.name) $('name').value = sv.name; if (CLS[sv.cls]) myCls = sv.cls; } catch (e) {}
function buildClassCards() {
  const bar = (l, v) => `<span>${l}</span><i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= v ? 'on' : ''}"></u>`).join('')}</i>`;
  $('cls2').innerHTML = Object.entries(CLS).map(([k, c]) => `<button data-k="${k}" aria-pressed="${k === myCls}"><canvas width="84" height="84" data-k="${k}"></canvas><b>${c.n}</b><span class="bars">${bar('体力', c.st[0])}${bar('火力', c.st[2])}${bar('射程', c.st[3])}</span></button>`).join('');
  for (const cv2 of $('cls2').querySelectorAll('canvas')) {
    const g = cv2.getContext('2d'), k = cv2.dataset.k, real = ctx;
    g.setTransform(1.75, 0, 0, 1.75, 42, 118);
    ctx = g; drawChar({cls:k, w:CLS[k].w, dir:.35, walk:0, flash:0, armor:0, spawn:0}, 0, 0, true); ctx = real;
  }
  setHeroName();
}
$('cls2').onclick = e => { const b = e.target.closest('button'); if (!b) return; myCls = b.dataset.k; [...$('cls2').children].forEach(x => x.setAttribute('aria-pressed', x === b)); setHeroName(); };
function setHeroName() { const c = CLS[myCls]; $('cname').innerHTML = `<small>${c.role}</small>${c.n}`; const sk = document.createElement('span'); sk.style.cssText = 'display:block;font-size:11px;font-weight:700;color:#cfc6e0'; sk.textContent = 'スキル：' + c.skn + '　' + c.d; $('cname').append(sk); }
const heroC = $('heroC'), hg = heroC.getContext('2d');
function drawHero(t) {
  const W = heroC.clientWidth, H = heroC.clientHeight; if (!W || !H) return;
  if (heroC.width !== W * dpr) { heroC.width = W * dpr; heroC.height = H * dpr; }
  const c = CLS[myCls], cx = W * .66, gy = H * .74, s = clamp(H / 175, 1, 2.1);
  hg.setTransform(dpr, 0, 0, dpr, 0, 0); hg.clearRect(0, 0, W, H);
  const glow = hg.createRadialGradient(cx, gy - 40 * s, 10, cx, gy - 40 * s, 110 * s); glow.addColorStop(0, c.col + '88'); glow.addColorStop(1, 'transparent');
  hg.fillStyle = glow; hg.fillRect(0, 0, W, H);
  hg.save(); hg.translate(cx, gy); hg.scale(1, .32); hg.rotate(t * .4);
  hg.strokeStyle = 'rgba(255,207,74,.55)'; hg.lineWidth = 3; hg.beginPath(); hg.arc(0, 0, 70 * s, 0, TAU); hg.stroke();
  hg.lineWidth = 1.5; hg.beginPath(); hg.arc(0, 0, 58 * s, 0, TAU); hg.stroke();
  hg.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * TAU * 2 / 5; hg.lineTo(Math.cos(a) * 58 * s, Math.sin(a) * 58 * s); } hg.stroke();
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; hg.fillStyle = '#ffcf4a'; hg.beginPath(); hg.arc(Math.cos(a) * 64 * s, Math.sin(a) * 64 * s, 2.2 * s, 0, TAU); hg.fill(); }
  hg.restore();
  for (let i = 0; i < 14; i++) { const ph = (t * .35 + i / 14) % 1, a = i * 2.4; hg.fillStyle = `rgba(255,220,140,${(1 - ph) * .8})`; hg.beginPath(); hg.arc(cx + Math.cos(a) * 60 * s, gy - ph * 120 * s, 2 * s * (1 - ph * .5), 0, TAU); hg.fill(); }
  hg.save(); hg.translate(cx, gy - Math.sin(t * 2) * 3 * s); hg.scale(s * 1.6, s * 1.6);
  hg.fillStyle = 'rgba(0,0,0,.35)'; hg.beginPath(); hg.ellipse(0, 2, 20, 6, 0, 0, TAU); hg.fill();
  const real = ctx; ctx = hg; const prevClock = clock; drawChar({cls:myCls, w:c.w, dir:.35 + Math.sin(t * .8) * .25, walk:0, flash:0, armor:0, spawn:0}, 0, 0, true); ctx = real; clock = prevClock;
  hg.restore();
}

function start() {
  const name = ($('name').value || '').trim().slice(0, 10) || 'ななし';
  try { localStorage.setItem('magigun', JSON.stringify({name, cls:myCls})); } catch (e) {}
  me.name = name; spawnPlayer(me, myCls); pend = 0; $('lvl').hidden = true; drawAbil(); hc = ''; portCls = '';
  cam.x = me.x; cam.y = me.y; playT = 0; $('hint').classList.remove('off');
  $('menu').hidden = true;
  msg(CLS[myCls].n + ' 出撃', '箱やタンスを壊して装備を集めよう', 1.8);
}
function showDeath() {
  const t = Math.floor(clock - me.born);
  $('deadT').textContent = 'やられた… ' + killedBy + ' に倒された'; $('deadT').hidden = false;
  $('stats').innerHTML = `<div>順位<b>${myRank || '-'}位</b></div><div>スコア<b>${fmt(me.score)}</b></div><div>レベル<b>${me.lv}</b></div><div>キル・生存<b>${me.kills}・${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b></div>`;
  $('stats').hidden = false; $('start').textContent = 'もう一度'; $('menu').hidden = false; $('lvl').hidden = true; pend = 0;
}
$('start').onclick = start;
$('fs').onclick = async () => { try { if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); try { await screen.orientation.lock('landscape'); } catch (e) {} } else await document.exitFullscreen(); } catch (e) { msg('全画面にできません', 'ホーム画面に追加すると全画面で遊べます', 2); } };
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('inst').hidden = false; });
$('inst').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('inst').hidden = true; };
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|claudeusercontent/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- 入力 ---------- */
const doDash = () => { if (me.alive && me.dcd <= 0) { me.dash = .2; me.dcd = 2.4; } };
const doSkill = () => { if (me.alive) useSkill(me); };
for (const [id, fn] of [['bDash', doDash], ['bSkill', doSkill]]) { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.classList.add('press'); fn(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => el.classList.remove('press')); }
const pos = e => ({x:e.clientX, y:e.clientY});
cv.addEventListener('pointerdown', e => {
  const p = pos(e);
  if (e.pointerType === 'mouse') { mouse = p; if (e.button === 2) doSkill(); else { inp.fire = true; inp.auto = false; } return; }
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const L = p.x < VW / 2; if (L && Object.values(sticks).some(s => s.side === 'L')) return;
  sticks[e.pointerId] = {side:L ? 'L' : 'R', ox:p.x, oy:p.y, dx:0, dy:0};
  if (!L) { inp.fire = true; inp.auto = true; }
});
cv.addEventListener('pointermove', e => {
  const p = pos(e); if (e.pointerType === 'mouse') { mouse = p; return; }
  const s = sticks[e.pointerId]; if (!s) return;
  let dx = p.x - s.ox, dy = p.y - s.oy; const l = Math.hypot(dx, dy); if (l > 56) { dx *= 56 / l; dy *= 56 / l; } s.dx = dx; s.dy = dy;
  if (s.side === 'L') { inp.mx = dx / 56; inp.my = dy / 56; } else if (l > 14) { inp.auto = false; inp.ax = dx; inp.ay = dy / K; }
});
const up = e => { if (e.pointerType === 'mouse') { if (e.button !== 2) inp.fire = false; return; } const s = sticks[e.pointerId]; if (!s) return; if (s.side === 'L') { inp.mx = inp.my = 0; } else { inp.fire = false; inp.ax = inp.ay = 0; } delete sticks[e.pointerId]; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') start(); return; }
  const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1) keys[k] = 1;
  if (k === ' ') { e.preventDefault(); doDash(); } if (k === 'q' || k === 'e' || k === 'shift') doSkill();
  if ('123'.includes(k) && k.length === 1) choose(+k - 1);
  if (k === 'enter' && !$('menu').hidden) start();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; inp.fire = false; });

/* ---------- ループ ---------- */
let last = 0, playT = 0;
function loop(t) {
  const dt = Math.min(.033, (t - last) / 1000 || 0); last = t;
  update(dt); draw(); hud(dt);
  if (!$('menu').hidden) drawHero(t / 1000);
  else if (me.alive) { playT += dt; if (playT > 9) $('hint').classList.add('off'); }
  requestAnimationFrame(loop);
}
reset();
buildClassCards();
requestAnimationFrame(t => { last = t; loop(t); });
})();
