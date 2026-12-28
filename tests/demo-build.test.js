// tests/demo-build.test.js — โหมดฝึกต้องไม่มีทางแตะข้อมูลจริง
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { readApp } = require('./extract'); const { buildDemo } = require('../scripts/build-demo');
function run(t) {
  const html = buildDemo(readApp());
  t.ok('ไม่มี Firebase SDK และรหัสเชื่อมต่อในหน้าโหมดฝึก', !/firebasejs|AIza[0-9A-Za-z_-]{20,}|rxcopdasthmaclinic/.test(html));
  t.ok('เบราว์เซอร์ถูกห้ามส่งข้อมูลออก', /Content-Security-Policy" content="connect-src 'none'"/.test(html));
  t.ok('สคริปต์แยกพื้นที่เก็บข้อมูลเป็นสคริปต์แรกของหน้า', /^<script>\s*\/\/ โหมดฝึก/.test(html.slice(html.indexOf('<script'))));
  t.ok('ไม่ลงทะเบียน service worker ทับแอพจริง', !/if \('serviceWorker' in navigator\)/.test(html));
  // รันสคริปต์กับ localStorage ที่มีข้อมูลแอพจริงอยู่ก่อน
  const mk = init => { const m = new Map(Object.entries(init)); return { m, get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const realData = { rx_offline_delta: 'ร่างจริง', copd_firebase_v1: 'config จริง', copd_theme_v1: 'dark' }, ls = mk(realData), ss = mk({});
  const win = { localStorage: ls, sessionStorage: ss, addEventListener() {}, open() {}, innerWidth: 1200, stop() {} }; win.window = win;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../demo/demo.js'), 'utf8'), Object.assign(win, { document: { readyState: 'loading', addEventListener() {} }, setTimeout, console }));
  t.ok('ข้อมูลของแอพจริงในเครื่องไม่ถูกแตะ', Object.entries(realData).every(([k, v]) => ls.m.get(k) === v));
  t.ok('ทุกอย่างที่โหมดฝึกเขียนอยู่ใต้คำนำหน้าของตัวเอง', [...ls.m.keys()].filter(k => !(k in realData)).every(k => k.startsWith('rxdemo:')) && win.localStorage.getItem('rx_offline_delta') === null);
  const d = JSON.parse(win.localStorage.getItem('db/clinic/main'));
  t.ok('มีผู้ป่วยสมมติพร้อมคิววันนี้', d.patients.length === 24 && d.visits.filter(v => v.nextVisit === win.localStorage.getItem('seedDay')).length >= 3);
  t.ok('HN และเบอร์โทรเป็นช่วงที่แต่งขึ้น', d.patients.every(p => /^9000\d\d$/.test(p.hn) && /^08000000\d\d$/.test(p.phone)));
  t.ok('คะแนน CAT/ACT ตรงกับคำตอบรายข้อ', d.visits.every(v => ['cat', 'act'].every(k => { const a = v.assessments[k]; return !a.allAnswered || a.answers.reduce((x, y) => x + y, 0) === a.score; })));
}
module.exports = { run };
