// 눈썰매, 달집과 강강술래, 먹거리 골목, 복주머니 찾기, 마을 꾸미기
'use strict';
const STALL = [-27, -11, 12].map((d, i) => { const a = d * PI / 180; return { x: Math.cos(a) * 14.2, z: Math.sin(a) * 14.2, k: i }; }), FOOD = [['붕어빵', 'bung', '팥 가득! 머리부터 먹어야지'], ['어묵', 'odeng', '후후… 국물이 끝내줘'], ['호떡', 'hotteok', '앗 뜨거! 꿀 흐른다']];
const HOME = [[-12.5, -35, 0], [13, -35, 0], [27, -28, 0], [40, -25, 0], [62, 2, -PI / 2], [45, 27, -PI / 2], [45, 40, -PI / 2], [-56, 30, PI / 2], [-52, 47, PI / 2]];
const keepOut = (x, z) => x > HILL.x - 15 && x < HILL.x + 15 && z < -4 || Math.hypot(x - FIRE.x, z - FIRE.z) < 13 || HOME.some(h => Math.abs(x - h[0]) < 7 && Math.abs(z - h[1]) < 7) || x > -34 && x < -14 && z > 12 && z < 24;
const MOUND = [[-3.5, -60], [3, -54], [-1, -47], [5, -42], [-5, -38], [1.5, -31], [-3, -25], [4.5, -22]].map(([x, z]) => [HILL.x + x, z]), BOOST = [[3.5, -62], [-4, -51], [2, -40], [-1.5, -33], [0, -24]].map(([x, z]) => [HILL.x + x, z]), GOALZ = -12, TOPZ = -76;
const onTop = o => Math.abs(o.x - HILL.x) < 8 && o.z < -70 && o.y > 8;

