// 모두의 탕(everyone01~)은 누구나 들어오고 꽉 차면 다음 탕으로 넘어간다. 우리끼리 탕은 주소 끝 #t-코드를 아는 사람만 들어온다.
// 아래 키는 누구나 봐도 되는 공개용 키다. 표는 서버에서 닫혀 있고 정해진 함수(dd_*)만 부를 수 있다.
'use strict';
const Net = (() => {
  const URL_ = 'https://qyzenaglkskbioaipkef.supabase.co', KEY = 'sb_publishable_ZlxYoZsqBD4MJq9w3-9W_Q_jxDWWmma';
  const can = !window.claude && /^https?:$/.test(location.protocol), code = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10)); return [...r].map(v => A[v % A.length]).join(''); };
  const get = (s, k) => { try { return s.getItem(k); } catch { return null; } }, put = (s, k, v) => { try { s.setItem(k, v); } catch { } };
  let sb, ch, token = get(sessionStorage, 'dd-token'); if (!token) { token = code() + code() + code(); put(sessionStorage, 'dd-token', token); }
  const N = { can, id: code(), room: null, live: false, joined: false, onmsg() { }, onstate() { } };
  const inHash = () => /^#t-([a-z0-9]{10})$/.exec(location.hash)?.[1] || null;
  const PUB = Array.from({ length: 20 }, (_, i) => 'everyone' + String(i + 1).padStart(2, '0')); N.isPub = r => PUB.includes(r);
  N.invited = can ? inHash() : null; N.last = can ? (/^[a-z0-9]{10}$/.exec(get(localStorage, 'dd-room') || '') || [null])[0] : null;
  const lib = () => window.supabase ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/supabase-2.80.0.js'; s.onload = ok; s.onerror = () => { s.remove(); no(Error('lib')); }; document.head.append(s); });
  const wait = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]);
  const rpc = async (f, a = {}) => { const { data, error } = await wait(sb.rpc(f, { p_room: N.room, p_token: token, ...a })); if (error) throw error; return data; };
  // 결과: ok, taken, full, bad_nick. 연결이 안 되면 오류
  N.join = async (nick, room) => {
    await wait(lib()); sb ||= window.supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } }); N.nick = nick; let r = 'full';
    for (const c of !room || N.isPub(room) ? [...new Set([room || PUB[0], ...PUB])] : [room]) { N.room = c; r = await rpc('dd_enter', { p_nick: nick }); if (r !== 'full') break; } if (r !== 'ok') return r; room = N.room;
    if (ch) await sb.removeChannel(ch); let first = true;
    ch = sb.channel('dd:' + room, { config: { broadcast: { self: false } } }).on('broadcast', { event: 'm' }, e => { if (N.joined && e.payload && typeof e.payload === 'object') N.onmsg(e.payload); });
    try { await wait(new Promise((ok, no) => ch.subscribe(s => { N.live = s === 'SUBSCRIBED'; if (N.live) { if (first) { first = false; ok(); } else N.onstate(true); } else if (first && s === 'CHANNEL_ERROR') no(Error(s)); else if (N.joined) N.onstate(false); }))); }
    catch (e) { rpc('dd_leave').catch(() => { }); sb.removeChannel(ch); ch = null; throw e; }
    N.joined = true; if (!N.isPub(room)) put(localStorage, 'dd-room', room); history.replaceState(null, '', '#t-' + room); return 'ok';
  };
  N.send = (t, d) => { if (N.joined && N.live) ch.send({ type: 'broadcast', event: 'm', payload: { ...d, t, i: N.id } }); };
  N.beat = async () => { if (!N.joined) return 'ok'; if (await rpc('dd_beat')) return 'ok'; return rpc('dd_enter', { p_nick: N.nick }); };
  N.quit = () => { if (!N.joined) return; N.send('bye', {}); N.joined = false; fetch(URL_ + '/rest/v1/rpc/dd_leave', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_room: N.room, p_token: token }) }).catch(() => { }); };
  N.answers = q => rpc('dd_answers', { p_q: q }); N.answer = (q, b) => rpc('dd_answer', { p_q: q, p_body: b }); N.unanswer = id => rpc('dd_unanswer', { p_id: id });
  N.link = () => location.origin + location.pathname + '#t-' + N.room; N.code = code; N.inHash = inHash;
  return N;
})();
