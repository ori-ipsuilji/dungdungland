// 오리 모델과 몸짓. 앞은 +z, 바닥은 y=0
'use strict';
// 수건: [무늬, 색1, 색2, 색3]. 무늬 0 단색 1 줄 2 체크 3 물방울 4 무지개 5 끝줄 6 얼룩 7 수박 8 별
const TOWEL = { 때수건: [5, '#36a85c', '#1d6b3a', '#f4fff0'], 목욕탕: [5, '#ffffff', '#e8432f', '#2f8fd8'], 줄무늬: [1, '#ffffff', '#3d9be0'], 체크: [2, '#fff3d6', '#f0604a'], 딸기우유: [3, '#ffc4d4', '#ffffff'], 무지개: [4, '#ffffff'], 꿀벌: [1, '#ffcf33', '#3a2c22'], 젖소: [6, '#ffffff', '#2f2a2a'], 수박: [7, '#f2536a', '#ffffff', '#2f9a52'], 밤하늘: [8, '#2b3a86', '#ffe88a'], 분홍: [0, '#ff8fae'], 흰색: [0, '#ffffff'], 초록: [0, '#4bb878'], 노랑: [0, '#ffcf33'], 하늘: [0, '#5fbdf0'] };
const COL = Object.fromEntries(Object.entries(TOWEL).map(([k, v]) => [k, v[1]]));
const towelCss = k => { const [p, a, b, c] = TOWEL[k]; return [a, `repeating-linear-gradient(90deg,${a} 0 6px,${b} 6px 12px)`, `repeating-linear-gradient(90deg,${b}99 0 6px,#0000 6px 12px),repeating-linear-gradient(0deg,${b}99 0 6px,${a} 6px 12px)`, `radial-gradient(circle at 50% 50%,${b} 3px,#0000 3.6px) 0 0/11px 11px,${a}`, 'linear-gradient(90deg,#ff7a7a,#ffc25c,#fff07a,#7fe08a,#6fc0ff,#c08cff)', `linear-gradient(90deg,${a} 18%,${b} 18% 28%,${a} 28% 34%,${c} 34% 40%,${a} 40% 60%,${c} 60% 66%,${a} 66% 72%,${b} 72% 82%,${a} 82%)`, `radial-gradient(ellipse at 28% 32%,${b} 7px,#0000 8px),radial-gradient(ellipse at 74% 66%,${b} 9px,#0000 10px),${a}`, `radial-gradient(circle,${a} 48%,${b} 50% 58%,${c} 60%)`, `radial-gradient(circle at 30% 35%,${b} 2px,#0000 2.6px),radial-gradient(circle at 68% 28%,${b} 1.4px,#0000 2px),radial-gradient(circle at 60% 70%,${b} 2.2px,#0000 2.8px),${a}`][p]; };
const DuckKit = () => {
  const merge = L => { const p = [], n = [], c = [], q = new THREE.Color(); for (const [g0, col, f] of L) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; q.set(col); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); const k = f ? f(P.getX(i), P.getY(i), P.getZ(i)) : 1; c.push(q.r * k, q.g * (k > 1 ? 1 : k ** 1.25), q.b * k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const ball = (x, y, z, a, b, d, n = 18, f) => { const g = new THREE.SphereGeometry(1, n, Math.ceil(n * .7)), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let v = [P.getX(i) * a, P.getY(i) * b, P.getZ(i) * d]; if (f) v = f(...v); P.setXYZ(i, v[0] + x, v[1] + y, v[2] + z); } g.computeVertexNormals(); return g; };
  const shade = (x, y) => .8 + .24 * clamp(y / .8, 0, 1);
  const body = c => merge([[ball(0, .46, -.02, .47, .41, .56, 28, (x, y, z) => { const t = Math.max(0, -z - .12); return [x * (1 - t * .75), y + t * t * 1.9 + (z > 0 ? z * .08 : 0), z * (z < 0 ? 1.1 : 1)]; }), c, shade], ...[-.05, .05].map(x => [ball(x, .92, -.62, .05, .05, .11, 8), c])]);
  const wing = c => { const L = [[ball(.03, -.05, -.1, .075, .2, .31, 14, (x, y, z) => [x, y - Math.max(0, -z) * .15, z]), c, () => .95]]; for (let i = 0; i < 3; i++) L.push([ball(.045, -.02 - i * .075, -.3 + i * .05, .05, .07, .15, 10), c, () => .88]); return merge(L); };
  const head = (c, bk) => merge([[ball(0, .22, .04, .37, .345, .355, 26), c, (x, y) => .93 + .1 * y], ...[[-.05, .1], [.04, .13], [0, .06]].map(([x, h]) => [ball(x, .57 + h * .3, -.06, .035, h, .035, 8), c]), [ball(0, .185, .43, .165, .05, .16, 16, (x, y, z) => [x * (1 + z * 1.2), y + Math.abs(x) * .16 - z * .05, z]), bk], [ball(0, .125, .4, .125, .035, .12, 14), bk, () => .78]]);
  const eyes = merge([-.17, .17].flatMap(x => [[ball(x, 0, .325, .052, .064, .035, 12), '#1a2422'], [ball(x + .016, .024, .357, .017, .019, .01, 8), '#ffffff', () => 1.6], [ball(x - .014, -.02, .357, .009, .01, .008, 6), '#ffffff', () => 1.3]]));
  const cheek = merge([-.255, .255].map(x => [ball(x, .13, .27, .07, .045, .035, 10), '#ffffff']));
  const foot = c => merge([[ball(0, -.12, 0, .035, .12, .035, 8), c], ...[-.07, 0, .07].map(x => [ball(x, -.22, .08 - Math.abs(x) * .3, .042, .025, .12, 8), c])]);
  const slab = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d, 6, 3, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let a = P.getX(i), b = P.getY(i), c = P.getZ(i); const e = Math.max(Math.abs(a) / w, Math.abs(c) / d) * 2; b -= (a / w) ** 2 * .12 + (c / d) ** 2 * .08; P.setXYZ(i, a + x, b * (1) + y - (e > .9 ? .006 : 0), c + z); } g.computeVertexNormals(); return g; };
  const towel = merge([[slab(.42, .075, .34, 0, .6, .03), '#fff'], [slab(.4, .07, .31, 0, .665, .02), '#fff', () => .95], [slab(.05, .155, .35, .11, .628, .03), '#d8e6e2', () => .82]]);
  const sheep = (() => { const L = []; const b = new THREE.TorusGeometry(.33, .075, 10, 30); b.scale(1.04, 1, 1.4); b.rotateX(PI / 2 - .12); b.translate(0, .4, .02); L.push([b, '#fff']); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i * .62, r = .15 - i * .0088; L.push([ball(s * (.4 + i * .003), .37 + Math.sin(a) * r, .02 + Math.cos(a) * r, .065, .05, .05, 8), '#fff', () => i % 2 ? 1 : .88]); } return merge(L); })();
  const foam = merge(Array.from({ length: 20 }, () => { const a = rnd(0, 6.28), e = rnd(-.1, 1.4), r = rnd(.08, .17); return [ball(Math.cos(a) * Math.cos(e) * .47, .5 + Math.sin(e) * .4, Math.sin(a) * Math.cos(e) * .52, r, r, r, 8), '#fff']; }));
  const cap = merge([[ball(0, .5, .0, .3, .13, .3, 16), '#d93a2b'], [ball(0, .47, .26, .2, .025, .16, 12), '#b92c1f']]);
  const items = { milk: merge([[new THREE.CylinderGeometry(.09, .11, .24, 14), '#ffe267'], [new THREE.CylinderGeometry(.06, .09, .06, 14).translate(0, .15, 0), '#ffe267'], [new THREE.CylinderGeometry(.075, .075, .03, 14).translate(0, .19, 0), '#4bab6e'], [new THREE.CylinderGeometry(.012, .012, .2, 6).translate(.02, .28, 0), '#fff']]), sik: merge([[new THREE.CylinderGeometry(.1, .1, .3, 14), '#ead0a4'], [new THREE.CylinderGeometry(.104, .104, .13, 14), '#d93a2b'], [new THREE.CylinderGeometry(.05, .05, .06, 12).translate(0, .18, 0), '#fff']]), ice: merge([[ball(0, .12, 0, .13, .12, .13, 12), '#ffb3c6'], [ball(.02, .25, 0, .1, .09, .1, 12), '#fff6df'], [new THREE.ConeGeometry(.1, .28, 12).rotateX(PI).translate(0, -.06, 0), '#d79c5b']]), egg: merge([[ball(0, 0, 0, .1, .13, .1, 14), '#b0733f']]), book: merge([[new THREE.BoxGeometry(.36, .26, .03).translate(-.0, 0, 0), '#5fbdf0'], [new THREE.BoxGeometry(.33, .23, .04), '#fff']]), fan: merge([[new THREE.CylinderGeometry(.2, .2, .025, 20).rotateX(PI / 2).translate(0, .22, 0), '#ff8a5c'], [new THREE.CylinderGeometry(.02, .02, .28, 8), '#8f5732']]) };
  const rim = m => { m.onBeforeCompile = s => { s.uniforms.uAmb = uAmb; s.uniforms.uNight = uNight; s.fragmentShader = 'uniform vec3 uAmb;uniform float uNight;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb+=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.)*.34*uAmb*vec3(1.,.95,.82)+diffuseColor.rgb*vec3(.42,.25,.16)*uNight;\n#include <tonemapping_fragment>'); }; return m; };
  const skin = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 })), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12 }), shadowT = new THREE.MeshBasicMaterial({ color: '#0c3a40', transparent: true, opacity: .26, depthWrite: false });
  const clothMat = () => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), u = m.userData.u = { uP: { value: 0 }, u1: { value: new THREE.Color('#fff') }, u2: { value: new THREE.Color('#fff') }, u3: { value: new THREE.Color('#fff') } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uAmb, uNight }); s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = `varying vec3 vO;uniform float uP;uniform vec3 u1,u2,u3,uAmb;uniform float uNight;
      vec3 pat(){vec2 q=vec2(vO.x,vO.z+vO.y);float s;vec3 c=u1;if(uP<.5)return c;
      if(uP<1.5)return mix(u1,u2,smoothstep(.45,.5,abs(fract(q.x*7.+.25)-.5)*2.));
      if(uP<2.5){float a=step(.5,fract(q.x*7.)),b=step(.5,fract(q.y*7.));return mix(u1,u2,(a+b)*.5);}
      if(uP<3.5){vec2 g=q*9.;g.x+=.5*step(1.,mod(g.y,2.));return mix(u2,u1,smoothstep(.24,.3,length(fract(g)-.5)));}
      if(uP<4.5)return .5+.5*cos(6.283*(q.x*1.7+vec3(0.,.33,.67)));
      if(uP<5.5){s=abs(q.x);c=mix(c,u2,step(.115,s)*step(s,.15));return mix(c,u3,step(.075,s)*step(s,.09));}
      if(uP<6.5){s=sin(q.x*15.+1.)+sin(q.y*17.)+sin((q.x+q.y)*12.+2.);return mix(u1,u2,smoothstep(.55,.7,s));}
      if(uP<7.5){s=abs(q.x);c=mix(c,vec3(.03,.02,.02),1.-smoothstep(.1,.14,length((fract(q*vec2(11.,9.))-.5)*vec2(1.3,.8)))*1.);c=mix(c,u2,step(.135,s));return mix(c,u3,step(.16,s));}
      vec2 g=q*10.,i=floor(g);s=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5);return mix(u2,u1,smoothstep(.08+.16*s,.13+.16*s,length(fract(g)-.5))*step(.35,s)+step(s,.35));}
      ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=pat();').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb+=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.)*.2*uAmb+diffuseColor.rgb*vec3(.42,.25,.16)*uNight;\n#include <tonemapping_fragment>');
    }; m.customProgramCacheKey = () => 'cloth'; return m;
  };
  const kinds = { duck: ['#ffd02e', '#ff8a24'], peng: ['#4a6078', '#ffb02e'] }, cache = {}, geo = k => cache[k] ||= { body: body(kinds[k][0]), head: head(...kinds[k]), wing: wing(kinds[k][0]), foot: foot(kinds[k][1]) };
  const cir = new THREE.CircleGeometry(.52, 24).rotateX(-PI / 2), belly = merge([[ball(0, .44, .1, .37, .34, .48, 20), '#fff'], [ball(-.11, 1.12, .2, .2, .22, .24, 16), '#fff'], [ball(.11, 1.12, .2, .2, .22, .24, 16), '#fff']]);
  return (kind = 'duck') => {
    const G = geo(kind), root = new THREE.Group(), tilt = new THREE.Group(), hp = new THREE.Group(), M = (g, m, p) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; p.add(o); return o; };
    const cloth = clothMat(), blush = new THREE.MeshBasicMaterial({ color: '#ff8f6a', transparent: true, opacity: .55 });
    root.add(tilt); tilt.add(hp); hp.position.set(0, .8, .18); M(G.body, skin, tilt); M(G.head, skin, hp); if (kind === 'peng') M(belly, skin, tilt);
    const ey = M(eyes, gloss, hp); ey.position.y = .29; M(cheek, blush, hp);
    const tw = M(towel, cloth, hp), sh = M(sheep, cloth, hp), cp = M(cap, skin, hp), fo = M(foam, gloss, tilt); sh.visible = fo.visible = cp.visible = false;
    const wl = new THREE.Group(), wr = new THREE.Group(); wr.position.set(.43, .58, .12); wl.position.set(-.43, .58, .12); M(G.wing, skin, wr); const w2 = M(G.wing, skin, wl); w2.scale.x = -1; w2.material = skin; tilt.add(wl, wr);
    const fl = M(G.foot, skin, tilt), fr = M(G.foot, skin, tilt); fl.position.set(-.17, .24, .02); fr.position.set(.17, .24, .02);
    const it = M(items.milk, gloss, tilt); it.position.set(.36, .52, .46); it.visible = false;
    const sd = new THREE.Mesh(cir, shadowT); sd.renderOrder = 1;
    const towel_ = k => { const T = TOWEL[k] || [0, k], u = cloth.userData.u; u.uP.value = T[0]; u.u1.value.set(T[1]); u.u2.value.set(T[2] || '#fff'); u.u3.value.set(T[3] || '#fff'); };
    return { towel: towel_, root, tilt, hp, ey, tw, sh, cp, fo, wl, wr, fl, fr, it, sd, cloth, blush, items };
  };
};