/* ---------- 짓기 ---------- */
let flames = [], fireL, kites = [], skyL, bulbs, pouches = [], glowP;
function buildFest() {
  const M = MODEL; { const W = 30, L = 84, g = new THREE.PlaneGeometry(W, L, 40, 120).rotateX(-PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + HILL.x, z = P.getZ(i) - 46, h = terra(x, z); P.setXYZ(i, x, h > .01 ? h : -.12, z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9ecff', roughness: 1 })); m.receiveShadow = true; scene.add(m); }
  const flag = (x, z, c) => { const m = slab(.12, 1.5, .12, '#8a5631'), f = slab(.75, .42, .05, c); m.position.set(x, terra(x, z) + .7, z); f.position.set(x + .4, terra(x, z) + 1.25, z); scene.add(m, f); }; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) flag(HILL.x + s * 7.6, -68 + i * 6.5, ['#e5392c', '#ffd23c', '#3577e0'][i % 3]);
  for (const [x, z] of MOUND) mesh(M.snowduck, vmat, x, terra(x, z) - .1, z, PI).scale.setScalar(.8); for (const [x, z] of BOOST) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: arrowTex(), transparent: true, depthWrite: false })); m.position.set(x, terra(x, z) + .12, z); m.rotation.x = Math.atan((terra(x, z - .5) - terra(x, z + .5))); scene.add(m); }
  mesh(M.arch, vmat, HILL.x, 0, GOALZ); for (const s of [-1, 1]) solid(HILL.x + s * 6.6, GOALZ, .5, .5, 5); mesh(M.arch, vmat, HILL.x, terra(HILL.x, -72), -72); sign('눈썰매장 출발', HILL.x, 20, -72, 7, '#3577e0'); sign('썰매 도착', HILL.x, 7, GOALZ, 5, '#3577e0');
  for (let i = 0; i < 5; i++) mesh(M.sled, vmat, HILL.x - 4 + i * 2, terra(0, 0) + terra(HILL.x, -80), -80.5, rnd(-.3, .3));
  // 한옥 마을
  many(M.house, vmat, HOME.map(([x, z, r]) => [x, 0, z, r, 1]), true); many(M.housel, lampMat, HOME.map(([x, z, r]) => [x, 0, z, r, 1]), false); for (const [x, z, r] of HOME) r ? solid(x, z, 5, 8, 5) : solid(x, z, 8, 5, 5);
  // 먹거리 골목
  for (const s of STALL) { const r = Math.atan2(-s.x, -s.z); mesh(M['stall' + s.k], vmat, s.x, 0, s.z, r); solid(s.x, s.z, 2.6, 2.8, 3.2); sign(FOOD[s.k][0], s.x, 4.3, s.z, 3.2, ['#dd3b2a', '#2f8a6d', '#e07a1e'][s.k]); }
  // 달집
  mesh(M.dal, vmat, FIRE.x, 0, FIRE.z); solid(FIRE.x, FIRE.z, 5, 5, 6); sign('달집, 강강술래', FIRE.x, 10.5, FIRE.z, 6, '#c2502a'); fireL = new THREE.PointLight('#ff7a2c', 1.6, 26, 1.5); fireL.position.set(FIRE.x, 5, FIRE.z); scene.add(fireL);
  flames = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: ['#ff3d0a', '#ff7410', '#ffb521'][i % 3], transparent: true, opacity: .8, depthWrite: false, fog: false, toneMapped: false })); m.a = i * 2.4; m.r = .9 * (1 - (i % 4) / 5); m.y0 = 2.6 + i % 4 * .9; scene.add(m); return m; });
  // 꽃 덤불, 눈오리, 연
  const B = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, x = Math.cos(a) * 19, z = Math.sin(a) * 19; if (z < -9 && Math.abs(x) < 15 || Math.abs(x) < 4 && z > 0 || x > 16 && z > 3 || x < -17 && Math.abs(z - 3) < 5 || x < -12 && z > 9) continue; B.push([x, 0, z, a, rnd(.8, 1.15)]); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.push([s * (8.2 + i * 1.6), 0, -9.6 - i * .4, i, .9]); many(M.bush, vmat, B, true);
  for (const [x, z, r] of [[-5.5, 17.5, .4], [5.5, 17.5, -.4], [18.5, -13, -.9], [-26, 16, .6], [-30, 25, 1]]) { mesh(M.snowduck, vmat, x, 0, z, r); solid(x, z, 1.4, 1.4, 1.9); }
  kites = [[-20, 21, -30], [22, 24, -34], [34, 19, 14], [-30, 20, 40], [8, 26, 44], [-52, 23, 4]].map(([x, y, z], i) => { const m = mesh(M.kite, vmat, x, y, z, rnd(-.5, .5), false); m.scale.setScalar(1.7); m.p = [x, y, z, i]; return m; });
  // 줄전구: 가로등 사이를 잇는다
  const pole = []; for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI + PI / 2; pole.push(Math.abs(a - 1.5 * PI) < .5 ? null : [Math.cos(a) * 17, 4.1, Math.sin(a) * 17]); } const Q = [], line = [], hang = (p, q, n, sag) => { let l; for (let i = 0; i <= n; i++) { const u = i / n, v = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - Math.sin(u * PI) * sag, p[2] + (q[2] - p[2]) * u]; if (l) line.push(...l, ...v); l = v; if (i && i < n) Q.push(v); } };
  pole.forEach((p, i) => { const q = pole[(i + 1) % 10]; if (p && q) hang(p, q, 13, .8); }); for (const s of [-1, 1]) { hang([s * 6.4, 5.2, -11], [s * 13.75, 4.1, -10], 12, .9); hang([s * 3.1, 4.8, 20.5], [s * 17 * Math.cos(PI * .4), 4.1, 17 * Math.sin(PI * .4)], 6, .4); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) hang([HILL.x + s * 7.6, terra(HILL.x, -68 + i * 6.5) + 1.45, -68 + i * 6.5], [HILL.x + s * 7.6, terra(HILL.x, -61.5 + i * 6.5) + 1.45, -61.5 + i * 6.5], 7, .3);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#4a3560' }))); }
  bulbs = many(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), Q.map(p => [...p, 0, 1]), false); Q.forEach((_, i) => bulbs.setColorAt(i, C(['#ffb52e', '#ff4a3a', '#3f9bff', '#5fd04a', '#ff5f9e'][i % 5])));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q.flatMap((_, i) => C(['#ffb04a', '#ff5a4a', '#4a9aff', '#6fd060', '#ff6aa4'][i % 5]).toArray()), 3)); glowP = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, size: 1.5, vertexColors: true, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); scene.add(glowP); }
  // 징검돌 길
  const S = [], way = (L) => { for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let k = 0; k < n; k++) S.push([a[0] + (b[0] - a[0]) * k / n + rnd(-.25, .25), .03, a[1] + (b[1] - a[1]) * k / n + rnd(-.25, .25), rnd(0, 6), rnd(.8, 1.1)]); } }; way([[-17, -5], [-25, -8], [-34, -10]]); way([[-17, 6], [-23, 6]]); way([[-14, 11], [-24, 19], [-32, 29]]); way([[17, 9], [21, 10]]); way([[14, 12], [20, 19]]); way([[0, 17.5], [0, 27]]); many(new THREE.CylinderGeometry(.55, .6, .08, 9), new THREE.MeshStandardMaterial({ color: '#b3a6cc', roughness: .9 }), S, false).receiveShadow = true;
  // 하늘에 떠다니는 풍등
  skyL = many(M.lamp, lampMat, Array.from({ length: 46 }, () => [0, 0, 0, 0, 1]), false); skyL.p = Array.from({ length: 46 }, () => [rnd(-75, 75), rnd(14, 46), rnd(-85, 60), rnd(0, 6), rnd(1.4, 2.3)]);
  pouches = Array.from({ length: LUCKN }, () => { const m = mesh(M.pouch, vmat, 0, -9, 0); m.visible = false; return m; });
}
let arrT; function arrowTex() { if (arrT) return arrT; const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; for (const [y, k] of [[22, '#ffd23c'], [56, '#ff9a2e'], [90, '#ff5a45']]) { g.strokeStyle = k; g.beginPath(); g.moveTo(26, y - 6); g.lineTo(64, y + 20); g.lineTo(102, y - 6); g.stroke(); } arrT = new THREE.CanvasTexture(c); arrT.encoding = THREE.sRGBEncoding; return arrT; }

