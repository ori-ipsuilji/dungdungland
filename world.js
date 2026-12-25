// 둥둥랜드의 지형, 건물, 물, 빛. 단위: 오리 키가 약 1.4
// x는 오른쪽, z는 화면 앞쪽. 언덕 위(노천탕)는 높이 UP.
'use strict';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = 3, PI = Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
if (window.THREE) { if ('legacyMode' in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; else THREE.ColorManagement.enabled = true; }

/* ---------- 배치 ---------- */
const POOLS = [
  { id: 'hot', x: 0, z: 4, rx: 5.4, rz: 5.4, base: 0, a: '#4fd6c4', b: '#0b7f86' },
  { id: 'cold', x: -18.5, z: 8, rx: 3.2, rz: 2.4, base: 0, box: 1, a: '#3fb2ee', b: '#0c4fa8' },
  { id: 'out', x: -2.5, z: -21, rx: 7.4, rz: 4.1, base: UP, a: '#5fcfc6', b: '#0f6f7e' },
  { id: 'wave', x: 49, z: 11, rx: 8.4, rz: 4.8, base: 0, box: 1, a: '#58c8f0', b: '#1673c4' },
];
const WATER = .52, RIM = .62;
const inPool = (p, x, z, pad = 0) => p.box ? Math.abs(x - p.x) < p.rx + pad && Math.abs(z - p.z) < p.rz + pad : ((x - p.x) / (p.rx + pad)) ** 2 + ((z - p.z) / (p.rz + pad)) ** 2 < 1;
const poolAt = (x, z) => POOLS.find(p => inPool(p, x, z));
// 올라설 수 있는 바닥 [x, z, 너비, 깊이, 높이]
const STEP = [
  [-18, -4, 8.4, 6.6, .12], [-17.1, -4.85, 6, 1.3, .62], [-17.1, -6.25, 6, 1.5, 1.15],
  [-9.3, -5, 6.2, 5.2, .3], [-11.3, -5, 1.1, 2.6, .78], [-9.3, -5, 1.1, 2.6, .78], [-7.3, -5, 1.1, 2.6, .78],
  [11, -5.4, 5, 4, .5], [-13, 13.4, .8, .8, .42], [-11, 13.4, .8, .8, .42], [-9, 13.4, .8, .8, .42], [-7, 13.4, .8, .8, .42],
  [44, -8.8, 20, 6.4, .35], [31, -8.6, 6, 5, .12], [57.6, -8.4, 5.6, 4.4, .45], [32, 11.55, 6.4, .8, .45], [32, 14.45, 6.4, .8, .45],
];
const ground = (x, z) => z < -13.5 ? UP : z < -9 && Math.abs(x) < 2.6 ? UP * (-9 - z) / 4.5 : 0;
function surf(x, z) {
  let y = ground(x, z);
  for (const s of STEP) if (Math.abs(x - s[0]) < s[2] / 2 && Math.abs(z - s[1]) < s[3] / 2) y = Math.max(y, s[4]);
  if (Math.hypot(x - 19, z + 4) < 4.2) y = Math.max(y, .12);
  for (const p of POOLS) if (inPool(p, x, z)) return p.base + WATER - .4; else if (inPool(p, x, z, .62)) return p.base + RIM;
  return y;
}
const SLIDE = window.THREE && new THREE.CatmullRomCurve3([V(8, UP + 1.5, -15.6), V(8, UP + 1.2, -13.4), V(6.6, UP + .35, -10.6), V(4.3, 2.75, -8.6), V(4.6, 2.2, -6), V(6.9, 1.75, -4.4), V(6.6, 1.4, -1.8), V(4.2, 1.15, -.4), V(2.6, .72, 1.4)]);
const BLOCK = [[-15.4, -2.5, -14.2, -1.3], [33.6, -13, 54.4, -10.4], ...[34, 39, 44, 49, 54].map(x => [x - .3, -13, x + .3, -7.2]), [27.6, -13, 34.4, -9.3], [27.6, -13, 28.4, -6.2], [54.6, -13, 60.8, -10.1], [28.7, 12.2, 35.3, 13.8],
  [-22.6, -8, -13.4, -7], [-22.6, -8, -22, -.7], [-14, -8, -13.4, -.7], [-22, -6.6, -20.3, -3.7], [-22.2, 4.6, -14.8, 5.2], [-14.4, 11, -5.6, 12.3], [8.2, 8.6, 15.8, 12.2], [-20.6, 16.5, -14.4, 17.9], [-4.8, 18.3, -3.3, 19.7], [3.3, 18.3, 4.8, 19.7],
  [8.8, -8.8, 13.2, -7.7], [-26, -14, -2.6, -13], [2.6, -14, 26, -13], [-3.2, -14, -2.6, -8.8], [2.6, -14, 3.2, -8.8], [-24, -25, -14, -17.4], [13, -23, 21, -19.4], [-26, -27, 26, -25.6], [6.9, -15.2, 9.1, -13]];
const BLOW = SLIDE ? SLIDE.getPoints(60).filter(p => p.y < 2.2 && p.z < -1) : [];
function free(x, z) {
  // 다리를 건너면 숙소 마을 (x 28~61)
  if (x < -24.5 || z > 20 || z < -26 || x > 61 || x > 24.5 && (z < -12.6 || z > 19.4) || x > 24.5 && x < 28 && (z < 1.1 || z > 4.3)) return false;
  if (Math.hypot(x - 42, z - 1) < 1) return false;
  if (BLOCK.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3])) return false;
  if (Math.hypot(x, z - 4) < 1.7) return false;
  let r = Math.hypot(x - 19, z + 4); if (r > 3.95 && r < 5 && z < -2.6 || r < 4 && z < -6.6) return false;
  r = Math.hypot(x - 20.2, z - 8); if (r > 2.75 && r < 3.8 && z < 9.1) return false;
  if (BLOW.some(p => Math.hypot(x - p.x, z - p.z) < .95)) return false;
  return true;
}

