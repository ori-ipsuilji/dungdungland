// 접속: 움직임과 놀이는 Supabase 실시간 방송, 기록은 서버 함수 ny_submit / ny_top 으로만 주고받는다. 키는 둥둥랜드와 같은 공개용 키.
// 주소에 #r-코드가 있으면 우리끼리 방, 없으면 모두의 광장.
'use strict';
const Net = (() => {
  const URL_ = 'https://qyzenaglkskbioaipkef.supabase.co', KEY = 'sb_publishable_ZlxYoZsqBD4MJq9w3-9W_Q_jxDWWmma';
  const code = n => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(n))].map(v => A[v % A.length]).join(''); };
  const hash = () => /^#r-([a-z0-9]{10})$/.exec(location.hash)?.[1] || null;
  const N = { can: !window.claude && /^https?:$/.test(location.protocol), id: code(10), room: hash(), no: +(/^#p-([2-9])$/.exec(location.hash)?.[1] || 1), live: false, onmsg() { }, onstate() { } };
  let sb, ch;
  const lib = () => window.supabase ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../vendor/supabase-2.80.0.js'; s.onload = ok; s.onerror = () => { s.remove(); no(Error('lib')); }; document.head.append(s); });
  N.join = async () => {
    await lib(); sb ||= window.supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    if (ch) { await sb.removeChannel(ch); ch = null; }
    ch = sb.channel('ny27:' + (N.room || 'plaza' + (N.no > 1 ? N.no : '')), { config: { broadcast: { self: false } } }).on('broadcast', { event: 'm' }, e => { const p = e.payload; if (p && typeof p === 'object' && typeof p.i === 'string' && p.i.length < 16 && p.i !== N.id) N.onmsg(p); });
    await new Promise((ok, no) => { const t = setTimeout(() => no(Error('timeout')), 12000); ch.subscribe(s => { N.live = s === 'SUBSCRIBED'; N.onstate(N.live); if (N.live) { clearTimeout(t); ok(); } }); });
  };
  let token = keep.get('token'); if (!/^[a-z0-9]{40}$/.test(token || '')) { token = code(40); keep.set('token', token); }
  N.rpc = async (f, a = {}) => { await lib(); sb ||= window.supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } }); const { data, error } = await sb.rpc(f, { p_room: N.room || 'plaza', p_token: token, ...a }); if (error) throw error; return data; };
  // 무료 요금제는 보낸 것과 받은 것을 합쳐 초당 100개까지. 한 번 보내면 방 인원만큼 세므로 사람이 많을수록 덜 보낸다.
  // must가 없으면 여유가 없을 때 버린다(내 화면에는 그대로 보인다). 보냈으면 true.
  let bank = 4, at = 0; N.crowd = () => [1, 1]; N.sent = 0;
  N.room4 = () => { const t = performance.now(), [n, busy] = N.crowd(); bank = Math.min(4, bank + (t - at) / 1000 * Math.min(3, 55 / (n * busy))); at = t; return bank >= 1; };
  N.send = (t, d, must) => { if (!N.live || !N.room4() && !must) return false; bank = Math.max(-5, bank - 1); N.sent++; ch.send({ type: 'broadcast', event: 'm', payload: { ...d, t, i: N.id } }); return true; };
  N.link = () => location.origin + location.pathname + (N.room ? '#r-' + N.room : N.no > 1 ? '#p-' + N.no : '');
  N.newRoom = () => { location.hash = '#r-' + code(10); location.reload(); };
  addEventListener('hashchange', () => { if (hash() !== N.room) location.reload(); });
  // 폰 시계가 틀렸을 때를 위한 보정. 서버 Date는 초 단위라 여러 번 재서 1.5초 넘게 다를 때만 쓴다.
  N.clock = async () => { if (!N.can) return 0; const L = []; for (let i = 0; i < 4; i++) { try { const a = Date.now(), r = await fetch('models.json?t=' + a, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), d = Date.parse(r.headers.get('date')); if (d && !(+r.headers.get('age') > 0) && b - a < 1500) L.push(d + 500 - (a + b) / 2); } catch { } await new Promise(r => setTimeout(r, 330)); } if (!L.length) return 0; const o = L.reduce((x, y) => x + y) / L.length; return Math.abs(o) > 1500 ? o : 0; };
  return N;
})();