/* ---------- 눈썰매 ---------- */
let sledAt = 0; const TIMED = { obby: 1, sled: 1 };
function sledGo() { if (P?.side && tugLock()) return; me.lie = me.ring = 0; run = null; me.sled = 1; me.st = 0; me.sp = 5; sledAt = 0; if (!onTop(me)) tele(HILL.x, TOPZ, terra(HILL.x, TOPZ)); me.yaw = 0; me.act = null; camYaw = PI; pitch = .3; dist = 10; say(me, '출바알~!', 1.6); snd.whee(); sendPos(true); }
function sledEnd() { me.sled = 0; me.vz = Math.min(me.vz, 6); sendPos(true); }
function sledStep(dt) {
  if (sledAt && real() >= sledAt) { if (onTop(me)) sledGo(); sledAt = 0; }
  if (!me.sled) return; me.st += dt; const inx = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, -1, 1); me.sp += ((me.sp > 12 ? 11 : 12) - me.sp) * dt * (me.sp > 12 ? .55 : .8); me.vx += (-inx * 8.5 - me.vx) * Math.min(1, dt * 5); me.vz = me.sp; const side = 6.9 - 1.5 * sm((me.z + 34) / 14), lim = HILL.x + Math.sign(me.x - HILL.x) * side; if (Math.abs(me.x - HILL.x) > side) { me.x = lim; me.vx = 0; }
  if (Math.random() < dt * 26) spark(me.x + rnd(-.5, .5), me.y + .2, me.z - .6, rnd(-1.5, 1.5), rnd(1, 3), -1, white, .5, 7);
  for (const m of MOUND) if (me.bump !== m && Math.hypot(me.x - m[0], me.z - m[1]) < 1.15 && me.y < terra(...m) + 1.3) { me.bump = m; me.sp = 3.2; me.vy = 4; me.air = true; me.sv -= 3; puff(me.x, me.y + .5, me.z); snd.puff(); say(me, pick(['쿵!', '으악 눈오리!', '미안해 눈오리야!']), 1.5); }
  for (const b of BOOST) if (me.boost !== b && Math.abs(me.x - b[0]) < 1.7 && Math.abs(me.z - b[1]) < 1.3 && !me.air) { me.boost = b; me.sp = 18.5; snd.boing(); say(me, '슝!', 1); }
  if (me.z > GOALZ) { const t = +me.st.toFixed(1); sledEnd(); me.boost = me.bump = null; if (t < 3) return; say(me, '도착! ' + fmt(t), 5); act(me, 'cheer', 2.5); feed(me.n, '눈썰매 ' + fmt(t)); Net.send('sf', { v: t }, true); Rec.add('sled', t); snd.win(); burst(me.x, me.y + 7, me.z, 80, 9); }
}