/* ---------- 모양 만들기 ---------- */
const World = scene => {
  const B = {};
  const mats = {
    m: new THREE.MeshLambertMaterial({ vertexColors: true }),
    g: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
    e: new THREE.MeshBasicMaterial({ vertexColors: true }),
    ice: new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .82, shininess: 90, specular: '#bfeaff', side: THREE.DoubleSide }),
  };
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), col = new THREE.Color(), nm = new THREE.Matrix3();
  function add(k, geo, c, p, r = [0, 0, 0], s = [1, 1, 1]) {
    const a = B[k] ||= { p: [], n: [], c: [] }, g = geo.index ? geo.toNonIndexed() : geo;
    mtx.compose(V(...p), q.setFromEuler(eu.set(...r)), V(...s)); nm.getNormalMatrix(mtx);
    const P = g.attributes.position, N = g.attributes.normal, v = V(0, 0, 0), jit = k === 'm' ? rnd(.95, 1.04) : 1; col.set(c);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mtx); a.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); a.n.push(v.x, v.y, v.z);
      const f = k === 'e' ? 1 : jit * (.9 + .1 * v.y); a.c.push(col.r * f, col.g * f, col.b * f);
    }
  }
  const cache = {}, memo = (k, f) => cache[k] ||= f();
  // 모서리가 둥근 상자
  const box = (w, h, d, r = .06) => memo('b' + [w, h, d, r], () => {
    const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
    for (let i = 0; i < P.count; i++) { const u = [P.getX(i), P.getY(i), P.getZ(i)], k = u.map(a => Math.abs(a) > .9 ? Math.sign(a) : 0), l = Math.hypot(...k), o = u.map((a, j) => Math.sign(a) * (H[j] - r) + k[j] / l * r); P.setXYZ(i, ...o); N.setXYZ(i, ...k.map(a => a / l)); }
    return g;
  });
  const cyl = (a, b, h, n = 20) => memo('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n)), ball = (r = 1, n = 14) => memo('s' + [r, n], () => new THREE.SphereGeometry(r, n, Math.ceil(n * .7))), tor = (r, t, a = 2 * PI) => memo('t' + [r, t, a], () => new THREE.TorusGeometry(r, t, 10, 40, a));
  const bx = (c, x, y, z, w, h, d, r, ro, k = 'm') => add(k, box(w, h, d, r), c, [x, y, z], ro);
  const cy = (c, x, y, z, a, b, h, ro, k = 'm', n) => add(k, cyl(a, b, h, n), c, [x, y, z], ro);
  const sp = (c, x, y, z, a, b = a, d = a, ro, k = 'm') => add(k, ball(), c, [x, y, z], ro, [a, b, d]);
  const rockG = [0, 1, 2].map(() => { const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, h = [rnd(0, 9), rnd(0, 9), rnd(0, 9)]; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + .13 * Math.sin(x * 3 + h[0]) + .11 * Math.sin(y * 4 + h[1]) + .1 * Math.sin(z * 3.5 + h[2]); P.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; });
  const rock = (x, y, z, s, snow = 1) => { const r = rnd(0, 6), g = pick(rockG), f = rnd(.65, .85); add('m', g, pick(['#7d8b91', '#69777f', '#8c989a']), [x, y + s * .2, z], [0, r, 0], [s, s * f, s]); if (snow) add('m', g, '#ffffff', [x, y + s * .38, z], [0, r, 0], [s * .84, s * f * .82, s * .84]); };
  const pine = (x, y, z, s) => { cy('#75472f', x, y + .5 * s, z, .16 * s, .24 * s, 1.1 * s, undefined, 'm', 8); for (let i = 0; i < 4; i++) { const r = (1.45 - i * .3) * s, h = y + (1.2 + i * .78) * s, a = rnd(0, 3); add('m', memo('p', () => new THREE.ConeGeometry(1, 1.3, 11)), ['#1f6a55', '#267a60', '#2e8a69', '#38987a'][i], [x, h, z], [0, a, 0], [r, s, r]); add('m', memo('p2', () => new THREE.ConeGeometry(.62, .72, 11)), '#f7fdff', [x, h + .34 * s, z], [0, a, 0], [r, s, r]); } };
  const lamps = [];
  const lantern = (x, z, h = 2.3) => { const y = ground(x, z); cy('#5b3a2a', x, y + h / 2, z, .07, .1, h, undefined, 'm', 8); bx('#5b3a2a', x + .22, y + h, z, .6, .09, .09, .03); sp('#ffb655', x + .45, y + h - .38, z, .25, .31, .25, undefined, 'e'); cy('#5b3a2a', x + .45, y + h - .08, z, .12, .16, .08, undefined, 'm', 10); cy('#5b3a2a', x + .45, y + h - .7, z, .14, .1, .07, undefined, 'm', 10); lamps.push([x + .45, y + h - .38, z, 1]); };
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const board = (text, x, y, z, w = 2.6, h = .85, bg = '#d93a2b', fg = '#fff', ry = 0) => {
    const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.globalAlpha = .5; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28); g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .62; g.font = s + 'px Jua,sans-serif'; const m = g.measureText(text).width; if (m > W * .82) { s *= W * .82 / m; g.font = s + 'px Jua,sans-serif'; } g.fillText(text, W / 2, H * .54); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 })); m.position.set(x, y, z + .075 * Math.cos(ry)); m.rotation.y = ry; scene.add(m);
    bx('#6b3f2a', x, y, z, w + .2, h + .2, .12, .05, [0, ry, 0]); return m;
  };

  /* 땅 */
  const tile = canvasTex(512, 512, (g, W) => { g.fillStyle = '#7fc4b2'; g.fillRect(0, 0, W, W); const n = 8, s = W / n; for (let i = 0; i < n; i++)for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? pick(['#dcf3e9', '#d3efe3', '#e6f7ef']) : pick(['#9dd8c5', '#92d1bd', '#aadfce']); g.beginPath(); g.roundRect(i * s + 3, j * s + 3, s - 6, s - 6, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * s + 9, j * s + 8, s - 24, 4); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(6.5, 4.5);
  const flat = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  flat(new THREE.PlaneGeometry(51, 34.8), new THREE.MeshLambertMaterial({ map: tile }), 0, 0, 3.9);
  const land = new THREE.CircleGeometry(150, 64); flat(land, new THREE.MeshLambertMaterial({ color: '#e8f4f3' }), 0, -.12, 0);
  // 광장 테두리
  bx('#f8fffb', 0, .05, 21.4, 51.6, .34, .5, .1); bx('#f8fffb', -25.7, .05, 4, .5, .34, 35, .1); bx('#f8fffb', 25.7, .05, -6.2, .5, .34, 14.4, .1); bx('#f8fffb', 25.7, .05, 13, .5, .34, 17, .1);
  // 언덕
  bx('#eef7f7', 0, UP / 2 - .3, -28.5, 74, UP + .6, 30, .5); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) sp('#eef7f7', s * rnd(30, 44) + (s > 0 ? 38 : 0), .2, rnd(-30, -8), rnd(5, 9), rnd(1.6, 3.4), rnd(5, 8));
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const x = s * (3.4 + i * 1.72 + (j % 2) * .6); if (Math.abs(x) > 26.4) continue; bx(pick(['#a08d80', '#8f8078', '#b09d8c', '#998a83']), x, .4 + j * .74, -13.36, 1.62, .68, .7, .16); }
  for (const s of [-1, 1]) { bx('#ffffff', s * 14.7, UP + .04, -13.4, 23.4, .28, 1.1, .13); for (let i = 0; i < 12; i++) { const x = s * (4 + i * 1.95); if (x > 6.6 && x < 9.6) continue; bx('#8a5635', x, UP + .55, -13.4, .16, .95, .16, .05); } if (s < 0) bx('#a56a42', -14.7, UP + .95, -13.4, 23, .14, .2, .05); else { bx('#a56a42', 17.6, UP + .95, -13.4, 16.2, .14, .2, .05); bx('#a56a42', 4.9, UP + .95, -13.4, 3.2, .14, .2, .05); } }
  for (let i = 0; i < 12; i++) bx(i % 2 ? '#d9c6ad' : '#cdb89d', 0, UP * (i + .5) / 12 - .12, -9.2 - i * .375, 5.2, .27, .52, .05);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { rock(s * 2.95, UP * i / 7 - .1, -9 - i * .68, .5); }

  /* 온탕 */
  const ring = (p, c1, c2) => { for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI; bx(i % 2 ? c1 : c2, p.x + Math.cos(a) * (p.rx + .32), RIM / 2, p.z + Math.sin(a) * (p.rz + .32), .72, RIM, .8, .13, [0, -a + PI / 2, 0]); } };
  ring(POOLS[0], '#fffdf6', '#ee6a58'); add('m', cyl(1, 1, .06, 48), '#1b8c8c', [0, .04, 4], undefined, [5.4, 1, 5.4]);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; bx(i % 2 ? '#ffffff' : '#7ed0c2', Math.cos(a) * 6.7, .03, 4 + Math.sin(a) * 6.7, .85, .08, .5, .04, [0, -a + PI / 2, 0]); }
  // 가운데 분수
  cy('#fff', 0, .5, 4, 1.35, 1.5, 1, undefined, 'm', 32); cy('#9fded2', 0, 1.02, 4, 1.05, 1.05, .1, undefined, 'm', 32); cy('#fff', 0, 1.5, 4, .32, .5, 1, undefined, 'm', 20); cy('#fff', 0, 2.05, 4, .95, .4, .32, undefined, 'm', 32);

  /* 냉탕 */
  const cp = POOLS[1]; bx('#1f63ac', cp.x, .06, cp.z, 6.5, .1, 4.9, .04); for (const s of [-1, 1]) { bx('#e8f7fb', cp.x, RIM / 2, cp.z + s * 2.75, 7.9, RIM, .7, .14); bx('#e8f7fb', cp.x + s * 3.58, RIM / 2, cp.z, .74, RIM, 5, .14); }
  bx('#4e8fb0', cp.x, 1.25, 4.9, 7.4, 2.5, .5, .1); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) bx(pick(['#a9dcea', '#8ccbe0', '#cfeff5', '#b9e4ee']), cp.x - 3.25 + i * .59, .42 + j * .56, 5.14, .54, .53, .12, .04);
  cy('#6fa24f', cp.x, 2.35, 5.6, .19, .19, 1.7, [PI / 2 + .12, 0, 0]); for (const z of [5.3, 6.2]) add('m', tor(.2, .035), '#54803a', [cp.x, 2.39 - (z - 5.3) * .1, z], [.12, 0, 0]);

  /* 노천탕 */
  const op = POOLS[2]; add('m', cyl(1, 1, .06, 48), '#27717a', [op.x, UP + .05, op.z], undefined, [op.rx, 1, op.rz]);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI, big = Math.sin(a) < -.3; rock(op.x + Math.cos(a) * (op.rx + .45), UP - .05, op.z + Math.sin(a) * (op.rz + .42), big ? rnd(.85, 1.35) : rnd(.5, .68)); }
  rock(-7, UP, -26, 2.6); rock(-4.2, UP, -26.6, 3.3); rock(-1, UP, -26.4, 2.7); rock(-4.6, UP + 2.2, -27.2, 2.3); rock(2, UP, -26.6, 2);
  // 노천탕 정자
  for (const [x, z] of [[-8.6, -25.4], [-11.8, -25.4], [-8.6, -22.6], [-11.8, -22.6]]) cy('#7c4b30', x, UP + 1.5, z, .13, .15, 3, undefined, 'm', 10);
  add('m', memo('roof4', () => new THREE.ConeGeometry(3.4, 1.5, 4)), '#386d6a', [-10.2, UP + 3.6, -24], [0, PI / 4, 0]); add('m', cache.roof4, '#fff', [-10.2, UP + 3.86, -24], [0, PI / 4, 0], [.8, .8, .8]);

  /* 사우나 */
  bx('#8a5433', -18, .03, -4, 9, .18, 7.2, .06); for (let i = 0; i < 11; i++) bx(i % 2 ? '#d19a62' : '#c98f57', -21.8 + i * .77, .1, -4, .73, .07, 6.7, .02);
  for (let i = 0; i < 9; i++) { const y = .35 + i * .42; add('m', cyl(.23, .23, 9.2, 12), i % 2 ? '#c98a53' : '#d79b62', [-18, y, -7.5], [0, 0, PI / 2]); for (const x of [-22.3, -13.7]) { if (y > 3) continue; const l = y > 2.2 ? 3.4 : 6.8; add('m', cyl(.23, .23, l, 12), i % 2 ? '#b97b47' : '#c98a53', [x, y, -7.5 + l / 2], [PI / 2, 0, 0]); } }
  bx('#a9693d', -17.1, .57, -4.85, 6, .13, 1.3, .05); bx('#a9693d', -17.1, 1.1, -6.25, 6, .13, 1.5, .05); for (let i = 0; i < 4; i++) { bx('#f0c48c', -17.1, .61, -5.33 + i * .32, 6, .07, .27, .03); bx('#f0c48c', -17.1, 1.14, -6.8 + i * .36, 6, .07, .31, .03); } for (const x of [-19.9, -17.1, -14.3]) { bx('#8f5732', x, .3, -4.4, .16, .55, .16, .04); bx('#8f5732', x, .55, -5.65, .16, 1.1, .16, .04); }
  // 지붕은 뒤쪽 절반만 덮어 안이 보이게
  for (let i = 0; i < 3; i++) bx('#6d4129', -18, 4.35 - i * .16, -7.1 + i * .75, 10, .2, .95, .07, [.22, 0, 0]); bx('#fff', -18, 4.56, -7, 9.9, .26, 1.4, .13, [.2, 0, 0]);
  bx('#38474b', -21.2, .75, -5.2, 1.25, 1.2, 1.15, .1); bx('#ff7a2c', -21.2, .68, -4.6, .75, .5, .06, .04, undefined, 'e'); for (let i = 0; i < 4; i++) bx('#38474b', -21.47 + i * .18, .68, -4.55, .05, .5, .05, .02); for (let i = 0; i < 22; i++) add('m', pick(rockG), pick(['#8b979b', '#6b787d', '#a3664f']), [-21.2 + rnd(-.5, .5), 1.4 + rnd(0, .28), -5.2 + rnd(-.42, .42)], [rnd(0, 6), rnd(0, 6), 0], [.2, .17, .2]); cy('#38474b', -21.6, 3, -5.6, .13, .13, 3.2, undefined, 'm', 12);
  cy('#b97b47', -20.2, .42, -3.2, .28, .23, .5); add('m', tor(.27, .03), '#e8c38d', [-20.2, .5, -3.2], [PI / 2, 0, 0]); bx('#8f5732', -20, .8, -3.2, .06, .8, .06, .02, [0, 0, -.5]);
  bx('#ffd68a', -15.6, 2.65, -7.24, 1.5, 1, .08, .03, undefined, 'e'); bx('#8f5732', -15.6, 2.65, -7.2, .08, 1, .1, .02); bx('#8f5732', -15.6, 2.65, -7.2, 1.5, .08, .1, .02);

  cy('#8f5732', -14.8, .42, -1.9, .62, .55, .6); cy('#d19a62', -14.8, .72, -1.9, .68, .68, .08);

  /* 외기욕 데크 */
  for (let i = 0; i < 11; i++) bx(i % 2 ? '#c58f60' : '#d29d6d', -12.1 + i * .56, .19, -5, .52, .2, 5.2, .04);
  for (const x of [-11.3, -9.3, -7.3]) { bx('#fff8e6', x, .7, -4.55, .95, .13, 1.75, .06); bx('#fff8e6', x, 1.05, -5.85, .95, .13, 1.15, .06, [.68, 0, 0]); for (let i = 0; i < 4; i++) bx('#4db6a4', x, .772, -5.2 + i * .42, .96, .03, .18, .01); for (const a of [-.38, .38]) for (const z of [-3.9, -5.2]) cy('#8f5732', x + a, .47, z, .045, .045, .45, undefined, 'm', 8); }
  cy('#8f5732', -12.1, 1.9, -7, .07, .07, 3.4, undefined, 'm', 8); add('m', memo('par', () => new THREE.ConeGeometry(1.9, .75, 10)), '#f58aa6', [-12.1, 3.65, -7]); add('m', memo('par2', () => new THREE.ConeGeometry(1.2, .5, 10)), '#fff', [-12.1, 3.85, -7]);
  bx('#b97b47', -10.3, .5, -4.3, .55, .5, .55, .06); cy('#fff', -10.3, .85, -4.3, .11, .09, .22, undefined, 'm', 12);

  /* 찜질방: 앞이 열린 황토 돔 */
  add('m', cyl(4.7, 4.9, .2, 40), '#a65e39', [19, .04, -4]); add('m', cyl(4.2, 4.2, .06, 40), '#f3c78d', [19, .12, -4]); for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) if (Math.hypot(i, j) < 4.2) bx((i + j) % 2 ? '#f8d9a8' : '#efbf84', 19 + i * .88, .14, -4 + j * .88, .84, .06, .84, .04);
  const dome = (r, a, b) => new THREE.SphereGeometry(r, 40, 16, a, b, 0, PI / 2);
  { const g = dome(4.75, PI * -.12, PI * 1.24), i = dome(4.4, PI * -.12, PI * 1.24), N = i.attributes.normal, X = i.index.array; for (let k = 0; k < N.count; k++)N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k)); for (let k = 0; k < X.length; k += 3) [X[k], X[k + 1]] = [X[k + 1], X[k]]; const y = [0, PI, 0]; add('m', g, '#c97548', [19, .1, -4], y); add('m', i, '#e9a970', [19, .1, -4], y); }
  add('m', memo('arch', () => new THREE.TorusGeometry(4.58, .3, 10, 36, PI)), '#a65e39', [19, .1, -2.45], [-.36, 0, 0], [.985, 1, 1]);
  for (let i = 0; i < 40; i++) { const a = rnd(PI * .95, PI * 2.05), e = rnd(.25, 1.3), r = 4.79; add('m', box(.5, .3, .1, .05), pick(['#b9653c', '#d98a5a', '#bd6c42']), [19 + Math.cos(a) * Math.cos(e) * r, .1 + Math.sin(e) * r, -4 + Math.sin(a) * Math.cos(e) * r], [0, -a + PI / 2, 0]); }
  bx('#7b3b25', 19, 1.05, -7.6, 2.6, 2.1, .9, .3); sp('#2f1712', 19, .85, -7.18, .9, 1, .25); for (const [x, s, c] of [[-.35, .5, '#ff7b2b'], [.3, .56, '#ff9238'], [0, .72, '#ffc34d']]) sp(c, 19 + x, .5 + s * .5, -6.96, .24, s, .12, undefined, 'e'); for (let i = 0; i < 3; i++) cy('#6d4129', 18.6 + i * .4, .28, -6.8, .12, .12, 1.1, [PI / 2, 0, .3 * (i - 1)], 'm', 9);
  for (const [x, z, c] of [[16.6, -5.2, '#f58aa6'], [21.4, -5, '#5cb8e6'], [20.8, -2, '#ffd23e'], [17, -1.9, '#4bab6e']]) { bx(c, x, .3, z, 1, .28, .55, .13); }
  bx('#8f5732', 22.2, .8, -5.9, .5, 1.4, 1.7, .05, [0, -.9, 0]); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) bx(pick(['#d93a2b', '#ffd23e', '#5cb8e6', '#4bab6e', '#fff']), 21.55 + i * .105, .5 + j * .62, -6.05 + i * .13, .1, .48, .3, .02, [0, -.9, 0]);
  // 계란 화로
  cy('#59463d', 16.2, .42, -3.4, .42, .3, .55); for (let i = 0; i < 7; i++) sp('#a56a42', 16.2 + Math.cos(i) * .23, .74, -3.4 + Math.sin(i) * .23, .11, .14, .11);

  /* 얼음방 */
  add('m', cyl(3.4, 3.6, .14, 36), '#d8f2fb', [20.2, .04, 8]);
  for (let j = 0; j < 7; j++) { const e = (j + .5) / 7 * 1.42, n = Math.max(4, Math.round(17 * Math.cos(e))); for (let i = 0; i < n; i++) { const a = PI * .9 + PI * 1.2 * (i + .5 + (j % 2) * .3) / (n + .3); add('ice', box(2 * PI * .6 * 3.2 * Math.cos(e) / n * .96, .72, .42, .09), pick(['#cdeffd', '#b5e4fa', '#e3f8ff', '#9fd8f4']), [20.2 + Math.cos(a) * Math.cos(e) * 3.25, .15 + Math.sin(e) * 3.25, 8 + Math.sin(a) * Math.cos(e) * 3.25], [-e * Math.sin(-a), -a + PI / 2, -e * Math.cos(a) * .9]); } }
  for (let i = 0; i < 16; i++) { const a = rnd(PI * 1.02, PI * 1.98), r = rnd(2.1, 2.6), h = rnd(.5, 1.5); add('ice', memo('cr', () => new THREE.ConeGeometry(.2, 1, 6)), pick(['#8fd3f5', '#bfeaff', '#e8fbff']), [20.2 + Math.cos(a) * r, .1 + h / 2, 8 + Math.sin(a) * r], [rnd(-.2, .2), rnd(0, 3), rnd(-.2, .2)], [1, h, 1]); }
  sp('#fff', 23.6, .55, 10.6, .62); sp('#fff', 23.6, 1.35, 10.6, .43); for (const s of [-.14, .14]) sp('#263238', 23.6 + s, 1.45, 10.98, .045); add('m', memo('nose', () => new THREE.ConeGeometry(.06, .3, 8)), '#ef7d2b', [23.6, 1.35, 11.12], [PI / 2, 0, 0]); add('m', tor(.38, .09), '#d93a2b', [23.6, 1.02, 10.6], [PI / 2, 0, 0]);

  /* 탕담 평상 */
  for (let i = 0; i < 9; i++) bx(i % 2 ? '#e0a868' : '#d79c5b', 8.77 + i * .557, .42, -5.4, .53, .16, 4, .04); for (const x of [8.8, 11, 13.2]) for (const z of [-7.1, -3.7]) bx('#8e5a35', x, .2, z, .22, .4, .22, .05); bx('#8e5a35', 11, .3, -3.42, 5, .14, .1, .03);
  bx('#7a4a34', 11, 1.9, -8.2, 4.2, 2.5, .22, .08); for (const x of [9.2, 12.8]) bx('#7a4a34', x, .5, -8.2, .2, 1.1, .2, .05);
  cy('#8e5a35', 11, .66, -5.6, .85, .8, .12); cy('#6d4129', 11, .55, -5.6, .3, .35, .18); for (const [x, z] of [[10.6, -5.4], [11.4, -5.8]]) cy('#fff', x, .82, z, .11, .08, .19, undefined, 'm', 12); sp('#a56a42', 11.1, .8, -5.3, .1, .13, .1); sp('#a56a42', 10.9, .8, -5.95, .1, .13, .1);

  /* 씻는 곳 */
  bx('#fff', -10, 1.2, 11.9, 8.6, 2.4, .4, .1); for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) bx(pick(['#f9b7c6', '#fbd0d9', '#f7a6b9', '#fde3e8']), -13.9 + i * .6, .36 + j * .56, 12.1, .55, .51, .1, .04);
  for (const x of [-13, -11, -9, -7]) { bx('#c8f0f0', x, 1.35, 12.2, .95, 1.1, .06, .1, undefined, 'e'); bx('#fff', x, .5, 12.4, 1.5, .1, .5, .04); cy('#9fb5ba', x + .62, 1.6, 12.28, .035, .035, 1.1, undefined, 'm', 8); cy('#9fb5ba', x + .62, 2.12, 12.5, .16, .07, .14, [-.7, 0, 0], 'm', 12); cy(pick(['#5cb8e6', '#ffd23e', '#4bab6e']), x, .22, 13.4, .34, .38, .4); cy('#ffd23e', x + .65, .16, 13.5, .34, .24, .26); cy('#5cc7c0', x + .65, .27, 13.5, .29, .29, .04); cy('#fff', x - .5, .66, 12.42, .07, .07, .26, undefined, 'm', 10); cy('#d93a2b', x - .33, .63, 12.42, .06, .06, .2, undefined, 'm', 10); }

  /* 매점 */
  bx('#f7e6bd', 12, 1.4, 9.4, 7.2, 2.8, 1.4, .12); bx('#7d4a30', 12, 1.65, 10.05, 6.6, 1.7, .2, .05); for (const y of [1.25, 1.95]) bx('#d59a5b', 12, y, 10.25, 6.4, .08, .45, .03);
  for (let i = 0; i < 15; i++) { const x = 9.1 + i * .41; if (i % 3 === 0) { cy('#ffe267', x, 1.52, 10.28, .1, .11, .36, undefined, 'm', 12); cy('#4bab6e', x, 1.74, 10.28, .07, .07, .09, undefined, 'm', 10); } else if (i % 3 === 1) { cy('#ead0a4', x, 1.5, 10.28, .1, .1, .4, undefined, 'm', 12); cy('#d93a2b', x, 1.5, 10.28, .105, .105, .16, undefined, 'm', 12); } else cy('#f7a6b9', x, 1.5, 10.28, .11, .09, .34, undefined, 'm', 12); cy(pick(['#fff', '#5cb8e6', '#ffd23e', '#f58aa6']), x, 2.15, 10.28, .12, .09, .26, undefined, 'm', 10); }
  bx('#8e5a35', 12, .55, 11.6, 7, 1.1, .8, .08); bx('#e0a868', 12, 1.13, 11.6, 7.3, .14, 1.05, .06); for (let i = 0; i < 10; i++) bx(i % 2 ? '#fff' : '#d93a2b', 8.7 + i * .733, 2.95, 11.05, .74, .1, 2.4, .04, [.3, 0, 0]); for (let i = 0; i < 10; i++) add('m', cyl(.36, .36, .1, 14), i % 2 ? '#fff' : '#d93a2b', [8.7 + i * .733, 2.58, 12.2], [PI / 2, 0, 0]);
  for (const x of [8.6, 15.4]) cy('#8e5a35', x, 1.5, 12.05, .08, .08, 3, undefined, 'm', 8); cy('#c58f60', 9.4, 1.3, 11.6, .45, .34, .26); for (let i = 0; i < 9; i++) sp(i % 2 ? '#a56a42' : '#c08456', 9.4 + Math.cos(i * 2.4) * .26, 1.47, 11.6 + Math.sin(i * 2.4) * .26, .11, .14, .11); for (let i = 0; i < 3; i++) { bx('#bfeaf2', 14.2 + i * .4, 1.38, 11.6, .28, .36, .28, .06); }

  /* 신발장 */
  bx('#7d5334', -17.5, 1.15, 17.2, 6, 2.3, 1, .08); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { bx(pick(['#e0ad72', '#d8a266', '#e8ba82']), -20.07 + i * .735, .5 + j * .68, 17.7, .66, .6, .08, .05); cy('#d93a2b', -19.85 + i * .735, .5 + j * .68, 17.76, .06, .06, .06, [PI / 2, 0, 0], 'm', 10); } bx('#fff', -17.5, 2.36, 17.2, 6.2, .18, 1.2, .09);
  for (let i = 0; i < 3; i++) for (const s of [0, .22]) bx(['#5cb8e6', '#f58aa6', '#ffd23e'][i], -19.4 + i * 1.6 + s, .08, 18.6, .17, .12, .4, .06);

  /* 보일러집과 굴뚝 */
  bx('#b9573f', -19, UP + 1.5, -21, 8, 3, 5.6, .1); for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) bx(pick(['#c96a50', '#ad4c36', '#d07a5f']), -22.5 + i * .87 + (j % 2) * .2, UP + .3 + j * .48, -18.2, .8, .42, .12, .04);
  for (const s of [-1, 1]) bx('#4b5c66', -19, UP + 3.75, -21 + s * 1.6, 8.8, .24, 3.9, .08, [s * .5, 0, 0]); for (const s of [-1, 1]) bx('#fff', -19, UP + 3.97, -21 + s * 1.45, 8.7, .2, 3.4, .1, [s * .5, 0, 0]);
  bx('#ffd68a', -21, UP + 1.5, -18.1, 1.2, 1, .1, .04, undefined, 'e'); bx('#ffd68a', -17, UP + 1.5, -18.1, 1.2, 1, .1, .04, undefined, 'e'); bx('#5b3a2a', -19, UP + 1, -18.1, 1.2, 2, .12, .05);
  cy('#c4553b', -22, UP + 6, -23.4, .85, 1.25, 12, undefined, 'm', 24); cy('#fff', -22, UP + 9.9, -23.4, .925, .98, .8, undefined, 'm', 24); cy('#e0775a', -22, UP + 12, -23.4, 1.05, 1, .45, undefined, 'm', 24);

  /* 나무, 등불, 산 */
  [[-24, -16, 1.2], [-13, -26, 1.4], [6, -26, 1.5], [9, -24, 1.2], [23.5, -25, 1.5], [24, -16, 1.1], [-12.4, -16, .8], [11.4, -26, 1.3], [-16, -27.5, 1.6], [3, -28, 1.7]].forEach(([x, z, s]) => pine(x, UP - .1, z, s));
  for (let i = 0; i < 62; i++) { const a = rnd(0, 2 * PI), r = rnd(34, 62), x = Math.cos(a) * r, z = Math.sin(a) * r * .85 + 1; if (z > 25 && Math.abs(x) < 26 || x > 25 && x < 66 && z > -15) continue; pine(x, z < -13 && Math.abs(x) < 36 ? UP - .2 : -.1, z, rnd(1.1, 2.3)); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = rnd(-8, 21); rock(s * rnd(27, 31) + (s > 0 ? 37 : 0), -.1, z, rnd(.4, 1.1)); }
  [[-3.6, -7.6], [3.4, -7.6], [-13, 1], [14, 1.2], [-7.6, 8.6], [7.3, 8.4], [-14.2, 9.6], [16.8, 14], [-4.4, 16], [4, 16], [-11.6, -17], [6, -17.6], [12, -17], [-3.4, -15.2], [2.9, -15.2], [-23.6, 15], [22.6, 17.5]].forEach(a => lantern(...a));
  const mg = new THREE.PlaneGeometry(260, 70, 90, 24), mp = mg.attributes.position, mc = [], C1 = new THREE.Color('#7fa9b8'), C2 = new THREE.Color('#ffffff');
  for (let i = 0; i < mp.count; i++) { const x = mp.getX(i), y = mp.getY(i), t = (y + 35) / 70, h = (Math.sin(x * .07) * 6 + Math.sin(x * .13 + 2) * 5 + Math.sin(x * .31) * 2 + 21) * Math.sin(Math.min(1, t * 1.25) * PI * .62) + Math.sin(x * .9 + y * .7) * 1.1 + Math.sin(x * .4 - y * .9) * 1.2; mp.setXYZ(i, x, h - 3, -52 - y * -.0 - (y + 35) * .9); const c = C1.clone().lerp(C2, clamp((h - 9 + Math.sin(x * .8) * 2.5) / 6, 0, 1)); mc.push(c.r, c.g, c.b); }
  mg.setAttribute('color', new THREE.Float32BufferAttribute(mc, 3)); mg.computeVertexNormals(); scene.add(new THREE.Mesh(mg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })));

  /* 입구: 카메라를 가리면 투명해지므로 따로 모은다 */
  for (const s of [-1, 1]) { cy('#8a4a32', s * 4, 2.1, 19, .3, .36, 4.2, undefined, 'g'); cy('#5b3a2a', s * 4, .15, 19, .5, .55, .4, undefined, 'g'); }
  bx('#8a4a32', 0, 3.75, 19, 9, .3, .35, .08, undefined, 'g'); for (let i = 0; i < 25; i++) { const x = -6 + i * .5, y = 4.75 + (x / 6) ** 2 * .45; for (const s of [-1, 1]) add('g', cyl(.27, .27, 1.9, 10), i % 2 ? '#2f7a70' : '#38897d', [x, y, 19 + s * .72], [PI / 2 + s * .52, 0, 0]); } for (let i = 0; i < 13; i++) { const x = -6 + i; sp('#fff', x, 5.28 + (x / 6) ** 2 * .45, 19, .62, .24, .5, undefined, 'g'); }

  /* 미끄럼틀 */
  {
    const n = 90, m = 9, P = [], N = [], I = [], U = [], up = V(0, 1, 0);
    for (let i = 0; i <= n; i++) { const c = SLIDE.getPointAt(i / n), t = SLIDE.getTangentAt(i / n), s = t.clone().cross(up).normalize(), u = s.clone().cross(t).normalize(); for (let j = 0; j <= m; j++) { const a = PI * (1.08 + .84 * j / m), r = .82, d = s.clone().multiplyScalar(Math.cos(a)).add(u.clone().multiplyScalar(Math.sin(a))), v = c.clone().addScaledVector(d, r).addScaledVector(u, .55); P.push(v.x, v.y, v.z); N.push(-d.x, -d.y, -d.z); U.push(j / m, i / n); if (i < n && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const t = canvasTex(64, 512, (c, W, H) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffd23e' : '#ff8a5c'; c.fillRect(0, i * H / 16, W, H / 16); } c.fillStyle = '#fff'; c.fillRect(0, 0, 5, H); c.fillRect(W - 5, 0, 5, H); });
    const sl = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ map: t, side: THREE.DoubleSide, shininess: 80, specular: '#888' })); sl.castShadow = true; scene.add(sl);
    const w = new THREE.Mesh(g, flowMat('#dff8ff', 5, 1)); w.position.y = .035; scene.add(w);
    for (const k of [.16, .3, .44, .58, .7, .82]) { const c = SLIDE.getPointAt(k); cy('#fff', c.x, (c.y - .3) / 2, c.z, .1, .13, Math.max(.2, c.y - .3), undefined, 'm', 10); }
    bx('#d59a5b', 8, UP + .55, -16.3, 1.9, 1.1, 1.3, .08); for (let i = 0; i < 3; i++) bx('#e8ba82', 8, UP + .2 + i * .3, -17.7 + i * .35, 1.7, .4, .45, .05); for (const s of [-1, 1]) cy('#fff', 8 + s * .95, UP + 1.6, -16, .06, .06, 2.2, undefined, 'm', 8);
  }

  /* 관람차 */
  const wheel = new THREE.Group(); wheel.position.set(17, UP + 6.4, -21.2); scene.add(wheel); const cabins = [];
  { const keep = {}; for (const k in B) { keep[k] = B[k]; delete B[k]; }
    for (const z of [-.75, .75]) { add('m', tor(5, .13), '#fff', [0, 0, z]); add('m', tor(2.6, .07), '#ffd23e', [0, 0, z]); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; bx('#ff8a5c', Math.cos(a) * 2.5, Math.sin(a) * 2.5, z, 5, .11, .11, .03, [0, 0, a]); } }
    for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; sp(i % 2 ? '#ffe58a' : '#ff9db0', Math.cos(a) * 5.02, Math.sin(a) * 5.02, .95, .12, .12, .08, undefined, 'e'); } cy('#d93a2b', 0, 0, 0, .55, .55, 2, [PI / 2, 0, 0]);
    wheel.add(bake('m'), bake('e')); for (const k in B) delete B[k];
    ['#ff8fa8', '#ffd23e', '#5cc7c0', '#7fb8f0', '#ff8a5c', '#a6d86a', '#f7f3e8', '#c79be8'].forEach((c, i) => { add('m', cyl(.95, .68, .75, 24), c, [0, -1.15, 0]); add('m', tor(.95, .09), '#fff', [0, -.78, 0], [PI / 2, 0, 0]); add('m', cyl(.86, .86, .06, 24), '#8fe0da', [0, -.95, 0]); for (const s of [-1, 1]) bx('#fff', s * .88, -.4, 0, .07, .85, .07, .02); bx('#fff', 0, 0, 0, 1.85, .09, .09, .03); const g = new THREE.Group(); g.add(bake('m')); delete B.m; g.userData.a = i / 8 * 2 * PI; wheel.parent.add(g); cabins.push(g); });
    for (const k in keep) B[k] = keep[k]; }
  for (const z of [-1.35, 1.35]) for (const s of [-1, 1]) bx('#eaf3f2', 17 + s * 1.5, UP + 3.2, -21.2 + z, .3, 7.1, .3, .06, [0, 0, s * .44]); bx('#d59a5b', 17, UP + .2, -18.7, 3.4, .35, 1.4, .08);

  function bake(k) { const b = B[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); const m = new THREE.Mesh(g, mats[k]); if (k === 'm' || k === 'g') m.castShadow = m.receiveShadow = true; return m; }
  for (const k in B) scene.add(bake(k));

  /* 숙소 마을 */
  for (const k in B) delete B[k];
  const stone = canvasTex(512, 512, (g, S) => { g.fillStyle = '#c9a987'; g.fillRect(0, 0, S, S); const n = 6, s = S / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = pick(['#f3dfc3', '#ecd3b2', '#f8e8d0', '#e8cba8', '#f0d9c4']); g.beginPath(); g.roundRect((i + (j % 2) * .5) * s + 3, j * s + 3, s - 6, s - 6, 14); g.fill(); if (i === -1 && j % 2) { g.beginPath(); g.roundRect((n - .5) * s + 3, j * s + 3, s - 6, s - 6, 14); g.fill(); } } });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(5, 5); flat(new THREE.PlaneGeometry(34.4, 34.8), new THREE.MeshLambertMaterial({ map: stone }), 45, .0, 3.9);
  bx('#fff6e8', 45, .05, 21.4, 35, .34, .5, .1); bx('#fff6e8', 62.4, .05, 4, .5, .34, 35, .1); bx('#fff6e8', 27.7, .05, -6.2, .5, .34, 14.4, .1); bx('#fff6e8', 27.7, .05, 13, .5, .34, 17, .1);
  bx('#eef7f7', 62, UP / 2 - .3, -28.5, 56, UP + .6, 30, .5); for (let j = 0; j < 4; j++) for (let i = 0; i < 21; i++) bx(pick(['#a08d80', '#8f8078', '#b09d8c', '#998a83']), 27.4 + i * 1.72 + (j % 2) * .6, .4 + j * .74, -13.36, 1.62, .68, .7, .16); bx('#ffffff', 44.6, UP + .04, -13.4, 36.4, .28, 1.1, .13);
  for (let i = 0; i < 20; i++) pine(28 + i * 1.85 + rnd(-.5, .5), UP - .1, -16.5 - (i % 3) * 3 + rnd(-.8, .8), rnd(1, 1.9)); for (let i = 0; i < 16; i++) pine(rnd(66, 80), -.1, rnd(-12, 26), rnd(1.1, 2.2));
  // 다리
  for (let i = 0; i < 8; i++) bx(i % 2 ? '#d59a5b' : '#c58a50', 25 + i * .5, .07, 2.7, .46, .16, 3.8, .04); for (const z of [.75, 4.65]) { bx('#d93a2b', 26.7, .95, z, 4.4, .16, .18, .06); for (const x of [24.7, 26.7, 28.7]) { bx('#d93a2b', x, .55, z, .22, 1.2, .22, .06); sp('#ffd23e', x, 1.24, z, .15, .15, .15); } }
  // 여관: 앞벽이 없어 방 안이 보인다
  bx('#7d5334', 44, .08, -8.8, 20.6, .36, 6.9, .08); for (let i = 0; i < 40; i++) bx(i % 2 ? '#c99461' : '#d4a06c', 34.25 + i * .5, .26, -6.1, .47, .18, 1, .03);
  for (let r = 0; r < 4; r++) { const x = 36.5 + r * 5; for (let i = 0; i < 4; i++) bx(i % 2 ? '#e9d08c' : '#f3dfa3', x - 1.8 + i * 1.2, .27, -9.3, 1.17, .16, 5.3, .03);
    bx(['#f8e7cf', '#e3f1e6', '#fbe1e4', '#dfeaf7'][r], x, 1.75, -11.9, 4.8, 2.9, .2, .04); for (const s of [-1, 1]) { bx('#ffe3a3', x + s * .75, 1.9, -11.76, 1.35, 1.5, .06, .02, undefined, 'e'); for (let i = 0; i < 4; i++) bx('#8a5433', x + s * .75 - .6 + i * .4, 1.9, -11.71, .06, 1.5, .05, .01); for (let i = 0; i < 4; i++) bx('#8a5433', x + s * .75, 1.2 + i * .47, -11.71, 1.4, .06, .05, .01); }
    for (const s of [-1.15, 1.15]) { bx('#ffffff', x + s, .44, -8.75, 1.7, .22, 2.9, .1); bx(['#ff9db0', '#7fb8f0', '#ffd23e', '#8fd6a4'][r], x + s, .66, -9.75, 1, .24, .55, .11); }
    cy('#b97b47', x, .62, -11, .42, .42, .1); cy('#8a5433', x, .48, -11, .1, .16, .25); sp('#ffb655', x, .95, -11, .2, .26, .2, undefined, 'e'); }
  for (const x of [34, 39, 44, 49, 54]) { bx('#f6ead2', x, 1.75, -9.7, .22, 2.9, 4.5, .04); bx('#7c4b30', x, 1.75, -7.4, .34, 3, .34, .05); bx('#7c4b30', x, 1.75, -5.7, .3, 3.2, .3, .05); lamps.push([x, 2.5, -5.4, .9]); sp('#ff8a5c', x, 2.5, -5.35, .3, .38, .3, undefined, 'e'); }
  bx('#7c4b30', 44, 3.3, -5.7, 20.6, .3, .34, .06); bx('#a56a42', 44, 3.35, -10.8, 20.8, .3, 3.4, .06);
  bx('#f8e7cf', 44, 4.7, -11, 19.4, 2.5, 2, .06); for (let i = 0; i < 9; i++) { const x = 36 + i * 2; bx('#ffdc94', x, 4.75, -9.98, 1.3, 1.5, .08, .02, undefined, 'e'); bx('#8a5433', x, 4.75, -9.92, .07, 1.5, .07, .01); bx('#8a5433', x, 4.75, -9.92, 1.36, .07, .07, .01); }
  bx('#7c4b30', 44, 4.35, -9.2, 20.6, .12, .14, .04); for (let i = 0; i < 30; i++) bx('#7c4b30', 34 + i * .69, 3.95, -9.2, .09, .8, .09, .02);
  for (let i = 0; i < 26; i++) { const x = 33.2 + i * .864; add('m', cyl(.44, .44, 2.9, 10), i % 2 ? '#2f5a63' : '#386a73', [x, 6.35, -9.95], [PI / 2 - .95 + .4, 0, 0]); add('m', cache['c' + [.44, .44, 2.9, 10]], i % 2 ? '#2f5a63' : '#386a73', [x, 6.35, -12.1], [PI / 2 + .55, 0, 0]); } bx('#244850', 44, 7.35, -11, 22.6, .5, .7, .2); for (let i = 0; i < 16; i++) sp('#fff', 33.8 + i * 1.36, 7.25 - (i % 2) * .05, -10.7, .95, .3, .85); for (const s of [-1, 1]) bx('#244850', 44 + s * 11.3, 7.75, -11, .5, 1, .5, .14, [0, 0, -s * .3]);
  for (let i = 0; i < 6; i++) for (const s of [0, .22]) bx(['#5cb8e6', '#f58aa6', '#ffd23e', '#4bab6e'][i % 4], 36.2 + i * 3 + s, .06, -4.9, .17, .12, .4, .06);
  // 오락실
  bx('#3b2b63', 31, .04, -8.6, 6.4, .2, 5.4, .06); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) bx((i + j) % 2 ? '#5a429a' : '#7a5cc0', 28.6 + i * .96, .11, -10.6 + j, .92, .06, .96, .03); bx('#33245a', 31, 1.9, -11.3, 6.6, 3.8, .4, .1); bx('#33245a', 27.9, 1.6, -8.9, .35, 3.2, 5, .08); bx('#ff6fa8', 31, 3.95, -10.9, 6.9, .16, .16, .05, undefined, 'e'); bx('#5fe0ff', 31, 3.7, -10.9, 6.9, .1, .1, .04, undefined, 'e');
  [['#ff5f7e', '#8ef0ff'], ['#36b6c9', '#ffe58a'], ['#ffb02e', '#a8ff9e']].forEach(([a, b], i) => { const x = 29.2 + i * 1.5; bx(a, x, .75, -10.1, 1.15, 1.3, 1.2, .1); bx(a, x, 2, -10.5, 1.15, 1.5, .6, .1); bx('#1c1633', x, 1.95, -10.17, .92, .85, .06, .05); bx(b, x, 1.95, -10.13, .78, .7, .05, .04, undefined, 'e'); for (let k = 0; k < 5; k++) bx('#1c1633', x - .28 + k * .14, 1.7 + (k * 7 % 4) * .15, -10.09, .1, .1, .04, .02); bx('#fff', x, 1.43, -9.75, 1.05, .08, .5, .03, [.2, 0, 0]); cy('#33245a', x - .25, 1.58, -9.75, .03, .03, .25, undefined, 'm', 6); sp('#d93a2b', x - .25, 1.73, -9.75, .08); for (const s of [.1, .3]) cy('#ffd23e', x + s, 1.5, -9.75, .06, .06, .06); });
  bx('#ff8fae', 33.6, .55, -10.1, 1.2, 1.1, 1.3, .1); bx('#ff8fae', 33.6, 2.55, -10.1, 1.25, .3, 1.35, .1); bx('#dff6ff', 33.6, 1.7, -10.1, 1.1, 1.4, 1.2, .04, undefined, 'ice'); for (let i = 0; i < 9; i++) sp(pick(['#ffd02e', '#ff9db0', '#8fd6a4', '#7fb8f0']), 33.6 + rnd(-.38, .38), 1.25 + rnd(0, .25), -10.1 + rnd(-.4, .4), .18);
  // 노래방 무대
  cy('#6b3f8f', 57.6, .2, -8.6, 3, 3.15, .4, undefined, 'm', 40); cy('#f5a9d0', 57.6, .42, -8.6, 2.8, 2.8, .06, undefined, 'm', 40); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; sp(i % 2 ? '#ffe58a' : '#8ef0ff', 57.6 + Math.cos(a) * 3.08, .28, -8.6 + Math.sin(a) * 3.08, .1, .1, .1, undefined, 'e'); }
  bx('#4a2b6b', 57.6, 2.3, -11.2, 5.6, 4.2, .3, .1); for (let i = 0; i < 9; i++) bx(i % 2 ? '#c2477a' : '#d95c90', 55.1 + i * .62, 2.3, -11, .6, 4, .16, .08); for (const s of [-1, 1]) { bx('#2b2338', 57.6 + s * 2.4, 1.2, -9.9, .9, 1.7, .8, .08); cy('#8a7fa0', 57.6 + s * 2.4, .95, -9.48, .3, .3, .06, [PI / 2, 0, 0]); cy('#8a7fa0', 57.6 + s * 2.4, 1.6, -9.48, .18, .18, .06, [PI / 2, 0, 0]); }
  cy('#3a3346', 57.6, 1.05, -6.9, .03, .03, 1.2, undefined, 'm', 8); cy('#3a3346', 57.6, .48, -6.9, .22, .25, .06); sp('#e8e4f0', 57.6, 1.72, -6.95, .11, .14, .11);
  // 모닥불
  cy('#b59a80', 42, .04, 1, 1.35, 1.45, .12, undefined, 'm', 24); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; rock(42 + Math.cos(a) * 1.05, .02, 1 + Math.sin(a) * 1.05, .26, 0); } for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; cy('#7a4a2f', 42 + Math.cos(a) * .3, .42, 1 + Math.sin(a) * .3, .1, .12, 1.1, [Math.sin(a) * .75, 0, -Math.cos(a) * .75], 'm', 8); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .5, x = 42 + Math.cos(a) * 3.5, z = 1 + Math.sin(a) * 3.1; add('m', cyl(.32, .32, 1.6, 12), '#8f5b38', [x, .26, z], [PI / 2, 0, -Math.atan2(z - 1, x - 42)]); }
  // 족욕탕
  bx('#8a5433', 32, .2, 13, 6.7, .42, 1.9, .08); bx('#37a3a0', 32, .405, 13, 6.2, .02, 1.4, .01); for (const s of [-1, 1]) { bx('#d59a5b', 32, .36, 13 + s * 1.45, 6.6, .2, .85, .06); for (const x of [-2.9, 0, 2.9]) bx('#8a5433', 32 + x, .14, 13 + s * 1.45, .2, .28, .6, .04); } for (const x of [28.4, 35.6]) { cy('#8a5433', x, 1.7, 11, .08, .1, 3.4, undefined, 'm', 8); } bx('#8a5433', 32, 3.35, 11, 7.6, .14, .14, .04); for (let i = 0; i < 9; i++) bx(i % 2 ? '#ffffff' : '#ff9db0', 28.7 + i * .826, 3.4, 11.55, .81, .07, 1.5, .03, [.28, 0, 0]);
  cy('#6fa24f', 28.9, .85, 13, .12, .12, 1.3, [0, 0, -1], 'm', 10);
  // 파도풀
  const wp = POOLS[3]; bx('#1f7fc4', wp.x, .06, wp.z, 17, .1, 9.8, .04); for (const s of [-1, 1]) { for (let i = 0; i < 22; i++) bx(i % 2 ? '#ffffff' : '#ffd23e', wp.x - 8.92 + i * .85, RIM / 2, wp.z + s * 5.15, .82, RIM, .72, .13); for (let i = 0; i < 11; i++) bx(i % 2 ? '#ffd23e' : '#ffffff', wp.x + s * 8.78, RIM / 2, wp.z - 4.4 + i * .88, .72, RIM, .85, .13); }
  bx('#2f8fd8', 59.7, 1.3, 11, 1.2, 2.6, 7, .2); for (let i = 0; i < 5; i++) { cy('#123c66', 59.05, 1.3, 8.4 + i * 1.3, .42, .42, .12, [0, 0, PI / 2]); add('m', tor(.45, .08), '#fff', [59, 1.3, 8.4 + i * 1.3], [0, PI / 2, 0]); }
  for (const [x, z] of [[51, 4.6]]) { cy('#fff', x, 1.4, z, .06, .06, 2.8, undefined, 'm', 8); add('m', cache.par, '#5cb8e6', [x, 2.95, z], undefined, [.95, 1, .95]); add('m', cache.par2, '#fff', [x, 3.15, z], undefined, [.95, 1, .95]); }
  for (const [x, z, c] of [[39.2, 8.6, '#ff8fae'], [39.4, 12.4, '#ffd23e'], [39, 15.4, '#5cc7c0']]) { add('m', tor(.5, .2), c, [x, .22, z], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) sp('#fff', x + Math.cos(i * 1.57) * .5, .3, z + Math.sin(i * 1.57) * .5, .15, .13, .15); }
  for (const s of [-1, 1]) bx('#e7eef0', 47 + s * .5, 1.1, 4.9, .1, 2.2, .1, .03); bx('#d93a2b', 47, 1.7, 4.8, 1.2, .12, .8, .04); bx('#d93a2b', 47, 2.2, 4.45, 1.2, .9, .1, .04);
  [[29, 5.6], [29.2, .2], [37, 5.4], [33.7, -4.6], [54.2, -4.6], [38, 17.8], [60.3, 4.6], [29.5, 17.8], [51.5, 17.8], [60.2, 18]].forEach(a => lantern(...a));
  for (const k in B) scene.add(bake(k));
  board('숙소 마을', 24, 1.9, .5, 2.4, .75, '#2f5a63'); board('목욕 마당', 31.8, 1.9, .5, 2.4, .75, '#d93a2b'); for (const x of [24, 31.8]) { const m = new THREE.Mesh(cyl(.07, .07, 1.5, 8), new THREE.MeshLambertMaterial({ color: '#6b3f2a' })); m.position.set(x, .75, .45); scene.add(m); }
  board('둥둥여관', 44, 3.95, -5.6, 4.2, 1.1, '#2f5a63', '#ffe9b0'); board('오락실', 31, 3.1, -10.95, 2.6, .8, '#5a2fa0', '#8ef0ff'); board('노래방', 57.6, 4.75, -11, 2.8, .9, '#c2477a', '#fff'); board('족욕탕', 32, 3.95, 11, 2.2, .7, '#e0708b'); board('파도풀', 54.4, 2.1, 5.2, 2.4, .8, '#2573b8'); { const m = new THREE.Mesh(cyl(.07, .07, 1.8, 8), new THREE.MeshLambertMaterial({ color: '#6b3f2a' })); m.position.set(54.4, .9, 5.1); scene.add(m); }
  const extraWater = (w, d, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 8, 4), waterMat({ a: '#7fe0cf', b: '#2f9c98', box: 1 })); m.rotation.x = -PI / 2; m.scale.set(w / 2, d / 2, 1); m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); }; extraWater(6.2, 1.4, 32, .5, 13);
  const quilts = []; for (let r = 0; r < 4; r++) for (const s of [-1.15, 1.15]) { const m = new THREE.Mesh(memo('quilt', () => new THREE.SphereGeometry(1, 24, 10, 0, 2 * PI, 0, PI / 2)), new THREE.MeshLambertMaterial({ color: ['#ff9db0', '#7fb8f0', '#ffd23e', '#8fd6a4'][r] })); m.position.set(36.5 + r * 5 + s, .5, -8.45); m.scale.set(.86, .2, .98); m.castShadow = m.receiveShadow = true; scene.add(m); quilts.push(m); }
  const flame = new THREE.Group(); for (const [x, s, w, c] of [[-.2, .8, .3, '#ff7b2b'], [.2, .9, .3, '#ff9238'], [0, 1.2, .34, '#ffc34d'], [0, .7, .2, '#fff0a8']]) { const m = new THREE.Mesh(memo('fl', () => new THREE.SphereGeometry(1, 12, 10)), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, s * .8, w * .4); m.scale.set(w, s * .75, w); flame.add(m); } flame.position.set(42, .25, 1); scene.add(flame);
  const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), new THREE.MeshPhongMaterial({ color: '#e8e4ff', flatShading: true, shininess: 120, specular: '#ffffff', emissive: '#7a5cc0', emissiveIntensity: .35 })); disco.position.set(57.6, 4.1, -9.4); scene.add(disco);

  /* 간판 */
  board('사우나', -18, 3.45, -7.1); board('냉탕', -20.9, 2.75, 5.2, 1.7, .7, '#2573b8'); board('찜질방', 19, 5.15, -3.2, 2.6, .85, '#a3471f'); board('얼음방', 17.6, 2.5, 9.4, 2.2, .8, '#3a8fc4'); board('매점', 12, 3.7, 10.9, 2.4, .9); board('씻는 곳', -10, 2.75, 12, 2.6, .8, '#e0708b'); board('노천탕', -2.5, UP + 1.5, -15.4, 2.6, .85, '#2f6f68'); board('외기욕', -6.2, 1.25, -2.2, 1.7, .62, '#2f6f68'); board('물미끄럼틀', 10.6, UP + 1.6, -15.2, 2.7, .8, '#ff7a4a'); board('대야 관람차', 21.6, UP + 1.5, -17.5, 2.9, .8, '#c2477a');
  board('온탕', 5.6, 1.35, 10, 1.8, .75); for (const [x, y, z] of [[-2.5, UP, -15.5], [-6.2, 0, -2.3], [10.6, UP, -15.3], [21.6, UP, -17.6], [5.6, 0, 9.9]]) { const m = new THREE.Mesh(cyl(.07, .07, 1.5, 8), new THREE.MeshLambertMaterial({ color: '#6b3f2a' })); m.position.set(x, y + .7, z); scene.add(m); }
  const chalk = canvasTex(1024, 600, () => { }), cb = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.2), new THREE.MeshLambertMaterial({ map: chalk, emissive: '#fff', emissiveMap: chalk, emissiveIntensity: .3 })); cb.position.set(11, 1.92, -8.07); scene.add(cb);
  const setChalk = s => { const g = chalk.image.getContext('2d'); g.fillStyle = '#245f52'; g.fillRect(0, 0, 1024, 600); g.fillStyle = '#ffe58a'; g.textAlign = 'center'; g.font = '64px Jua,sans-serif'; g.fillText('오늘의 탕담', 512, 120); g.fillStyle = '#fff'; g.font = '72px Jua,sans-serif'; const L = ['']; for (const w of s.split(' ')) { if (g.measureText(L.at(-1) + w).width > 860) L.push(''); L[L.length - 1] += w + ' '; } L.forEach((l, i) => g.fillText(l.trim(), 512, 260 + i * 96)); chalk.needsUpdate = true; };
  const chim = canvasTex(128, 512, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '104px Jua,sans-serif'; [...'둥둥탕'].forEach((c, i) => g.fillText(c, 64, 130 + i * 145)); }); const cm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.17, 6, 20, 1, true, -.62, 1.24), new THREE.MeshLambertMaterial({ map: chim, transparent: true })); cm.position.set(-22, UP + 6.2, -23.4); cm.scale.set(1.03, 1, 1.03); scene.add(cm);
  // 입구 천막
  const noren = [...'둥둥랜드'].map((c, i) => { const t = canvasTex(256, 256, (g, W) => { g.fillStyle = '#d93a2b'; g.fillRect(0, 0, W, W); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '176px Jua,sans-serif'; g.fillText(c, W / 2, W * .54); }), m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.6, 6, 6), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, transparent: true })); m.position.set(-2.72 + i * 1.82, 2.86, 19.1); scene.add(m); return m; });

  /* 줄전구 */
  const bulbs = []; for (const [a, b] of [[[29.2, 3.6, .2], [33.7, 3.8, -4.6]], [[54.2, 3.8, -4.6], [60.3, 3.6, 4.6]], [[29, 3.6, 5.6], [37, 3.8, 5.4]], [[29.2, 3.6, .2], [29, 3.6, 5.6]], [[-7.6, 3.6, 8.6], [7.3, 3.6, 8.4]], [[-7.6, 3.6, 8.6], [-3.6, 3.8, -7.6]], [[7.3, 3.6, 8.4], [14, 3.6, 1.2]], [[-4.4, 3.4, 16], [-7.6, 3.6, 8.6]], [[4, 3.4, 16], [7.3, 3.6, 8.4]]]) { const A = V(...a), Z = V(...b), pts = []; for (let i = 0; i <= 14; i++) { const p = A.clone().lerp(Z, i / 14); p.y -= Math.sin(i / 14 * PI) * .9; pts.push(p); if (i && i < 14) bulbs.push(p); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#4a3a35' }))); for (const p of [A, Z]) { const m = new THREE.Mesh(cyl(.05, .06, p.y, 8), new THREE.MeshLambertMaterial({ color: '#5b3a2a' })); m.position.set(p.x, p.y / 2, p.z); scene.add(m); } }
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial(), bulbs.length); bulbs.forEach((p, i) => { bm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y - .1, p.z)); bm.setColorAt(i, new THREE.Color(['#ffe08a', '#ff9db0', '#9be8dc', '#ffc27a'][i % 4])); }); scene.add(bm);

  /* 모래시계 */
  const hg = new THREE.Group(), hm = c => new THREE.MeshLambertMaterial({ color: c }), sm = hm('#1fb3b8');
  // 위 모래는 뒤집힌 고깔로 줄고, 아래 모래는 바닥부터 차오른다. f: 위에 남은 양
  const sTop = new THREE.Mesh(new THREE.ConeGeometry(.33, .53, 20).rotateX(PI).translate(0, .265, 0), sm), sBot = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), sm), sRun = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6).translate(0, -.5, 0), sm), sY = [...sBot.geometry.attributes.position.array]; hg.add(sTop, sBot, sRun);
  const setSand = (f, run) => { const k = Math.cbrt(1 - (1 - f) * .8), h = .59 * (1 - k), q = sBot.geometry.attributes.position; sTop.visible = f > .002; sTop.scale.setScalar(Math.max(.01, Math.cbrt(f))); sTop.position.y = .02; sBot.visible = f < .998; for (let i = 0; i < q.count; i++) { const up = sY[i * 3 + 1] > 0, r = up ? .355 * k : .355; q.setXYZ(i, sY[i * 3] * r, -.62 + (up ? h : 0), sY[i * 3 + 2] * r); } q.needsUpdate = true; sRun.visible = run && f > .002; sRun.scale.y = Math.max(.02, .62 - h); };
  for (const s of [-1, 1]) { const p = new THREE.Mesh(s > 0 ? cyl(.3, .4, .07, 24) : cyl(.45, .45, .1, 20), hm('#fff3dc')); p.position.y = s * .68; hg.add(p); const g = new THREE.Mesh(new THREE.ConeGeometry(.4, .64, 18, 1, true), new THREE.MeshPhongMaterial({ color: '#dff6f4', transparent: true, opacity: .35, shininess: 100 })); g.position.y = s * .32; g.rotation.x = s > 0 ? PI : 0; hg.add(g); } hg.position.set(-14.8, 1.62, -1.9); hg.scale.setScalar(1.3); scene.add(hg);

  return { quilts, flame, disco, mats, lamps, bulbs, board, setChalk, noren, wheel, cabins, hg, setSand, canvasTex };
};

