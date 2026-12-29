// duck.js가 기대하는 공용 값과 작은 도구
'use strict';
const PI = Math.PI, $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
THREE.ColorManagement.enabled = true;
const uNight = { value: .22 }, uT = { value: 0 }, uAmb = { value: new THREE.Color(.75, .7, 1) };
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const keep = { get(k) { try { return JSON.parse(localStorage.getItem('ny27-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ny27-' + k, JSON.stringify(v)); } catch { } } };
// 자정: 2027-01-01 00:00 한국 시간
const TARGET = Date.UTC(2026, 11, 31, 15);