/* ---------- 강강술래: 시계에 맞춰 도니까 모두에게 똑같이 보인다 ---------- */
const TUNE = [0, 2, 3, 2, 0, 0, -1, 0, 3, 4, 3, 2, 0, 2, -1, null], SCALE = [262, 311, 349, 392, 466, 523], RINGR = 6.4; let beat = -1;
function ringStep(dt) {
  const L = [...(me.ring ? [[Net.id, me]] : []), ...[...friends].filter(([, o]) => o.ring)].sort((a, b) => a[0] < b[0] ? -1 : 1); if (!L.length) return; const t = real() / 1000 % 3600;
  L.forEach(([, o], i) => { const a = t * .62 + i / L.length * 2 * PI, x = FIRE.x + Math.cos(a) * RINGR, z = FIRE.z + Math.sin(a) * RINGR; o.vx = clamp((x - o.x) * 5, -9, 9); o.vz = clamp((z - o.z) * 5, -9, 9); if (o !== me) { o.ex = o.ez = 0; if (Math.hypot(x - o.x, z - o.z) > 9) { o.x = x; o.z = z; } } });
  const b = Math.floor(t / .42); if (b !== beat && near(FIRE, 20)) { beat = b; const n = TUNE[b % 16]; if (n != null) snd.pluck(SCALE[n + 1]); if (b % 4 === 0) snd.drum(); if (b % 32 === 0) pick(L)[1] && say(L[b / 32 % L.length | 0][1], '강강~ 술래~', 2.6); }
}
function ringOn() { me.ring = me.ring ? 0 : 1; me.vx = me.vz = 0; if (me.ring) { me.lie = 0; dist = Math.max(dist, 15); feed(me.n, '강강술래 돈다!'); Net.send('rg', {}); } sendPos(true); }

/* ---------- 먹거리 ---------- */
let foodAt = 0; const stall = () => STALL.find(s => near(s, 4.8));
function eat(o, k) { if (o.fm) o.m.tilt.remove(o.fm); const m = o.fm = new THREE.Mesh(MODEL[FOOD[k][1]], vmat); m.position.set(.34, .62, .62); m.scale.setScalar(1.45); o.m.tilt.add(m); o.bite = uT.value + 6; o.warm = Math.max(o.warm || 35, 55); act(o, 'eat', 5.6); say(o, FOOD[k][2], 3); if (o === me || near(o, 12)) snd.pop(); later(6.1, () => { if (o.fm === m) { o.m.tilt.remove(m); o.fm = null; } }); }

