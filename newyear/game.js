'use strict';
/* ---------- 시간 ---------- */
let off = 0, shift = 0, prevLeft = null;
const real = () => Date.now() + off, now = () => real() + shift;

/* ---------- 화면 ---------- */
const R = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .1, 500), C = h => new THREE.Color(h);
scene.fog = new THREE.Fog('#4b3673', 45, 170);
let vw, vh, ratio = Math.min(devicePixelRatio || 1, 2);
const size = () => { vw = innerWidth; vh = innerHeight; R.setPixelRatio(ratio); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.fov = vw < vh ? 64 : 52; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const SKY = { uTop: { value: C('#0d0f36') }, uMid: { value: C('#3b2a6e') }, uLow: { value: C('#b0587f') }, uSun: { value: 0 }, uT };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 uTop,uMid,uLow;uniform float uSun,uT;
  void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(uLow,uMid,smoothstep(0.,.16,h));c=mix(c,uTop,smoothstep(.08,.4,h));
  vec3 g=floor(n*95.);float r=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);vec3 f=fract(n*95.)-.5;
  c+=step(.988,r)*smoothstep(.3,.0,length(f))*(.6+.4*sin(uT*2.+r*900.))*smoothstep(.1,.35,h)*(1.-uSun);
  float au=sin(n.x*5.+uT*.12)*.07+sin(n.x*11.-uT*.17)*.03,ab=smoothstep(.0,.05,h-.3-au)*smoothstep(.34,.02,h-.3-au);c+=ab*(.55+.45*sin(n.x*46.+uT*.7+sin(n.x*19.)))*mix(vec3(.12,.62,.5),vec3(.72,.25,.62),smoothstep(.0,.24,h-.3-au))*.42*(1.-uSun);
  vec3 s=normalize(vec3(0.,-.09+uSun*.33,-1.));float a=dot(n,s);c+=uSun*(vec3(1.,.55,.25)*pow(max(a,0.),18.)*.7+vec3(1.,.8,.5)*smoothstep(.9945,.9955,a)*1.5);
  gl_FragColor=vec4(c,1.);
  #include <encodings_fragment>
  }` })));
const hemi = new THREE.HemisphereLight('#8f9cff', '#7a5a9a', .5), sun = new THREE.DirectionalLight('#c9c4ff', .8); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 120 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
const warm = new THREE.PointLight('#ffab5e', 3, 30, 1.5); warm.position.set(0, 4.8, -9.5); scene.add(warm);

/* ---------- 땅과 충돌 상자 ---------- */
// 상자: x,z 가운데, w,d 크기, y 윗면, b 아랫면
const SOL = [], solid = (x, z, w, d, y, b = -1) => { const s = { x, z, w, d, y, b, on: true, dx: 0, dz: 0 }; SOL.push(s); return s; };
const HALL = { x: 0, z: -16 }, BELL = { x: 0, y: 5.5, z: -16 }, SHEEP = { x: -15, z: -9 }, POT = { x: 10.5, z: 6 }, WORLD = 87, HILL = { x: -34 }, FIRE = { x: -40, z: 34 };
// 썰매 언덕 높이. 나머지 땅은 0
const sm = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), terra = (x, z) => { if (z > -14 || z < -86 || Math.abs(x - HILL.x) > 14) return 0; const h = 13 * (1 - sm((z + 71) / 56)) + (z > -58 && z < -52 ? .7 * Math.sin((z + 58) / 6 * PI) : 0) + (z > -37 && z < -31 ? .6 * Math.sin((z + 37) / 6 * PI) : 0); return h * sm((14 - Math.abs(x - HILL.x)) / 5.5) * sm((z + 86) / 4); };
solid(HALL.x, HALL.z, 12.4, 10.4, .5); solid(HALL.x, HALL.z, 11, 9, 1); for (let i = 0; i < 3; i++) solid(0, HALL.z + 5.45 + i * .5, 4, .5, .25 * (3 - i));
for (const [x, z] of [[-4.4, -3.4], [-4.4, 3.4], [4.4, -3.4], [4.4, 3.4], [-2, -3.4], [-2, 3.4], [2, -3.4], [2, 3.4], [-4.4, 0], [4.4, 0]]) solid(x + HALL.x, z + HALL.z, .5, .5, 6);
solid(SHEEP.x, SHEEP.z, 4.2, 4.2, 4); solid(POT.x, POT.z, 2.2, 2.2, 1.3);
{ // 눈밭과 광장 바닥 그림
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#d8d2e4'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
  for (let r = 11; r > 0; r--) for (let i = 0, n = r * 7; i < n; i++) { g.beginPath(); const a = 2 * PI / n, o = r % 2 * a / 2; g.arc(0, 0, r * 45, i * a + o, (i + 1) * a + o); g.arc(0, 0, (r - 1) * 45, (i + 1) * a + o, i * a + o, true); g.closePath(); g.fillStyle = `hsl(${rnd(248, 275)},${rnd(12, 20)}%,${rnd(70, 79)}%)`; g.fill(); g.strokeStyle = '#8d82a8'; g.lineWidth = 3; g.stroke(); }
  g.lineWidth = 26; ['#2c5fa8', '#dd3b2a', '#f0c14b', '#ffffff', '#3a3550'].forEach((k, i) => { g.strokeStyle = k; g.beginPath(); g.arc(0, 0, 168, i * PI * .4 + .05, (i + 1) * PI * .4 - .05); g.stroke(); });
  g.fillStyle = '#dd3b2a'; g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fill(); g.fillStyle = '#fffaf5'; g.font = '92px Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const w = () => { g.fillText('2027', 0, 6); t.needsUpdate = true; }; (document.fonts?.load ? document.fonts.load('92px Jua').then(w, w) : w());
  const p = new THREE.Mesh(new THREE.CircleGeometry(17.5, 64).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); p.position.y = .02; p.receiveShadow = true; scene.add(p);
  const G = new THREE.CircleGeometry(150, 90, 0).rotateX(-PI / 2), s = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ color: '#dfe2f8', roughness: 1 })); s.receiveShadow = true; scene.add(s);
  const hill = new THREE.MeshStandardMaterial({ color: '#b9b2dd', roughness: 1, flatShading: false }); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hill); m.position.set(Math.cos(a) * 118, -4, Math.sin(a) * 118); m.scale.set(rnd(18, 28), rnd(12, 26), rnd(18, 26)); scene.add(m); }
}
const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35 }), lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const MODEL = {}; let bell, logM, lampPos = [];
const mesh = (g, m, x = 0, y = 0, z = 0, ry = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = sh; scene.add(o); return o; };
const many = (g, m, L, sh) => { const o = new THREE.InstancedMesh(g, m, L.length), D = new THREE.Object3D(); L.forEach(([x, y, z, r, s], i) => { D.position.set(x, y, z); D.rotation.y = r; D.scale.setScalar(s); D.updateMatrix(); o.setMatrixAt(i, D.matrix); }); o.castShadow = sh; o.receiveShadow = sh; o.frustumCulled = false; scene.add(o); return o; };
async function models() {
  if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r));
  const [man, buf] = await Promise.all([fetch('models.json?v=3').then(r => r.json()), fetch('models.bin?v=3').then(r => { if (!r.ok) throw Error('models'); return r.arrayBuffer(); })]);
  for (const k in man) { const e = man[k], g = new THREE.BufferGeometry(), c8 = new Uint8Array(buf, e.c, e.v * 3), c = new Float32Array(e.v * 3); for (let i = 0; i < c.length; i++) c[i] = (c8[i] / 255) ** 2.2; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, e.p, e.v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, e.n, e.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, e.t, e.i), 1)); MODEL[k] = g; }
  mesh(MODEL.hall, vmat, HALL.x, 0, HALL.z); bell = mesh(MODEL.bell, metal, BELL.x, BELL.y, BELL.z); logM = mesh(MODEL.log, vmat, 0, 3.35, HALL.z + 3.7, PI / 2);
  mesh(MODEL.sheep, vmat, SHEEP.x, .4, SHEEP.z, .75); mesh(MODEL.pot, vmat, POT.x, 0, POT.z);
  const P = []; for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI + PI / 2; if (Math.abs(a - 1.5 * PI) < .5) continue; P.push([Math.cos(a) * 17, 0, Math.sin(a) * 17, -a + PI, 1]); } for (const [x, y, z, r] of P) { solid(x, z, .5, .5, 4.2); lampPos.push([x + Math.cos(-r) * .9, 3.5, z + Math.sin(-r) * .9, 0, 1]); }
  for (const x of [-5.6, 5.6]) lampPos.push([x, 5, HALL.z + 5.2, 0, 1]); many(MODEL.pole, vmat, P, true); many(MODEL.lamp, lampMat, lampPos, false);
  const T = []; for (let i = 0; T.length < 95 && i < 900; i++) { const a = rnd(0, 2 * PI), r = rnd(22, 92), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 18 && x < 52 && z > -15 && z < 17 || x < -20 && x > -47 && z > -6 && z < 18 || x > -27 && x < 37 && z > 17 && z < 66 || keepOut(x, z) || T.some(q => Math.hypot(q[0] - x, q[2] - z) < 4) || z < -12 && Math.abs(x) < 9) continue; const s = rnd(.9, 1.9); T.push([x, 0, z, rnd(0, 6), s]); solid(x, z, .7, .7, 3).tree = 1; } many(MODEL.pine, vmat, T, true);
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lampPos.flatMap(p => p.slice(0, 3)), 3)); scene.add(new THREE.Points(gl, new THREE.PointsMaterial({ map: DOT, color: '#ff9a6a', size: 4.2, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
}
const DOT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#fffc'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

/* ---------- 떡 점프맵 ---------- */
// [x, z, 윗면 높이, 너비, 깊이, 종류(s 출발 c 저장 f 도착), 움직임 축, 폭]
const OBBY = [[23, 10, .4, 4, 4, 's'], [27.6, 10, 1.2, 2.4, 2.4], [31, 11.5, 2.1, 2.2, 2.2], [34.5, 10, 3, 2.2, 2.2], [38.2, 10, 3.6, 3, 3, 'c'], [42.6, 10, 3.6, 2.4, 2.4, '', 'z', 2], [47, 10, 4.2, 2.4, 2.4], [47, 6, 5.1, 1.7, 1.7], [47, 2.3, 6, 1.7, 1.7], [47, -2, 6.4, 3, 3, 'c'], [43, -2, 6.6, 5, .9], [37.8, -2, 7.4, 1.8, 1.8], [34, -2, 8, 2.4, 2.4, '', 'x', .9], [29.6, -2, 8.8, 2.8, 2.8, 'c'], [30, -6, 9.8, 1.6, 1.6], [33, -8, 10.7, 1.6, 1.6], [36.5, -8, 11.6, 1.6, 1.6], [40, -9, 12.2, 2.4, 2.4, '', 'z', 1.6], [44.8, -9, 12.9, 5, 5, 'f']];
const TTEOK = ['#ffb3c1', '#fff3d6', '#bfe3a8', '#ffe08a', '#d9c2f0'];
const slab = (w, h, d, c, r = .7) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: r })); o.castShadow = o.receiveShadow = true; return o; };
const pads = OBBY.map(([x, z, y, w, d, k, ax, am], i) => {
  const g = new THREE.Group(), kc = { s: '#dd3b2a', c: '#ffd45c', f: '#ff8a4a' }[k]; [[.22, kc || '#ffffff', 0], [.22, TTEOK[i % 5], .22], [.22, '#ffffff', .44], [.26, TTEOK[(i + 2) % 5], .68]].forEach(([h, c, o]) => { const m = slab(w - (o ? .08 : 0), h, d - (o ? .08 : 0), c); m.position.y = -o - h / 2; g.add(m); });
  g.position.set(x, y, z); scene.add(g); return Object.assign(solid(x, z, w, d, y, y - .95), { g, k, ax, am, x0: x, z0: z, i });
});
{ const f = OBBY.at(-1), m = new THREE.Mesh(new THREE.TorusGeometry(2.1, .22, 12, 48), new THREE.MeshBasicMaterial({ color: '#ffb347' })); m.position.set(f[0] + 1.6, f[2] + 2, f[1]); m.rotation.y = PI / 2; scene.add(m); }
const sign = (s, x, y, z, w = 6, bg = '#dd3b2a') => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const d = () => { const g = c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.fillStyle = bg; g.beginPath(); g.roundRect?.(4, 4, 504, 120, 40); g.fill(); g.fillStyle = '#fff'; g.font = '66px Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, 68, 470); t.needsUpdate = true; }; d(); document.fonts?.load('66px Jua').then(d, () => { }); const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false })); o.position.set(x, y, z); o.scale.set(w * .8, w / 5, 1); scene.add(o); };
sign('떡 점프맵', 23, 4.6, 10); sign('도착!', 44.8, 16.6, -9, 5, '#e0702a'); sign('떡국 한 그릇', POT.x, 3.6, POT.z, 4.4);

/* ---------- 색깔 발판: 시계만으로 모두 같은 판을 본다 ---------- */
const AX = -36, AZ = 6, AY = 3, TS = 2.5, COLR = [['빨강', '#e5392c'], ['노랑', '#ffd23c'], ['초록', '#3fae62'], ['파랑', '#3577e0'], ['분홍', '#ff9fc4'], ['하양', '#ffffff']], CYC = 80, SHOW = [5, 4.5, 4, 3.6, 3.2, 2.8, 2.5, 2.2], GONE = 2.2, REST = .8, LOBBY = 20;
const tiles = Array.from({ length: 36 }, (_, i) => { const x = AX + (i % 6 - 2.5) * TS, z = AZ + ((i / 6 | 0) - 2.5) * TS, m = slab(TS - .08, .5, TS - .08, '#fff', .5); m.position.set(x, AY - .25, z); scene.add(m); return Object.assign(solid(x, z, TS, TS, AY, AY - .5), { m, c: 0, y0: AY }); });
for (let i = 0; i < 10; i++) { const x = AX + 7.5 + 5.7 - i * .6, m = slab(.6, .3 * (i + 1), 4, i % 2 ? '#ffffff' : '#ffb3c1'); m.position.set(x, .15 * (i + 1), AZ); scene.add(m); solid(x, AZ, .6, 4, .3 * (i + 1)); }
sign('색깔 발판', AX + 6, 7.4, AZ, 6, '#3577e0');
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let aKey = '', target = 0, inGame = false, aWon = -1;
function arenaAt(s) { const k = Math.floor(s / CYC); let t = s - k * CYC; if (t < LOBBY) return { k, r: -1, ph: 'wait', left: LOBBY - t }; t -= LOBBY; for (let r = 0; r < SHOW.length; r++) { if (t < SHOW[r]) return { k, r, ph: 'show', left: SHOW[r] - t }; t -= SHOW[r]; if (t < GONE) return { k, r, ph: 'gone', left: GONE - t }; t -= GONE; if (t < REST) return { k, r, ph: 'rest', left: REST - t }; t -= REST; } return { k, r: SHOW.length, ph: 'end', left: CYC - (s - k * CYC) }; }
function paint(k, r) { const f = seeded(k * 97 + r * 13 + 5), L = Array.from({ length: 36 }, (_, i) => i % 6); for (let i = 35; i > 0; i--) { const j = f() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } target = f() * 6 | 0; const n = r < 3 ? 6 : r < 6 ? 4 : 2; let c = 0; for (let i = 0; i < 36; i++) if (L[i] === target && ++c > n) L[i] = (target + 1 + (f() * 5 | 0)) % 6; tiles.forEach((t, i) => { t.c = r < 0 ? (i + (i / 6 | 0)) % 2 ? 5 : 4 : L[i]; t.m.material.color.set(COLR[t.c][1]); }); }
const inArena = o => Math.abs(o.x - AX) < 7.6 && Math.abs(o.z - AZ) < 7.6;
function arena(dt) {
  const a = arenaAt(real() / 1000), key = a.k + ':' + (a.ph === 'wait' || a.ph === 'end' ? -1 : a.r); if (key !== aKey) { aKey = key; paint(a.k, a.ph === 'wait' || a.ph === 'end' ? -1 : a.r); if (a.r === 0 && a.ph === 'show' && me.on) inGame = inArena(me) && me.y > 2.4; if (inArena(me) && a.ph === 'show') snd.blip(660); }
  for (const t of tiles) { t.on = !(a.ph === 'gone' && t.c !== target); t.m.position.y += ((t.on ? AY - .25 : -3) - t.m.position.y) * Math.min(1, dt * (t.on ? 14 : 9)); t.m.visible = t.m.position.y > -2.5; }
  if (inGame && me.y < 1.8) { inGame = false; feed('', '앗, 떨어졌다! 다음 판에 다시 도전!');  }
  if (inGame && a.ph === 'end' && aWon !== a.k) { aWon = a.k; inGame = false; me.wins++; keep.set('wins', me.wins); say(me, '살아남았다!', 5); act(me, 'dance', 4); feed(me.n, '색깔 발판에서 살아남았어!'); Net.send('a', { w: me.wins }, true); Rec.add('arena'); snd.win(); burst(me.x, me.y + 4, me.z, 90); }
  return a;
}

/* ---------- 입자: 폭죽, 눈 ---------- */
const PN = 9000, pp = new Float32Array(PN * 3).fill(-99), pc = new Float32Array(PN * 4), pv = new Float32Array(PN * 3), pl = new Float32Array(PN), pm = new Float32Array(PN), pg0 = new Float32Array(PN), pcol = new Float32Array(PN * 3); let pi = 0;
const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pc, 4));
const pts = new THREE.Points(pgeo, new THREE.PointsMaterial({ map: DOT, size: 1.3, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false })); pts.frustumCulled = false; scene.add(pts);
const spark = (x, y, z, a, b, c, col, life, g = 6) => { const i = pi; pi = (pi + 1) % PN; pp.set([x, y, z], i * 3); pv.set([a, b, c], i * 3); pcol.set([col.r, col.g, col.b], i * 3); pl[i] = pm[i] = life; pg0[i] = g; };
const FW = ['#ff5a45', '#ffd45c', '#ff9fc4', '#8fd0ff', '#b9f0a0', '#ffffff', '#ff8a4a'], fc = new THREE.Color(), tmp = new THREE.Color();
function burst(x, y, z, n = 170, p = 15) { fc.set(pick(FW)); const two = C(pick(FW)), ring = Math.random() < .25; if (n > 100 && Math.random() < .28) { for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = p / 17 * rnd(.93, 1.02); spark(x, y, z, 16 * Math.sin(a) ** 3 * q, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * q, rnd(-.4, .4), i % 4 ? fc : two, rnd(1.6, 2.4), 4); } return snd.boom(x, z); }
  for (let i = 0; i < n; i++) { const u = rnd(-1, 1), a = rnd(0, 6.283), r = Math.sqrt(1 - u * u), s = p * (ring ? 1 : rnd(.55, 1)); tmp.copy(i % 3 ? fc : two); spark(x, y, z, r * Math.cos(a) * s, ring ? u * s * .12 : u * s, r * Math.sin(a) * s, tmp, rnd(1.3, 2.3)); } snd.boom(x, z); }
const rockets = []; const launch = (x, z, h) => rockets.push({ x, y: .5, z, h, v: h * 1.1 + 6 });
let pix = null; function year() { if (!pix) { const c = document.createElement('canvas'); c.width = 128; c.height = 44; const g = c.getContext('2d'); g.font = '46px Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('2027', 64, 24); const d = g.getImageData(0, 0, 128, 44).data; pix = []; for (let y = 0; y < 44; y++) for (let x = 0; x < 128; x++) if ((x + y) % 2 && d[(y * 128 + x) * 4 + 3] > 120) pix.push([x - 64, 22 - y]); } const c1 = C('#ffd45c'), c2 = C('#ff6a50'); const k = (vw < vh ? .33 : .42) * 1.7; for (const [x, y] of pix) spark(0, 30, -62, x * k, y * k, rnd(-.3, .3), Math.random() < .5 ? c1 : c2, rnd(5, 6.5), -.1); snd.boom(0, 0); }
const snowN = 1100, sp = new Float32Array(snowN * 3); for (let i = 0; i < snowN; i++) sp.set([rnd(-28, 28), rnd(0, 26), rnd(-28, 28)], i * 3); const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const snowP = new THREE.Points(sgeo, new THREE.PointsMaterial({ map: DOT, size: .24, color: '#fff', transparent: true, opacity: .85, depthWrite: false })); snowP.frustumCulled = false; scene.add(snowP);
function particles(dt) {
  for (let i = 0; i < PN; i++) { if (pl[i] <= 0) continue; const j = i * 3; pl[i] -= dt; if (pl[i] <= 0) { pp[j + 1] = -99; continue; } const k = Math.exp(-dt * 1.7); pv[j] *= k; pv[j + 1] = pv[j + 1] * k - pg0[i] * dt; pv[j + 2] *= k; pp[j] += pv[j] * dt; pp[j + 1] += pv[j + 1] * dt; pp[j + 2] += pv[j + 2] * dt; const f = Math.min(1, pl[i] / pm[i] * 1.8) ; const q = i * 4; pc[q] = pcol[j]; pc[q + 1] = pcol[j + 1]; pc[q + 2] = pcol[j + 2]; pc[q + 3] = f; }
  pgeo.attributes.position.needsUpdate = pgeo.attributes.color.needsUpdate = true;
  for (let i = rockets.length; i--;) { const r = rockets[i]; r.v -= dt * 9; r.y += r.v * dt; spark(r.x, r.y, r.z, rnd(-.4, .4), -2, rnd(-.4, .4), C('#ffc070'), .5, 1); if (r.y > r.h || r.v < 2) { rockets.splice(i, 1); burst(r.x, r.y, r.z); } }
  for (let i = 0; i < snowN; i++) { const j = i * 3; sp[j + 1] -= dt * (1.4 + i % 5 * .25); sp[j] += Math.sin(uT.value * .7 + i) * dt * .5; if (sp[j + 1] < 0) sp[j + 1] += 26; const wx = sp[j] - me.x, wz = sp[j + 2] - me.z; if (wx > 28) sp[j] -= 56; else if (wx < -28) sp[j] += 56; if (wz > 28) sp[j + 2] -= 56; else if (wz < -28) sp[j + 2] += 56; } sgeo.attributes.position.needsUpdate = true;
}

/* ---------- 소리 ---------- */
let ac, out, mute = false; const snd = (() => {
  const ok = () => ac?.state === 'running';
  const tone = (f, d, v, type = 'sine', at = 0, f2) => { if (!ok()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); };
  const hiss = (d, f, v, at = 0) => { if (!ok()) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.min(1, i / (ac.sampleRate * .03)) * (1 - i / a.length) ** 2.5; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(ac.currentTime + at); };
  return {
    start() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); out.connect(g).connect(ac.destination); this.g = g; } ac.resume?.(); }, vol(v) { if (this.g) this.g.gain.value = v; },
    // 한국 종 특유의 맥놀이: 아주 가까운 두 음을 겹친다
    bell(v = 1) { hiss(.14, 500, .5 * v); [[82, .42, 9], [82.7, .36, 9], [164, .24, 6], [165.3, .2, 6], [243, .16, 4], [331, .1, 3], [447, .07, 2], [618, .05, 1.2]].forEach(([f, a, d]) => tone(f, d, a * v)); },
    boom(x, z) { const d = Math.hypot(x - me.x, z - me.z), v = .15 / (1 + d / 40), at = d / 340, k = rnd(.85, 1.2); tone(210 * k, .42, v, 'sine', at, 62); hiss(.5, 240, v * .7, at); for (let i = 0; i < 4; i++) tone(pick([523, 587, 659, 784, 880]), .22, v * .07, 'sine', at + .16 + i * .07 + rnd(0, .03)); },
    bubble(v = 1) { hiss(.28, 420, .16 * v); for (let i = 0; i < 6; i++) { const f = rnd(230, 480); tone(f, rnd(.07, .13), .085 * v, 'sine', i * .045 + rnd(0, .03), f * 1.75); } }, boing() { tone(240, .28, .12, 'sine', 0, 560); tone(360, .24, .06, 'sine', .07, 700); }, whee() { tone(300, .5, .08, 'sine', 0, 640); }, pop() { tone(300, .1, .12, 'sine', 0, 520); }, coin(n) { tone([392, 440, 523, 587, 659, 784][n % 6], .2, .11); tone([392, 440, 523, 587, 659, 784][n % 6] * 1.5, .22, .05, 'sine', .06); }, pluck(f) { tone(f, .5, .07, 'triangle'); }, drum() { tone(130, .22, .16, 'sine', 0, 70); },
    blip(f, v = .12) { tone(f, .16, v, 'triangle'); }, jump() { tone(300, .15, .08, 'sine', 0, 560); }, puff() { hiss(.16, 520, .26); tone(230, .13, .1, 'sine', 0, 120); }, hiss() { hiss(1.7, 1100, .22); }, tick(n) { tone(n ? 880 : 1320, .3, .22, 'triangle'); tone(n ? 440 : 660, .3, .15); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, .13, 'triangle', i * .11)); }, quack() { tone(430, .1, .11, 'triangle', 0, 270); tone(400, .13, .1, 'triangle', .12, 230); }
  };
})();

/* ---------- 오리 ---------- */
const kit = DuckKit(), ducks = [], friends = new Map();
function mk(n, col, x, z) { const m = kit('duck'); scene.add(m.root, m.sd); m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); const o = { n, col, m, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: PI, ex: 0, ez: 0, sq: 0, sv: 0, ph: 0, wins: 0, best: 0, floor: null, until: 0, tag: el('div', 'tag', n), bub: el('div', 'bub') }; o.bub.hidden = true; m.towel(col); m.sh.visible = true; m.tw.visible = false; $('tags').append(o.tag, o.bub); ducks.push(o); return o; }
function rm(id) { const o = friends.get(id); if (!o) return; friends.delete(id); ducks.splice(ducks.indexOf(o), 1); scene.remove(o.m.root, o.m.sd); o.m.cloth.dispose(); o.m.blush.dispose(); o.tag.remove(); o.bub.remove(); people(); }
const say = (o, s, d = 4) => { o.bub.textContent = s; o.bub.hidden = false; o.until = uT.value + d; }, act = (o, k, d) => { o.act = { k, t: 0, d }; };
const me = mk('나', '딸기우유', 0, 9); me.wins = keep.get('wins') | 0; me.best = +keep.get('best') || 0; me.tag.classList.add('me');
const SPEED = 7, JUMP = 9.4, GRAV = 24, HR = .36;
const hits = (s, x, z, r) => Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r;
const wall = (o, x, z) => SOL.some(s => s.on && s.y > o.y + .36 && s.b < o.y + 1.2 && hits(s, x, z, HR) && !hits(s, o.x, o.z, HR));
function body(o, dt) {
  if (o.floor?.on && o.floor.ax) { o.x += o.floor.dx; o.z += o.floor.dz; }
  let nx = o.x + o.vx * dt, nz = o.z + o.vz * dt; if (!wall(o, nx, o.z)) o.x = nx; if (!wall(o, o.x, nz)) o.z = nz; const r = Math.hypot(o.x, o.z); if (r > WORLD) { o.x *= WORLD / r; o.z *= WORLD / r; }
  let f = terra(o.x, o.z), fs = null; for (const s of SOL) if (s.on && s.y <= o.y + .36 && s.y > f && hits(s, o.x, o.z, .2)) { f = s.y; fs = s; }
  const was = o.air; o.vy -= GRAV * dt; o.y += o.vy * dt; if (o.y <= f || (!was && o.vy <= 0 && o.y - f < .36)) { if (was && o.vy < -5) o.sv -= Math.min(3.2, -o.vy * .22); o.y = f; o.vy = 0; o.air = false; o.floor = fs; } else { o.air = true; o.floor = null; }
}
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function pose(o, dt) {
  const m = o.m, sp = Math.hypot(o.vx, o.vz), mv = sp > .6; if (mv) o.yaw = lerpA(o.yaw, Math.atan2(o.vx, o.vz), Math.min(1, dt * 12)); o.ph += dt * (mv ? sp * 1.9 : 2);
  let y = 0, px = 0, rz = 0, hx = 0, hy = 0, w = .12, wf = 0, f = 0, yaw = 0; const s = Math.sin(o.ph);
  if (o.air) { w = 1.1 + Math.sin(uT.value * 26) * .5; px = clamp(-o.vy * .03, -.25, .25); f = .6; } else if (mv) { y = Math.abs(s) * .1; rz = s * .12; f = s; px = .1; w = .2 + Math.abs(s) * .15; } else hx = Math.sin(uT.value * 1.6 + o.x) * .03;
  if (o.act) { const a = o.act; a.t += dt; const q = a.t / a.d; if (q >= 1 || mv && a.k !== 'throw') o.act = null; else if (a.k === 'dance') { y = Math.abs(Math.sin(a.t * 8)) * .3; rz = Math.sin(a.t * 8) * .25; w = 1.3 + Math.sin(a.t * 16) * .6; yaw = Math.sin(a.t * 4) * .6; } else if (a.k === 'bow') { const b = Math.sin(Math.min(1, q * 1.15) * PI) ** .6; px = b * 1.05; y = -b * .12; hx = b * .35; wf = -b * 1.1; w = b * .3; } else if (a.k === 'throw') { wf = -Math.sin(q * PI) * 2.2; w = .5; } else if (a.k === 'eat') { hx = .3 + Math.sin(a.t * 11) * .22; w = .5; wf = -.6; } else if (a.k === 'cheer') { w = 1.9 + Math.sin(a.t * 14) * .4; y = Math.abs(Math.sin(a.t * 7)) * .22; hx = -.25; } }
  o.sv += (-o.sq * 190 - o.sv * 11) * dt; o.sq = clamp(o.sq + o.sv * dt, -.3, .3); const q = 1 + o.sq, k = Math.min(1, dt * 16), K = o.K ||= { y: 0, px: 0, rz: 0, hx: 0, w: 0, wf: 0, yaw: 0 }; const T = { y, px, rz, hx, w, wf, yaw }; Play.pose(o, T); if (o.sled) f = 0; for (const i in K) K[i] += (T[i] - K[i]) * k;
  m.root.position.set(o.x, o.y + K.y, o.z); m.root.rotation.y = o.yaw + K.yaw; m.tilt.rotation.set(K.px, 0, K.rz); m.tilt.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); m.hp.rotation.set(K.hx, hy, -K.rz * .5); m.wr.rotation.set(K.wf, 0, K.w); m.wl.rotation.set(K.wf, 0, -K.w); m.fl.rotation.x = f * .7; m.fr.rotation.x = o.air ? .5 : -f * .7; m.ey.scale.y = (uT.value + o.x) % 3.7 < .12 ? .1 : 1;
  let g = terra(o.x, o.z); for (const s of SOL) if (s.on && s.y <= o.y + .4 && s.y > g && hits(s, o.x, o.z, 0)) g = s.y; m.sd.position.set(o.x, g + .04, o.z); m.sd.scale.setScalar(clamp(1 - (o.y - g) * .12, .35, 1)); if (o.until && uT.value > o.until) { o.bub.hidden = true; o.until = 0; }
}

/* ---------- 종 ---------- */
const SK = 'strikes-' + (Net.room || 'plaza'); let strikes = keep.get(SK) | 0, dawn = 0, bellT = 9, struck = 0, rehStrikes = 0; const past = () => now() >= TARGET, count = () => shift ? rehStrikes : strikes;
const setStrikes = n => { if (shift) rehStrikes = n; else { strikes = n; keep.set(SK, n); } };
const rings = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, side: THREE.DoubleSide, depthWrite: false })); o.visible = false; o.t = 9; o.position.set(0, 3.4, HALL.z); scene.add(o); return o; }); let ri = 0;
// 횟수는 치는 즉시 세고, 당목 움직임은 하나씩만 보여준다. 여럿이 동시에 쳐도 빠지지 않는다.
function ring(who, n = 1, total = 0) {
  if (past()) { const c = count(); if (c < 33) { const v = Math.min(33, Math.max(c + n, total)); setStrikes(v); if (who) feed(who, v + '번째 종!'); if (v === 33) finale(); } } else if (who) feed(who, '연습 종! 댕~');
  if (bellT > .75) { bellT = 0; struck = 0; } else if (struck) again = true;
}
let again = false; function hitBell() { struck = 1; snd.bell(); rings[ri++ % 4].t = 0; }
let owe = 0; function flushBell() { if (owe && Net.send('b', { c: owe, s: past() ? strikes : 0 }, owe > 2)) owe = 0; }
let dawnAt = 0; const wide = () => { if (near(BELL, 22)) wideT = uT.value + 2.5; }; let wideT = 0;
function finale() { dawnAt = uT.value + 11; wide(); feed('', '33번 완성! 새해 첫 해가 떠오른다'); for (let i = 0; i < 26; i++) later(i * .28, () => launch(rnd(-38, 38), rnd(-60, -34), rnd(18, 34))); later(1.5, year); later(4, year); ducks.forEach(o => act(o, 'cheer', 6)); snd.win(); }
const near = (p, r) => Math.hypot(me.x - p.x, me.z - p.z) < r; let bellAt = 0;
function strikeBell() { if (uT.value < bellAt) return; bellAt = uT.value + 1.6; act(me, 'throw', .7); ring(me.n); if (!shift && Net.can) { owe++; flushBell(); } }
function midnight() { wide(); ten('새해 복 많이 받아!', 7); if (shift) setStrikes(0); ring(null, count() ? 0 : 1); year(); later(3.4, year); later(7.5, year); ducks.forEach(o => act(o, 'cheer', 7)); feed('', '종 앞에서 다 같이 33번 치면 첫 해가 떠올라!'); showEnd = uT.value + 75; }
let showEnd = 0, nextFw = 0; const jobs = [], later = (s, f) => jobs.push([uT.value + s, f]);
function ten(s, d) { const e = $('ten'); e.textContent = s; e.classList.toggle('word', String(s).length > 2); e.hidden = false; tenEnd = uT.value + d; e.animate?.([{ scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.6,.4,1)' }); } let tenEnd = 0, lastTen = -1, called = false;
function clock() {
  $('reh').hidden = !shift && TARGET - real() < 150000; if (owe) flushBell();
  const l = TARGET - now(), s = Math.ceil(l / 1000); if (prevLeft != null && prevLeft > 0 && l <= 0 && prevLeft - l < 30000) midnight(); prevLeft = l;
  if (l > 0) { const p = v => String(v).padStart(2, '0'), d = s / 86400 | 0; $('cl1').textContent = shift ? '미리 보기' : '2027년까지'; $('cl2').textContent = (d ? d + '일 ' : '') + p((s % 86400) / 3600 | 0) + ':' + p((s % 3600) / 60 | 0) + ':' + p(s % 60); if (s <= 10 && s !== lastTen) { lastTen = s; ten(s, 1.05); snd.tick(s); } if (s <= 60 && !called) { called = true; feed('', '곧 자정이야, 종 앞으로 모여!'); } }
  else { const n = count(); $('cl1').textContent = n < 33 ? '제야의 종, 같이 33번' : '2027 붉은 양의 해'; $('cl2').textContent = n < 33 ? n + ' / 33' : '새해 복 많이 받아!'; }
}
let rehEnd = 0; function rehearse() { if (shift) return endReh(); if (TARGET - real() < 150000) return feed('', '곧 진짜 카운트다운이야!'); shift = TARGET - 11500 - real(); rehStrikes = 0; prevLeft = null; lastTen = -1; called = true; $('reh').textContent = '미리 보기 끝내기'; rehEnd = uT.value + 100; tele(0, HALL.z + 10.5, 0); feed('', '나한테만 보이는 미리 보기야'); }
function endReh() { shift = 0; prevLeft = null; lastTen = -1; called = false; showEnd = 0; rockets.length = 0; $('ten').hidden = true; $('reh').textContent = '카운트다운 미리 보기'; }

/* ---------- 눈싸움, 풍등 ---------- */
const balls = [], bgeo = new THREE.SphereGeometry(.17, 10, 8), bmat = new THREE.MeshStandardMaterial({ color: '#fff' });
function throwBall(o, yaw) { const m = new THREE.Mesh(bgeo, bmat); scene.add(m); act(o, 'throw', .4); balls.push({ o, m, x: o.x + Math.sin(yaw) * .7, y: o.y + 1, z: o.z + Math.cos(yaw) * .7, vx: Math.sin(yaw) * 17 + o.vx * .5, vy: 4.6, vz: Math.cos(yaw) * 17 + o.vz * .5, t: 0 }); }
const white = C('#dfe6ff'), puff = (x, y, z) => { for (let i = 0; i < 16; i++) spark(x, y, z, rnd(-3, 3), rnd(0, 4), rnd(-3, 3), white, rnd(.3, .6), 9); };
function ballStep(dt) { for (let i = balls.length; i--;) { const b = balls[i]; b.t += dt; b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.m.position.set(b.x, b.y, b.z); const h = ducks.find(d => d !== b.o && Math.hypot(d.x - b.x, d.z - b.z) < .75 && b.y > d.y - .1 && b.y < d.y + 1.6); if (h || b.y < terra(b.x, b.z) + .1 || b.t > 3 || SOL.some(s => s.on && b.y < s.y && b.y > s.b && hits(s, b.x, b.z, 0))) { puff(b.x, b.y, b.z); scene.remove(b.m); balls.splice(i, 1); if (h) { h.sv -= 3; snd.puff(); if (h === me) { me.kx = b.vx * .35; me.kz = b.vz * .35; say(me, pick(['앗 차가!', '으악!', '꽥!']), 2); snd.quack(); } } } } }
const wishes = []; function wish(o, s) { const m = new THREE.Mesh(MODEL.lamp, lampMat); m.scale.setScalar(1.5); scene.add(m); const e = el('div', 'wish', s); $('tags').append(e); wishes.push({ m, e, x: o.x, y: o.y + 2, z: o.z, t: 0, p: rnd(0, 6) }); if (wishes.length > 24) dropWish(0); } function dropWish(i) { const w = wishes[i]; scene.remove(w.m); w.e.remove(); wishes.splice(i, 1); }

/* ---------- 점프맵 진행 ---------- */
let run = null; function tele(x, z, y = 0) { me.x = x; me.z = z; me.y = y; me.vx = me.vy = me.vz = 0; me.floor = null; me.air = false; me.kx = me.kz = 0; sendPos(true); }
const fmt = t => (t / 60 | 0 ? (t / 60 | 0) + '분 ' : '') + (t % 60).toFixed(1) + '초';
function obby() {
  const f = me.floor; if (f?.k === 's') run = { t: 0, cp: f, on: false }; else if (run) {
    if (!run.on && (me.air || f)) run.on = true; if (f?.k === 'c' && f.i > run.cp.i) { run.cp = f; snd.win(); feed('', '여기까지 저장!'); }
    if (f?.k === 'f') { const t = run.t; run = null; if (!me.best || t < me.best) { me.best = +t.toFixed(1); keep.set('best', me.best); } say(me, '완주! ' + fmt(t), 6); act(me, 'dance', 4); feed(me.n, '점프맵 완주 ' + fmt(t)); Net.send('t', { v: +t.toFixed(1), best: me.best }, true); Rec.add('obby', +t.toFixed(1)); snd.win(); for (let i = 0; i < 4; i++)later(i * .3, () => burst(me.x + rnd(-5, 5), me.y + 6, me.z + rnd(-5, 5), 110)); }
    else if (me.y < .3 && !me.air) { if (run.cp.k === 's') run = null; else { tele(run.cp.x, run.cp.z, run.cp.y); say(me, '다시!', 1.5); } }
  }
}

/* ---------- 친구 ---------- */
const num = (v, a = -90, b = 90) => Number.isFinite(+v) ? clamp(+v, a, b) : 0, tidy = (s, n) => String(s ?? '').replace(/[\p{C}\u200b-\u200f\u2028-\u202e]/gu, '').trim().slice(0, n), r2 = v => Math.round(v * 100) / 100;
let lastSend = 0, sig = ''; const posMsg = () => ({ n: me.n, c: me.col, x: r2(me.x), y: r2(me.y), z: r2(me.z), u: r2(me.vx), w: r2(me.vz), j: r2(me.air ? me.vy : 0), r: r2(me.yaw), v: me.lie ? 1 : me.sled ? 2 : me.ring ? 3 : 0, m: me.team | 0 });
function sendPos(force) { if (!me.on || !Net.live) return; const t = performance.now(), s = [Math.round(me.vx / 2), Math.round(me.vz / 2), me.lie | 0, me.team | 0].join(), gap = t - lastSend, v = Math.hypot(me.vx, me.vz), mv = v > .5; if (!force && (v && v < 1.6 || me.ring && gap < 20000)) return; if ((force || s !== sig && gap > 200 || mv && gap > 900 || gap > 20000) && Net.send('p', posMsg(), force)) { sig = s; lastSend = t; } }
Net.crowd = () => { const t = Date.now(); let b = 1; for (const o of friends.values()) if (t - o.seen < 4000) b++; return [friends.size + 1, b]; };
const full = () => ({ ...posMsg(), k: me.wins, best: me.best, s: strikes, ...Play.hello() });
Net.onmsg = p => {
  if (!me.on) return; if (p.t === 'bye') { const o = friends.get(p.i); if (o) { feed(o.n, '나갔어'); rm(p.i); } return; }
  let o = friends.get(p.i);
  if ('x' in p) { if (!o) { if (friends.size >= 40) return; o = mk(tidy(p.n, 8) || '오리', Object.hasOwn(TOWEL, p.c) ? p.c : '분홍', num(p.x), num(p.z)); o.y = num(p.y); friends.set(p.i, o); feed(o.n, '들어왔어!'); people(); }
    o.seen = Date.now(); const x = num(p.x), y = num(p.y), z = num(p.z); o.vx = num(p.u, -20, 20); o.vz = num(p.w, -20, 20); o.lie = p.v === 1; o.sled = p.v === 2; o.ring = p.v === 3; o.team = p.m === 1 || p.m === 2 ? p.m : 0; if (!o.vx && !o.vz) o.yaw = num(p.r, -99, 99); if (Math.hypot(x - o.x, z - o.z) > 5) { o.x = x; o.y = y; o.z = z; o.ex = o.ez = 0; } else { o.ex = x - o.x; o.ez = z - o.z; } if (Math.abs(y - o.y) > .7) o.y = y; if (+p.j) { o.vy = num(p.j, -20, 12); o.air = true; } }
  if (p.t === 'h' && !replying) { replying = true; later(rnd(.1, .6 + friends.size * .35), () => { replying = false; Net.send('s', full(), true); }); } if (!o) return; o.seen = Date.now();
  if (p.t === 's' || p.t === 'h') { o.wins = num(p.k, 0, 999) | 0; o.best = num(p.best, 0, 9999); if (real() >= TARGET && num(p.s, 0, 33) > strikes) { strikes = num(p.s, 0, 33) | 0; keep.set(SK, strikes); } people(); }
  else if (p.t === 'b') { act(o, 'throw', .7); if (!shift) ring(o.n, num(p.c, 1, 8) | 0, num(p.s, 0, 33) | 0); } else if (p.t === 'e') emote(o, p.k); else if (p.t === 'c') { const s = tidy(p.s, 40); if (s && (o.ct || 0) < uT.value) { o.ct = uT.value + .4; say(o, s, 7); feed(o.n, s); } } else if (p.t === 'w') { const s = tidy(p.s, 40); if (s && (o.wt || 0) < uT.value) { o.wt = uT.value + 2; wish(o, s); } } else if (p.t === 'n') { if ((o.nt || 0) < uT.value) { o.nt = uT.value + .25; throwBall(o, num(p.r, -99, 99)); } } else if (p.t === 'f') { if ((o.ft || 0) < uT.value) { o.ft = uT.value + .5; launch(o.x, o.z, num(p.h, 12, 30)); } }
  else if (p.t === 'a') { if (p.w) { o.wins = num(p.w, 0, 999) | 0; feed(o.n, '색깔 발판에서 살아남았어!'); act(o, 'dance', 4); } people(); } else if (p.t === 't') { o.best = num(p.best, 0, 9999); feed(o.n, '점프맵 완주 ' + fmt(num(p.v, 0, 9999))); act(o, 'dance', 4); people(); }
  Play.msg(o, p);
};
let replying = false, hello = false; Net.onstate = ok => { if (!me.on) return; if (ok) { if (hello) later(rnd(0, 3), () => Net.send('h', full(), true)); else Net.send('h', full(), true); hello = true; } people(ok); };
function emote(o, k) { if (!['dance', 'bow', 'eat'].includes(k)) return; act(o, k, k === 'bow' ? 2.6 : 3.2); if (k === 'bow') say(o, '새해 복 많이 받아!', 3.5); if (k === 'eat') say(o, '냠냠, 한 살 더!', 3.5); if (o === me) Net.send('e', { k }); }
function people() { const b = $('who'); b.textContent = !Net.can ? '혼자 둘러보는 중' : !Net.live ? '연결하는 중…' : friends.size ? (friends.size + 1) + '명 같이 있어' : '아직 나 혼자'; $('here').textContent = [...ducks].map(o => o.n).join(', '); }
function feed(n, s) { const p = el('p'); if (n) p.append(el('b', '', n)); p.append(s); const F = $('feed'); F.append(p); while (F.children.length > 5) F.firstChild.remove(); setTimeout(() => p.remove(), 9000); }

/* ---------- 조작 ---------- */
const keys = {}, joy = { x: 0, y: 0 }; let camYaw = 0, pitch = .3, dist = 11, jumpQ = 0; const typing = () => /INPUT/.test(document.activeElement?.tagName);
addEventListener('keydown', e => { if (typing() || e.ctrlKey || e.metaKey) return; if (e.code === 'Space' && me.on) { e.preventDefault(); if (!e.repeat) jumpQ = uT.value + .14; document.activeElement?.blur?.(); } if (e.code === 'Enter' && me.on && document.activeElement === document.body) { e.preventDefault(); ask('chat'); } if (e.code === 'KeyF' && me.on && !e.repeat) snow(); keys[e.code] = 1; }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const drag = new Map(); $('cv').addEventListener('pointerdown', e => { drag.set(e.pointerId, [e.clientX, e.clientY]); try { $('cv').setPointerCapture(e.pointerId); } catch { } document.activeElement?.blur?.(); });
$('cv').addEventListener('pointermove', e => { const p = drag.get(e.pointerId); if (!p) return; if (drag.size === 2) { const q = [...drag.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(e.clientX - q[0], e.clientY - q[1]); dist = clamp(dist * a / Math.max(b, 1), 5, 26); } else { camYaw -= (e.clientX - p[0]) * .0065; pitch = clamp(pitch + (e.clientY - p[1]) * .005, -.12, 1.25); } drag.set(e.pointerId, [e.clientX, e.clientY]); });
for (const k of ['pointerup', 'pointercancel']) $('cv').addEventListener(k, e => drag.delete(e.pointerId)); $('cv').addEventListener('wheel', e => { dist = clamp(dist * (1 + e.deltaY * .001), 5, 26); }, { passive: true });
{ const S = $('stick'), k = S.firstElementChild; let id = null; const mvv = e => { const b = S.getBoundingClientRect(); let x = (e.clientX - b.left - 58) / 46, y = (e.clientY - b.top - 58) / 46; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; k.style.transform = `translate(${joy.x * 36}px,${joy.y * 36}px)`; }; S.addEventListener('pointerdown', e => { id = e.pointerId; S.setPointerCapture(id); mvv(e); }); S.addEventListener('pointermove', e => { if (e.pointerId === id) mvv(e); }); const end = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; k.style.transform = ''; }; S.addEventListener('pointerup', end); S.addEventListener('pointercancel', end); }
$('jump').addEventListener('pointerdown', () => { jumpQ = uT.value + .14; }); $('jump').addEventListener('click', e => { if (!e.detail) jumpQ = uT.value + .14; });
function control(dt) { if (Play.lock()) { if (jumpQ > uT.value) { jumpQ = 0; Play.pull(); } return; } let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y; const l = Math.hypot(x, y); if (me.lie) { if (l < .2 && jumpQ < uT.value) { me.vx = me.vz = 0; return; } me.lie = 0; sendPos(true); } if (l > 1) { x /= l; y /= l; } const s = Math.sin(camYaw), c = Math.cos(camYaw), k = Math.min(1, dt * (me.air ? 7 : 14)); me.vx += ((x * c + y * s) * (me.isIt ? SPEED * 1.12 : SPEED) + (me.kx || 0) - me.vx) * k; me.vz += ((y * c - x * s) * (me.isIt ? SPEED * 1.12 : SPEED) + (me.kz || 0) - me.vz) * k; me.kx = (me.kx || 0) * Math.exp(-dt * 6); me.kz = (me.kz || 0) * Math.exp(-dt * 6); if (l < .05 && Math.hypot(me.vx, me.vz) < .25) me.vx = me.vz = 0; if (!me.air) me.gt = uT.value; if (jumpQ > uT.value && uT.value - (me.gt || 0) < .1) { jumpQ = 0; me.gt = -9; me.vy = JUMP; me.air = true; me.floor = null; me.sv += 1.6; snd.jump(); if (Net.room4()) sendPos(true); } }
let snowAt = 0, fwAt = 0; function snow() { if (uT.value < snowAt) return; snowAt = uT.value + .45; let y = me.yaw, b = 14; for (const o of friends.values()) { const d = Math.hypot(o.x - me.x, o.z - me.z), a = Math.atan2(o.x - me.x, o.z - me.z); if (d < b && Math.abs(Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw))) < .6) { b = d; y = a; } } me.yaw = y; throwBall(me, y); Net.send('n', { r: r2(y) }); }
function firework() { if (uT.value < fwAt) return; fwAt = uT.value + .9; const h = Math.round(rnd(14, 24)); launch(me.x, me.z, h); Net.send('f', { h }); }
let askK = null, chatAt = 0; function ask(k) { askK = k; $('aq').textContent = k === 'chat' ? '모두에게 한마디' : '풍등에 적을 새해 소원'; $('ai').value = ''; $('ask').hidden = false; $('ai').focus(); } $('ax').onclick = () => { $('ask').hidden = true; };
$('ask').addEventListener('submit', e => { e.preventDefault(); const s = tidy($('ai').value, 40); $('ask').hidden = true; $('ai').blur(); if (!s || uT.value < chatAt) return; chatAt = uT.value + .5; if (askK === 'chat') { say(me, s, 7); feed(me.n, s); Net.send('c', { s }, true); } else { wish(me, s); Net.send('w', { s }, true); } }); addEventListener('keydown', e => { if (e.key === 'Escape') { $('ask').hidden = $('pop').hidden = $('where').hidden = true; } });
const btn = (s, f, c) => { const b = el('button', c, s); b.onclick = () => { f(); b.blur(); }; return b; }; let actKey = '';
function acts() { const L = [], only = Play.acts(L); if (!only) { if (near(BELL, 9)) L.push(['종 치기', strikeBell, 'go']); if (near(POT, 4)) L.push(['떡국 먹기', () => emote(me, 'eat'), 'go']); if (run) L.push(['점프맵 그만하기', () => { run = null; tele(23, 14); }]); L.push(['놀러 가기', () => { $('where').hidden = false; }, 'main'], ['눈 던지기', snow], ['세배하기', () => emote(me, 'bow')], ['춤추기', () => emote(me, 'dance')], ['폭죽', firework], ['소원 풍등', () => ask('wish')]); if (Net.can) L.push(['말하기', () => ask('chat')]); } const k = L.map(l => l[0]).join(); if (k !== actKey) { actKey = k; $('acts').replaceChildren(...L.map(l => btn(...l))); $('acts').scrollLeft = 0; } }

/* ---------- 매 프레임 ---------- */
const v3 = new THREE.Vector3(), place = (e, x, y, z, up = 0) => { v3.set(x, y, z).project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.3; e.style.visibility = ok ? '' : 'hidden'; if (ok) e.style.transform = `translate(${((v3.x + 1) * vw / 2).toFixed(1)}px,${((1 - v3.y) * vh / 2 - up).toFixed(1)}px) translate(-50%,-100%)`; };
const DAY = { t: C('#5a8fd0'), m: C('#ffb48a'), l: C('#ffe0a0'), f: C('#f0b8a8') }, NIGHT = { t: C('#0d0f36'), m: C('#3b2a6e'), l: C('#b0587f'), f: C('#4b3673') }; const look = new THREE.Vector3(0, 3, -6); const MOON = C('#c9c4ff'), GOLD = C('#ffd2a6'); let uiT = 0, slow = 0;
function step(dt) {
  uT.value += dt; const T = uT.value; for (let i = jobs.length; i--;) if (T > jobs[i][0]) jobs.splice(i, 1)[0][1]();
  const mt = real() / 1000 % 3600; for (const p of pads) if (p.ax) { const o = Math.sin(mt * 1.1 + p.i) * p.am, x = p.x0 + (p.ax === 'x' ? o : 0), z = p.z0 + (p.ax === 'z' ? o : 0); p.dx = x - p.x; p.dz = z - p.z; p.x = p.g.position.x = x; p.z = p.g.position.z = z; }
  const a = arena(dt); Play.step(dt); if (me.on) { control(dt); body(me, dt); obby(); if (run?.on) run.t += dt; sendPos(); }
  for (const [id, o] of friends) { if (Date.now() - o.seen > 75000) { rm(id); continue; } const k = Math.min(1, dt * 7); o.x += o.ex * k; o.z += o.ez * k; o.ex *= 1 - k; o.ez *= 1 - k; body(o, dt); } for (const o of ducks) pose(o, dt);
  ballStep(dt); for (let i = wishes.length; i--;) { const w = wishes[i]; w.t += dt; w.y += dt * (1 + w.t * .06); w.x += Math.sin(w.t * .6 + w.p) * dt * .5; w.z -= dt * .5; w.m.position.set(w.x, w.y, w.z); if (w.t > 24) dropWish(i); }
  bellT += dt; if (bell) { const b = bellT; logM.position.z = HALL.z + 3.7 + (b < .45 ? Math.sin(b / .45 * PI / 2) * .8 : b < .62 ? .8 - (b - .45) / .17 * 1.72 : -.92 * Math.exp(-(b - .62) * 2.5) * Math.cos((b - .62) * 3)); if (b >= .62 && !struck) hitBell(); if (again && b > .95) { again = false; bellT = 0; struck = 0; } bell.rotation.x = b > .62 && b < 9 ? Math.sin((b - .62) * 5) * .07 * Math.exp(-(b - .62) * .8) : 0; } for (const r of rings) { r.t += dt; r.visible = r.t < 2; r.scale.setScalar(1.5 + r.t * 13); r.material.opacity = Math.max(0, .6 - r.t * .3); }
  clock(); if (tenEnd && T > tenEnd) { $('ten').hidden = true; tenEnd = 0; } if (T < showEnd && T > nextFw) { nextFw = T + rnd(.25, .8); launch(rnd(-42, 42), rnd(-64, -32), rnd(16, 36)); } else if (past() && !shift && T > nextFw) { nextFw = T + rnd(5, 9); launch(rnd(-42, 42), rnd(-64, -36), rnd(18, 32)); } if (shift && T > rehEnd) endReh();
  dawn += ((past() && count() >= 33 && T > dawnAt ? 1 : 0) - dawn) * Math.min(1, dt * .22); SKY.uSun.value = dawn; SKY.uTop.value.lerpColors(NIGHT.t, DAY.t, dawn); SKY.uMid.value.lerpColors(NIGHT.m, DAY.m, dawn); SKY.uLow.value.lerpColors(NIGHT.l, DAY.l, dawn); scene.fog.color.lerpColors(NIGHT.f, DAY.f, dawn); hemi.intensity = .5 + dawn * .5; sun.intensity = .8 + dawn * 1.2; sun.color.lerpColors(MOON, GOLD, dawn); uNight.value = .22 * (1 - dawn);
  particles(dt); uiT -= dt; if (uiT < 0 && me.on) { uiT = .15; acts(); const c = $('call'), arenaOn = inArena(me) || me.x < -25 && Math.abs(me.z - AZ) < 8; if (run?.on) { c.replaceChildren('떡 점프맵', el('b', '', fmt(run.t))); c.hidden = false; } else if (arenaOn) { const show = a.ph === 'show' || a.ph === 'gone', t = a.ph === 'wait' ? '다음 판까지' : a.ph === 'end' ? '이번 판 끝!' : a.ph === 'rest' ? '다음 색은…' : (a.r + 1) + '번째 / 8, 이 색으로!', b = el('b', '', a.ph === 'wait' ? Math.ceil(a.left) + '초' : show ? COLR[target][0] + (a.ph === 'show' ? ' ' + Math.ceil(a.left) : '') : '준비'); c.style.boxShadow = show ? 'inset 0 -10px 0 ' + COLR[target][1] : ''; c.replaceChildren(t, b); c.hidden = false; } else { const q = Play.call(); c.hidden = !q; if (q) { c.style.boxShadow = q[2] ? 'inset 0 -8px 0 ' + q[2] : ''; c.replaceChildren(q[0], el('b', '', q[1])); } } if (run?.on) c.style.boxShadow = ''; }
}
function view(dt) { const k = Math.min(1, dt * 9); if (uT.value < wideT && !drag.size) { const q = Math.min(1, dt * 2.5); dist += (20 - dist) * q; pitch += (-.1 - pitch) * q; camYaw = lerpA(camYaw, 0, q); } if (!me.on) { const a = Math.sin(uT.value * .12) * .35; cam.position.set(Math.sin(a) * 25, 7.5, HALL.z + 6 + Math.cos(a) * 24); cam.lookAt(0, vw < vh ? 1.5 : 3, HALL.z + 5); sun.target.position.set(0, 0, -8); } else { look.lerp(v3.set(me.x, me.y + 1.5, me.z), k); const d = dist * (vw < vh ? 1.12 : 1), c = Math.cos(pitch); cam.position.set(look.x + Math.sin(camYaw) * d * c, Math.max(.5, look.y + Math.sin(pitch) * d), look.z + Math.cos(camYaw) * d * c); cam.position.y = Math.max(cam.position.y, terra(cam.position.x, cam.position.z) + .7); cam.lookAt(look.x, look.y + .5, look.z); sun.target.position.set(me.x, me.y, me.z); } sun.position.copy(sun.target.position).add(v3.set(18, 34, 24)); cam.updateMatrixWorld(); }
let last = 0; function frame(ms) { requestAnimationFrame(frame); let dt = (ms - last) / 1000; last = ms; if (!(dt > 0)) return; if (dt < .3) { slow = slow * .97 + dt * .03; if (slow > .034 && ratio > 1 && ms > 5000) { ratio = Math.max(1, ratio - .35); slow = 0; size(); } } dt = Math.min(dt, .5); while (dt > 0) { const s = Math.min(dt, 1 / 30); step(s); view(s); dt -= s; } draw(); }
function draw() { for (const o of ducks) { const w = me.on || o !== me; o.tag.hidden = !w; if (!w) { o.bub.hidden = true; continue; } place(o.tag, o.x, o.y + 2.05, o.z); if (!o.bub.hidden) place(o.bub, o.x, o.y + 2.05, o.z, 26); } for (const w of wishes) place(w.e, w.x, w.y + 1, w.z); R.render(scene, cam); }

/* ---------- 시작 ---------- */
const saved = keep.get('me') || {}; let tc = Object.hasOwn(TOWEL, saved.c) ? saved.c : pick(Object.keys(TOWEL)); $('nick').value = tidy(saved.n, 8); const tow = k => { tc = me.col = k; me.m.towel(k);[...$('cols').children].forEach(b => b.setAttribute('aria-pressed', b.title === k)); };
$('cols').append(...Object.keys(TOWEL).map(k => { const b = el('button'); b.type = 'button'; b.title = k; b.setAttribute('aria-label', k); b.style.background = towelCss(k); b.onclick = () => tow(k); return b; })); tow(tc);
if (matchMedia('(pointer:coarse)').matches) $('how').textContent = '왼쪽 동그라미로 움직이고, 화면을 끌면 둘러볼 수 있어'; if (Net.room) $('jp').textContent = '친구가 만든 우리끼리 방이야. 같이 카운트다운하자!'; if (!Net.can) $('jp').textContent = '미리 보기라서 혼자 둘러볼 수 있어. 친구 접속은 정식 주소에서 돼.';
$('join').addEventListener('submit', async e => {
  e.preventDefault(); const n = tidy($('nick').value, 8), g = $('go'); if (!n) { $('oops').textContent = '별명을 적어줘!'; $('oops').hidden = false; return $('nick').focus(); } $('oops').hidden = true; me.n = me.tag.textContent = n; keep.set('me', { n, c: tc }); snd.start(); snd.vol(mute ? 0 : 1); $('nick').blur(); g.disabled = true; me.on = true; document.body.classList.add('on'); look.set(me.x, 1.5, me.z); $('inv').hidden = !Net.can; $('lk').hidden = !Net.can; people(); feed('', '아래 놀러 가기를 누르면 사우나랑 게임으로 갈 수 있어');
  if (Net.can) join();
}); async function spill() { if (Net.room || friends.size < 10 || Net.no >= 9) return; Net.send('bye', {}, true); for (const id of [...friends.keys()]) rm(id); Net.no++; feed('', '광장이 꽉 차서 ' + Net.no + '번 광장으로 왔어'); history.replaceState(null, '', '#p-' + Net.no); join(); } let tries = 0; async function join() { try { await Net.join(); tries = 0; setTimeout(spill, 2800); } catch { people(); if (++tries < 6) { feed('', '연결이 안 돼서 다시 해보는 중…'); setTimeout(join, 3000 * tries); } else feed('', '지금은 연결이 안 돼. 새로고침해줘!'); } }
$('who').onclick = $('inv').onclick = () => { $('pop').hidden = false; $('link').value = Net.can ? Net.link() : ''; people(); Rec.load(); }; $('px').onclick = () => { $('pop').hidden = true; }; $('priv').onclick = () => Net.newRoom(); $('priv').hidden = !!Net.room;
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('link').value); $('copy').textContent = '복사됐어!'; } catch { $('link').select(); $('copy').textContent = '길게 눌러 복사해줘'; } setTimeout(() => $('copy').textContent = '링크 복사', 2000); };
$('snd').onclick = () => { mute = !mute; snd.vol(mute ? 0 : 1); $('snd').textContent = mute ? '소리 켜기' : '소리 끄기'; $('snd').setAttribute('aria-pressed', !mute); }; $('reh').onclick = () => { rehearse(); $('reh').blur(); }; addEventListener('pagehide', () => Net.send('bye', {}, true));
if (real() < TARGET) { strikes = 0; keep.set(SK, 0); } Net.clock().then(o => { off = o; prevLeft = null; });
models().then(() => { Play.build(); $('go').disabled = false; $('go').textContent = '입장'; requestAnimationFrame(frame); }).catch(e => { console.error(e); $('oops').hidden = false; $('oops').textContent = '광장을 못 불러왔어. 새로고침해줘!'; });