/* ---------- 물 ---------- */
const uNight = { value: 0 }, uT = { value: 0 }, uAmb = { value: window.THREE && new THREE.Color(1, 1, 1) }, uSky = { value: window.THREE && new THREE.Color(1, 1, 1) }, uRip = { value: Array.from({ length: 12 }, () => window.THREE && new THREE.Vector4(0, 0, -99, 0)) };
let ripI = 0; const ripple = (x, z, a = 1) => { uRip.value[ripI++ % 12].set(x, z, uT.value, a); };
function waterMat(p) {
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { uT, uAmb, uSky, uRip, uA: { value: new THREE.Color(p.a) }, uB: { value: new THREE.Color(p.b) }, uBox: { value: p.box ? 1 : 0 }, uGlow: { value: 0 }, uMilk: { value: 0 }, uWave: { value: 0 } },
    vertexShader: `varying vec3 w;varying vec2 u;varying float cr;uniform float uT,uWave;void main(){u=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);p.y+=.02*sin(p.x*1.7+uT*1.6)+.02*sin(p.z*2.1-uT*1.3);cr=sin(p.x*.75+uT*2.6)*.7+sin(p.x*1.3+uT*3.7+p.z*.3)*.3;p.y+=uWave*.3*cr;cr*=uWave;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;varying vec2 u;varying float cr;uniform float uT,uBox,uGlow,uMilk;uniform vec3 uA,uB,uAmb,uSky;uniform vec4 uRip[12];
    float ca(vec2 p){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float t=uT*.55*(1.-3.2/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.006),p.y/(cos(i.y+t)/.006)));}c/=4.;c=1.17-pow(max(c,0.),1.4);return min(pow(abs(c),8.),1.);}
    void main(){vec2 q=w.xz;vec2 g=vec2(cos(q.x*2.3+uT*1.4+sin(q.y*1.3))*.05+cos(q.x*5.1-uT*2.)*.025,cos(q.y*2.7-uT*1.2+sin(q.x*1.1))*.05+cos(q.y*4.6+uT*1.7)*.025);float rg=0.;
    for(int i=0;i<12;i++){float t=uT-uRip[i].z;if(t<2.6&&t>=0.){vec2 d=q-uRip[i].xy;float l=length(d)+.001,r=t*2.1,e=exp(-pow((l-r)*3.2,2.))*(1.-t/2.6)*uRip[i].w;g+=d/l*sin((l-r)*9.)*e*.5;rg+=e;}}
    vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w);float ed=mix(length(u),max(abs(u.x),abs(u.y)),uBox);
    float f=pow(clamp(1.-dot(n,v),0.,1.),3.);vec3 c=mix(uB,uA,smoothstep(.15,1.,ed)*.75+g.x*1.5+.12);float k=ca(q*1.25+g*2.);c+=k*.22*(1.-uMilk)*uA;c*=mix(uAmb,vec3(1.),uGlow);
    c=mix(c,uSky,clamp(f*.6,0.,.45)*(1.-uMilk*.8));vec3 h=normalize(normalize(vec3(-.45,.75,.35))+v);c+=pow(max(dot(n,h),0.),170.)*1.3*uAmb;
    float fo=smoothstep(.93,.985,ed+.018*sin(atan(u.y,u.x)*22.+uT*1.5)+g.y*.2);c=mix(c,uAmb,clamp(fo*.6+clamp(rg*.4,0.,.45)+smoothstep(.35,1.,cr)*.55,0.,.9));
    gl_FragColor=vec4(c,mix(.8,.97,uMilk)+fo*.1);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`});
}
function flowMat(c, sp = 3, thin = 0) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT, uAmb, uC: { value: new THREE.Color(c) }, uS: { value: sp }, uH: { value: thin } }, vertexShader: `varying vec2 u;uniform float uT,uH;void main(){u=uv;vec3 p=position;p.z+=(1.-uH)*sin(uv.y*9.+uT*7.+uv.x*8.)*.03;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 u;uniform float uT,uS,uH;uniform vec3 uC,uAmb;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float d=uH>.5?-1.:1.;float a=n(vec2(u.x*16.,u.y*(uH>.5?34.:4.)+d*uT*uS))*.6+n(vec2(u.x*34.,u.y*(uH>.5?60.:9.)+d*uT*uS*1.5))*.5;float e=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x);if(uH>.5)e=smoothstep(.16,.4,u.x)*smoothstep(.84,.6,u.x);gl_FragColor=vec4(mix(uC*.75,vec3(1.),smoothstep(.5,.85,a))*uAmb,e*smoothstep(.2,.8,a)*(uH>.5?.75:.95));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`});
}

/* ---------- 김, 눈, 불빛: GPU에서 움직이는 점 ---------- */
function drift(list, tex, o) {
  const n = list.length, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(a => a.slice(0, 3)), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(list.flatMap(a => [a[3] ?? 1, Math.random(), Math.random() * 6.28]), 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(list.flatMap(a => { const c = new THREE.Color(a[4] || '#fff'); return [c.r, c.g, c.b]; }), 3));
  const u = { uT, uTex: { value: tex }, uPx: { value: 1 }, uO: { value: o.op ?? 1 }, uAmb: o.lit ? uAmb : { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: u, vertexShader: `attribute vec3 s,c;varying float a;varying vec3 k;uniform float uT,uPx;void main(){k=c;vec3 p=position;float t=fract(uT*${(o.rate ?? .2).toFixed(3)}+s.y);${o.move} vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(z*s.x*uPx/-m.z,420.);}`, fragmentShader: `varying float a;varying vec3 k;uniform sampler2D uTex;uniform float uO;uniform vec3 uAmb;void main(){float x=texture2D(uTex,gl_PointCoord).r*a*uO;if(x<.004)discard;gl_FragColor=vec4(k*uAmb,x);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }` })); m.frustumCulled = false; m.userData.u = u; return m;
}