/* ---------- 복주머니 찾기: 2분 30초마다 1분 동안 ---------- */
const LUCKN = 24, LCYC = 150, LRUN = 60; let lk = -1, got = new Set(), lucky = 0, lkOn = false, tally = {};
function lucks(k) { const f = seeded(k * 131 + 7), L = []; for (let i = 0; L.length < LUCKN && i < 600; i++) { const a = f() * 2 * PI, r = 3 + Math.sqrt(f()) * 16.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z) > 19.6 || STATIC.some(s => hits(s, x, z, .8)) || L.some(p => Math.hypot(p[0] - x, p[1] - z) < 2)) continue; L.push([x, z]); } return L; }
let STATIC = [], spots = []; const luckT = () => { const s = real() / 1000, k = Math.floor(s / LCYC); return [k, s - k * LCYC]; };
function take(i, o) { if (got.has(i) || !spots[i]) return false; got.add(i); pouches[i].visible = false; const [x, z] = spots[i]; for (let n = 0; n < 14; n++) spark(x, .8, z, rnd(-3, 3), rnd(2, 5), rnd(-3, 3), C(pick(['#ffd45c', '#ff6a50'])), rnd(.4, .8), 8); tally[o.n] = (tally[o.n] || 0) + 1; return true; }
function luckStep() {
  const [k, t] = luckT(), on = t < LRUN; if (k !== lk || on !== lkOn) { if (lkOn && !on && k === lk) { const T = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]; if (me.on && T && near({ x: 0, z: 0 }, 24)) feed('', '복주머니 끝! 1등은 ' + T[0] + ' ' + T[1] + '개'); if (lucky) { Rec.add('luck', lucky); say(me, '복주머니 ' + lucky + '개!', 4); act(me, 'cheer', 2); } } if (k !== lk) { got = new Set(); lucky = 0; tally = {}; spots = lucks(k); } lk = k; lkOn = on; if (on && me.on && near({ x: 0, z: 0 }, 24)) { feed('', '광장에 복주머니가 떨어졌다! 1분 동안 주워봐'); snd.win(); } }
  pouches.forEach((m, i) => { const p = spots[i]; m.visible = on && !!p && !got.has(i); if (m.visible) { m.position.set(p[0], .25 + Math.abs(Math.sin(uT.value * 2.4 + i)) * .3, p[1]); m.rotation.y = uT.value * 1.5 + i; } });
  if (on && me.on) for (let i = 0; i < spots.length; i++) if (!got.has(i) && Math.hypot(me.x - spots[i][0], me.z - spots[i][1]) < 1 && me.y < 1.6) { take(i, me); lucky++; snd.coin(lucky); Net.send('lk', { q: i, k }, true); }
}

/* ---------- 매 순간 꾸밈 ---------- */
let showAt = 9; const D0 = new THREE.Object3D();
function decor(dt) {
  const T = uT.value; flames.forEach((m, i) => { const w = Math.sin(T * 7 + i * 1.7) * .5 + Math.sin(T * 11 + i) * .3; m.position.set(FIRE.x + Math.cos(m.a + T * .3) * m.r, m.y0 + w * .25, FIRE.z + Math.sin(m.a + T * .3) * m.r); const s = .95 - (i % 4) * .16; m.scale.set(s * (1 + w * .1), s * (1.7 + w * .45), s * (1 + w * .1)); }); fireL.intensity = 1.6 + Math.sin(T * 9) * .25 + Math.sin(T * 14.3) * .2;
  if (near(FIRE, 45) && Math.random() < dt * 22) spark(FIRE.x + rnd(-1.2, 1.2), rnd(4, 6), FIRE.z + rnd(-1.2, 1.2), rnd(-1, 1), rnd(2, 5), rnd(-1, 1), C(pick(['#ffb04a', '#ff7a3a', '#ffe08a'])), rnd(.9, 2), -1.4);
  kites.forEach(m => { const [x, y, z, i] = m.p; m.position.set(x + Math.sin(T * .5 + i * 2) * 2, y + Math.sin(T * .8 + i) * 1.2, z); m.rotation.z = Math.sin(T * 1.1 + i) * .22; });
  skyL.p.forEach((p, i) => { p[1] += dt * .35; p[0] += Math.sin(T * .2 + i) * dt * .3; if (p[1] > 52) p[1] = 13; D0.position.set(p[0], p[1], p[2]); D0.rotation.y = p[3]; D0.scale.setScalar(p[4] * Math.min(1, (p[1] - 13) / 4, (52 - p[1]) / 5)); D0.updateMatrix(); skyL.setMatrixAt(i, D0.matrix); }); skyL.instanceMatrix.needsUpdate = true; glowP.material.opacity = .28 + Math.sin(T * 2.2) * .1;
  if (!past() && T > showAt) { showAt = T + rnd(14, 24); for (let i = 0; i < 3; i++) later(i * .7, () => launch(rnd(-34, 34), rnd(-66, -44), rnd(18, 30))); }
  for (const o of ducks) { if (!!o.sled !== !!o.sm) { if (o.sm) { o.m.root.remove(o.sm); o.sm = null; } else { o.sm = new THREE.Mesh(MODEL.sled, vmat); o.sm.position.y = -.42; o.sm.scale.setScalar(1.15); o.m.root.add(o.sm); } } }
}

/* ---------- 기존 놀이에 이어 붙이기 ---------- */
{
  const O = { ...Play };
  Play.build = () => { O.build(); STATIC = SOL.filter(s => Math.hypot(s.x, s.z) < 26); buildFest(); STATIC = SOL.filter(s => Math.hypot(s.x, s.z) < 21 + Math.max(s.w, s.d) / 2 && !s.tree); };
  Play.step = dt => { O.step(dt); if (me.on) sledStep(dt); ringStep(dt); luckStep(); decor(dt); };
  Play.lock = () => O.lock() || !!me.sled || !!me.ring; Play.pull = () => { if (me.ring) return ringOn(); if (me.sled) { if (!me.air) { me.vy = 6.5; me.air = true; me.floor = null; snd.jump(); } return; } O.pull(); };
  Play.pose = (o, T) => { O.pose(o, T); if (o.sled) { T.y = .42; T.px = -.16; T.rz = clamp(o.vx * .035, -.3, .3); T.w = .9 + Math.sin(uT.value * 13) * .25; T.wf = -.3; } else if (o.ring) { T.w = 1.25; T.y = Math.abs(Math.sin(uT.value * 7.5)) * .22; } };
  Play.acts = L => {
    if (me.sled) { L.push(['썰매 그만 타기', sledEnd]); return true; } if (me.ring) { L.push(['강강술래 그만', ringOn, 'go'], ['소원 풍등', () => ask('wish')]); return true; }
    if (onTop(me)) { L.push(['썰매 출발!', sledGo, 'go']); if (friends.size && !sledAt) L.push(['다 같이 출발', () => { sledAt = real() + 7000; Net.send('s0', { at: sledAt }, true); feed(me.n, '7초 뒤 다 같이 출발!'); }, 'go']); } else if (near({ x: HILL.x, z: GOALZ }, 9)) L.push(['또 타러 올라가기', () => sledTop(), 'go']);
    if (near(FIRE, 11)) L.push(['강강술래', ringOn, 'go'], ['소원 적어 날리기', () => ask('wish')]);
    const s = stall(); if (s) { L.push([FOOD[s.k][0] + ' 먹기', () => { if (uT.value < foodAt) return; foodAt = uT.value + 3; eat(me, s.k); Net.send('fd', { k: s.k }); }, 'go']); if (nearDuck(4)) L.push(['친구도 하나 주기', () => { const o = nearDuck(4.4); if (!o || uT.value < foodAt) return; foodAt = uT.value + 3; eat(o, s.k); feed(me.n, o.n + '한테 ' + FOOD[s.k][0] + ' 쐈다!'); Net.send('fd', { k: s.k, to: [...friends].find(f => f[1] === o)[0] }); }, 'go']); }
    return O.acts(L);
  };
  Play.call = () => {
    if (me.sled) return ['눈썰매', me.st.toFixed(1) + '초', '#3577e0']; if (sledAt && onTop(me)) return ['다 같이 출발까지', Math.max(0, Math.ceil((sledAt - real()) / 1000)) + '초', '#3577e0'];
    const q = O.call(); if (q) return q; if (me.ring) return ['강강술래', [me, ...friends.values()].filter(o => o.ring).length + '명이 도는 중', '#c2502a']; if (onTop(me)) return ['눈썰매장', '노란 화살표를 밟으면 슝!', '#3577e0'];
    if (near({ x: 0, z: 0 }, 21)) { const [, t] = luckT(); if (t < LRUN) return ['복주머니 ' + (spots.length - got.size) + '개 남음, ' + Math.ceil(LRUN - t) + '초', '내가 ' + lucky + '개', '#ffd45c']; }
  };
  Play.msg = (o, p) => {
    O.msg(o, p); const T = uT.value, slow = (k, s) => (o['z' + k] || 0) > T || !(o['z' + k] = T + s);
    if (p.t === 's0') { if (Number.isFinite(p.at) && p.at > real() && p.at < real() + 10000 && !sledAt) { sledAt = p.at; if (onTop(me)) feed(o.n, '다 같이 출발하자!'); } } else if (p.t === 'sf') { if (!slow('sf', 2)) { feed(o.n, '눈썰매 ' + fmt(num(p.v, 3, 120))); act(o, 'cheer', 2.5); } } else if (p.t === 'rg') { if (!slow('rg', 5)) feed(o.n, '강강술래 돈다! 같이 돌자'); }
    else if (p.t === 'fd') { const k = p.k; if ((k === 0 || k === 1 || k === 2) && !slow('fd', 1.5)) { const d = p.to ? duckOf(p.to) : o; if (d) eat(d, k); if (d === me) feed(o.n, FOOD[k][0] + ' 하나 줬어!'); } } else if (p.t === 'lk') { if (p.k === lk && Number.isInteger(p.q)) take(p.q, o); }
  };
}
const sledTop = () => { me.sled = 0; tele(HILL.x + rnd(-4, 4), TOPZ, terra(HILL.x, TOPZ)); camYaw = PI; pitch = .35; dist = 12; };
{ const add = [['눈썰매장', '언덕에서 슝, 기록도 남아', sledTop], ['달집, 강강술래', '모닥불 돌면서 손잡고 빙글빙글', () => { tele(FIRE.x + 7.5, FIRE.z + 3); camYaw = .8; dist = 16; }], ['먹거리 골목', '붕어빵, 어묵, 호떡 나눠 먹기', () => { tele(10.6, -3.2); camYaw = -PI / 2; dist = 10; }], ['복주머니 찾기', '2분 30초마다 광장에 24개', () => { tele(rnd(-2, 2), 8); camYaw = 0; const [, t] = luckT(); if (t > LRUN) feed('', '다음 복주머니는 ' + Math.ceil(LCYC - t) + '초 뒤에 떨어져!'); }]];
  $('gos').lastElementChild.before(...add.map(([n, d, f]) => { const b = el('button'); b.type = 'button'; b.append(el('b', '', n), el('span', '', d)); b.onclick = () => { if (P?.side && tugLock()) return; f(); $('where').hidden = true; }; return b; })); $('gos').addEventListener('click', e => { if (e.target.closest('button') && !(P?.side && tugLock())) { run = null; inGame = false; me.lie = me.ring = me.sled = 0; sendPos(true); } }, true); }
