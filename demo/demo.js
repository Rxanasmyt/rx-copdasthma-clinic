// โหมดฝึก (demo) — ถูกฝังเป็นสคริปต์แรกของหน้า /demo/ โดย scripts/build-demo.js
// ทำ 4 อย่าง: 1) แยกพื้นที่เก็บข้อมูลออกจากแอพจริง 2) ฐานข้อมูลจำลองในเครื่อง 3) ผู้ป่วยสมมติ 4) แถบเตือนและบทฝึก
(function () {
  'use strict';
  var PREFIX = 'rxdemo:';

  // ── 1) แยกพื้นที่เก็บข้อมูล ──
  // หน้านี้อยู่โดเมนเดียวกับแอพจริง localStorage จึงเป็นก้อนเดียวกัน (ร่างที่ยังไม่ซิงค์ การตั้งค่า ฯลฯ) — ทุกอย่างของโหมดฝึกต้องอยู่ใต้ PREFIX เท่านั้น
  function isolated(real) {
    function keys() { var out = []; for (var i = 0; i < real.length; i++) { var k = real.key(i); if (k && k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length)); } return out; }
    return {
      getItem: function (k) { return real.getItem(PREFIX + k); },
      setItem: function (k, v) { real.setItem(PREFIX + k, String(v)); },
      removeItem: function (k) { real.removeItem(PREFIX + k); },
      key: function (i) { var k = keys()[i]; return k === undefined ? null : k; },
      clear: function () { keys().forEach(function (k) { real.removeItem(PREFIX + k); }); },
      get length() { return keys().length; },
    };
  }
  function memoryStore() { var m = {}; return { get length() { return Object.keys(m).length; }, key: function (i) { return Object.keys(m)[i] || null; }, getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; }
  function real(name) { try { var s = window[name]; s.getItem('x'); return s; } catch (e) { return memoryStore(); } }
  var store = isolated(real('localStorage')), session = isolated(real('sessionStorage'));
  try {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return store; } });
    Object.defineProperty(window, 'sessionStorage', { configurable: true, get: function () { return session; } });
  } catch (e) { /* ตรวจด้านล่าง */ }
  if (window.localStorage !== store || window.sessionStorage !== session) {
    // แยกไม่ได้ = ห้ามเปิด ดีกว่าเสี่ยงแตะข้อมูลของแอพจริง
    document.write('<p style="font:18px sans-serif;padding:40px">เบราว์เซอร์นี้เปิดโหมดฝึกไม่ได้ กรุณาใช้ Chrome หรือ Edge รุ่นล่าสุด</p><!--');
    window.stop();
    throw new Error('demo storage isolation failed');
  }
  window.__RX_DEMO = true;

  // ── วันที่ (เวลาท้องถิ่น) ──
  var now = new Date();
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function day(n) { var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return iso(d); }
  var TODAY = day(0);

  // ── 3) ผู้ป่วยสมมติ ── ชื่อ เบอร์ และ HN แต่งขึ้นทั้งหมด (นามสกุลเป็นคำอย่าง "ตัวอย่าง" "ฝึกหัด" จะได้ไม่สับสนกับคนจริง)
  function buildSeed() {
    var seed = 7;
    function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    var uid = 0; function id(p) { uid++; return 'demo-' + p + uid; }
    var MED = {
      COPD: [['Tiotropium (Spiriva) Handihaler 18 mcg', '1 cap OD', 'handihaler'], ['Umeclidinium/Vilanterol (Anoro) Ellipta 55/22 mcg', '1 สูด OD', 'ellipta'], ['Fluticasone/Salmeterol (Seretide) Accuhaler 50/250 mcg', '1 สูด BID', 'diskus']],
      Asthma: [['Budesonide/Formoterol (Symbicort) DPI 160/4.5 mcg', '1 สูด BID', 'turbuhaler'], ['Budesonide (Pulmicort) MDI 200 mcg/dose', '1 พ่น BID', 'pMDI']],
    };
    var SABA = ['Salbutamol MDI 100 mcg/dose', '2 พ่น PRN', 'pMDI'];
    var M = ['สมชาย', 'ก้อง', 'ประยุทธ', 'มานะ', 'วิชัย', 'อาลี', 'ดำรง', 'ฮาซัน'], F = ['มานี', 'ฟ้า', 'ปิติมา', 'ชูใจ', 'สุดา', 'นูรี', 'วีณา', 'ฟาตีมา'], L = ['ตัวอย่าง', 'ฝึกหัด', 'ทดลอง', 'สาธิต', 'สมมติ', 'จำลอง'];
    // [เพศ, โรค, อายุ, แผน] — แผนกำหนดสถานการณ์สำหรับบทฝึก
    var plan = [['M', 'COPD', 71, 'due-high'], ['F', 'Asthma', 34, 'due'], ['M', 'COPD', 66, 'call'], ['F', 'COPD', 74, 'overdue-call'], ['M', 'Both', 69, 'due-allergy'], ['F', 'Asthma', 28, 'missed'], ['M', 'COPD', 78, 'high-lost'], ['F', 'Asthma', 45, 'soon']];
    for (var x = 0; x < 16; x++) plan.push([pick(['M', 'F', 'M']), pick(['COPD', 'COPD', 'Asthma', 'Both']), 0, '']);
    var d = { patients: [], visits: [], telepharmacy: [], clinicDayRosters: [], queueWalkIns: [], inhalerBrought: [], drpTracker: {}, haCompliance: { medRec: [], adr: [], referrals: [], discharge: [], rca: [] }, auditLog: [], clinicCode: '', blockedUids: [],
      users: [{ id: 'demo-u1', uid: 'demo-pharmacist', email: 'pharmacist@demo', prefix: 'ภก.', name: 'ผู้ฝึก ทดลองใช้', role: 'pharmacist' }, { id: 'demo-u2', uid: 'demo-assistant', email: 'assistant@demo', prefix: '', name: 'ผู้ช่วย ทดลองใช้', role: 'assistant' }, { id: 'demo-u3', uid: 'demo-admin', email: 'admin@demo', prefix: 'ภญ.', name: 'แอดมิน ทดลองใช้', role: 'admin' }],
      _savedAt: Date.now(), _rev: 1, _editedBy: 'โหมดฝึก' };
    plan.forEach(function (row, i) {
      var male = row[0] === 'M', dx = row[1], sc = row[3], age = row[2] || (dx === 'Asthma' ? 22 + Math.floor(R() * 40) : 56 + Math.floor(R() * 26));
      var p = { id: id('p'), hn: String(900001 + i), nationalId: '', prefix: male ? 'นาย' : pick(['นาง', 'นางสาว']), firstName: (male ? M : F)[i % 8], lastName: L[(i * 5 + Math.floor(i / 8)) % 6], gender: male ? 'M' : 'F', age: age,
        dateOfBirth: (now.getFullYear() - age) + '-01-0' + (1 + i % 9), diagnosis: dx, goldGrade: dx === 'Asthma' ? '' : sc === 'due-high' ? '3' : pick(['1', '2', '2']), asthmaControl: dx === 'COPD' ? '' : pick(['Controlled', 'Partly', 'Partly']),
        comorbidities: R() < 0.4 ? ['ความดันโลหิตสูง'] : [], phone: '08000000' + ('0' + (i + 1)).slice(-2), insurance: pick(['UC (บัตรทอง)', 'ประกันสังคม', 'ข้าราชการ']), address: 'ที่อยู่สมมติ',
        allergies: sc === 'due-allergy' ? ['Penicillin'] : ['NKDA (ไม่แพ้ยา)'], allergyDetail: sc === 'due-allergy' ? 'ผื่นลมพิษ' : '', eGFR: R() < 0.4 ? 40 + Math.floor(R() * 50) : null, weight: 45 + Math.floor(R() * 35), smokingStatus: male ? pick(['Former', 'Current', 'Former']) : 'Never', packYears: null,
        vaccinations: { flu: R() < 0.5 ? day(-120) : '', pcv13: '', ppsv23: '', covid: '' }, exacerbationEvents: [], nextTelepharmacy: null, createdAt: day(-300) };
      var bad = /high/.test(sc), n = 2 + Math.floor(R() * 3), cat = dx === 'Asthma' ? null : (bad ? 27 : 12 + Math.floor(R() * 10)), act = dx === 'COPD' ? null : 14 + Math.floor(R() * 7);
      var lastAgo = sc === 'high-lost' ? 70 : sc === 'missed' ? 95 : /due/.test(sc) && sc !== 'overdue-call' ? 90 : 20 + Math.floor(R() * 60), v;
      for (var k = 0; k < n; k++) {
        var date = day(-(lastAgo + (n - 1 - k) * 80)), latest = k === n - 1, tech = bad ? 'Poor' : latest ? pick(['Good', 'Good', 'Acceptable', 'Poor']) : pick(['Acceptable', 'Poor']), adh = bad ? 3 : pick([0, 0, 1, 2]), ex = bad ? 2 : pick([0, 0, 1]);
        var meds = [MED[dx === 'Both' ? 'COPD' : dx][i % MED[dx === 'Both' ? 'COPD' : dx].length], SABA], c = cat == null ? null : Math.max(4, cat - k * 2 + (bad ? k * 2 : 0)), a = act == null ? null : Math.min(25, act + k * 2);
        v = { id: id('v'), patientId: p.id, visitDate: date, pharmacist: 'ภก.ผู้ฝึก ทดลองใช้', chiefComplaint: bad ? 'หอบเหนื่อยมากขึ้น ไอมีเสมหะ' : 'มารับยาตามนัด',
          exacerbation: { countThisYear: ex, lastDate: ex ? day(-(lastAgo + 30)) : '', severity: ex ? 'Moderate' : 'None', hospitalized: bad && latest, erVisit: false, triggers: ex ? ['อากาศเย็น/ชื้น'] : [], rescueMedUse: bad ? 'Often' : pick(['Never', 'Rarely', 'Sometimes']) },
          vitals: { spO2: String(bad ? 92 : 96), rr: '20', bp: '128/78', fev1: '', peakFlow: '' },
          medications: meds.map(function (m) { return { id: id('m'), name: m[0], dose: m[1], adherence: adh > 1 ? 'Fair' : 'Good' }; }),
          inhalerTechnique: meds.map(function (m) { return { id: id('t'), device: m[2], overallScore: tech, stepsCorrect: [], errors: tech === 'Poor' ? ['กลั้นหายใจอย่างน้อย 10 วินาที'] : [], deviceBrought: true }; }),
          adherence: { answers: [adh > 0, adh > 1, adh > 2, false], score: adh, level: adh <= 1 ? 'Good' : adh === 2 ? 'Fair' : 'Poor', assessed: true },
          assessments: { cat: c == null ? { answers: Array(8).fill(null), score: 0, allAnswered: false } : { answers: spread(c, 8, 0), score: c, allAnswered: true }, mmrc: { grade: c == null ? null : c > 20 ? 3 : 1 }, act: a == null ? { answers: Array(5).fill(null), score: 0, allAnswered: false } : { answers: spread(a, 5, 1), score: a, allAnswered: true } },
          soap: { s: 'ผู้ป่วยแจ้งว่าอาการ' + (bad ? 'แย่ลง ใช้ยาฉุกเฉินบ่อย' : 'คงที่'), o: 'SpO2 ' + (bad ? 92 : 96) + '%', a: bad ? 'ควบคุมโรคได้ไม่ดี' : 'ควบคุมโรคได้พอใช้', p: 'สอนเทคนิคการพ่นยา นัดติดตาม 3 เดือน' },
          drp: { noDRP: true, items: [], note: '' }, riskLevel: 'Low', riskFlags: [], counselingTopics: ['เทคนิคการใช้ยาพ่น'], pharmacistNote: '', nextVisit: day(-(lastAgo + (n - 1 - k) * 80) + 90), informedConsent: true };
        v.riskLevel = bad ? 'High' : (tech === 'Poor' || adh === 3 || age >= 65) ? 'Medium' : 'Low';
        if (bad) v.riskFlags = ['Exacerbation ≥2 ครั้ง/ปี หรือ นอน รพ.'];
        d.visits.push(v);
        d.auditLog.unshift({ id: id('a'), ts: new Date(date + 'T10:00:00').getTime(), user: v.pharmacist, action: 'create-visit', patientId: p.id, visitId: v.id, summary: 'สร้าง Visit ' + date + ' (' + p.prefix + p.firstName + ' ' + p.lastName + ')' });
      }
      v.nextVisit = /^due/.test(sc) ? TODAY : sc === 'missed' ? day(-5) : sc === 'soon' ? day(4) : sc === 'high-lost' ? day(20) : v.nextVisit < TODAY ? day(30) : v.nextVisit;
      p.riskLevel = v.riskLevel; p.riskFlags = v.riskFlags; p.isHighRisk = v.riskLevel === 'High';
      if (sc === 'overdue-call' || i === 10 || i === 13) {
        var when = sc === 'overdue-call' ? day(-3) : day(i - 8); p.nextTelepharmacy = when;
        d.telepharmacy.push({ id: id('c'), patientId: p.id, scheduledDate: when, actualDate: null, callTime: null, status: 'Pending', symptoms: '', exacerbation: false, rescueUse: '', medicationProblems: '', counseling: '', nextFollowup: null, pharmacistNote: 'ติดตามเทคนิคการพ่นยา' });
      }
      d.patients.push(p);
    });
    d.auditLog.sort(function (a, b) { return b.ts - a.ts; });
    return d;
    function spread(total, n, min) { var out = [], left = total; for (var q = 0; q < n; q++) { var x2 = Math.max(min, Math.min(5, Math.round(left / (n - q)))); out.push(x2); left -= x2; } return out; }
  }

  // ── 2) ฐานข้อมูลจำลอง ── เก็บใน localStorage ใต้ PREFIX ของเครื่องนี้ ไม่มีการเชื่อมต่อออกไปที่ใด
  var mem = {}, listeners = {};
  function read(path) { var v = store.getItem('db/' + path); return v != null ? v : (mem[path] || null); }
  function write(path, text) { mem[path] = text; try { store.setItem('db/' + path, text); } catch (e) { try { store.removeItem('db/' + path); } catch (e2) { /* เก็บในหน่วยความจำแทน */ } } emit(path); }
  function erase(path) { delete mem[path]; store.removeItem('db/' + path); }
  function snap(path) { var v = read(path); return { id: path.split('/').pop(), exists: v != null, data: function () { return v == null ? undefined : JSON.parse(v); }, ref: doc(path) }; }
  function emit(path) { (listeners[path] || []).slice().forEach(function (f) { setTimeout(function () { f(snap(path)); }, 0); }); }
  function wait() { return new Promise(function (r) { setTimeout(r, 90); }); }
  function doc(path) {
    return { path: path, id: path.split('/').pop(),
      get: function () { return wait().then(function () { return snap(path); }); },
      set: function (v) { var t = JSON.stringify(v); return wait().then(function () { write(path, t); }); },
      delete: function () { return wait().then(function () { erase(path); }); },
      onSnapshot: function (ok) { (listeners[path] = listeners[path] || []).push(ok); setTimeout(function () { ok(snap(path)); }, 0); return function () { listeners[path] = listeners[path].filter(function (f) { return f !== ok; }); }; },
      collection: function (n) { return collection(path + '/' + n); } };
  }
  function collection(name) {
    return { doc: function (i) { return doc(name + '/' + i); }, get: function () { return wait().then(function () { var docs = []; for (var i = 0; i < store.length; i++) { var k = store.key(i), pre = 'db/' + name + '/'; if (k.indexOf(pre) === 0 && k.slice(pre.length).indexOf('/') < 0) docs.push(snap(k.slice(3))); } return { docs: docs }; }); } };
  }
  var db = { collection: collection, enablePersistence: function () { return Promise.resolve(); }, terminate: function () { return Promise.resolve(); }, clearPersistence: function () { return Promise.resolve(); },
    runTransaction: function (fn) { var ops = []; return Promise.resolve(fn({ get: function (r) { return r.get(); }, set: function (r, v) { ops.push([r.path, JSON.stringify(v)]); return this; } })).then(function (out) { ops.forEach(function (o) { write(o[0], o[1]); }); return out; }); },
    batch: function () { var ops = []; return { set: function (r, v) { var t = JSON.stringify(v); ops.push(function () { write(r.path, t); }); }, delete: function (r) { ops.push(function () { erase(r.path); }); }, commit: function () { return wait().then(function () { ops.forEach(function (f) { f(); }); }); } }; } };
  var ROLES = [['pharmacist', 'เภสัชกร'], ['assistant', 'ผู้ช่วยเภสัชกร'], ['admin', 'ผู้ดูแลระบบ']];
  function role() { return store.getItem('role') || 'pharmacist'; }
  function userNow() { return store.getItem('signedOut') ? null : { uid: 'demo-' + role(), email: role() + '@demo' }; }
  var authCbs = [];
  function tellAuth() { authCbs.forEach(function (f) { f(userNow()); }); }
  var auth = { onAuthStateChanged: function (f) { authCbs.push(f); setTimeout(function () { f(userNow()); }, 30); return function () { authCbs = authCbs.filter(function (x) { return x !== f; }); }; },
    signOut: function () { store.setItem('signedOut', '1'); tellAuth(); return Promise.resolve(); },
    signInWithEmailAndPassword: function () { store.removeItem('signedOut'); tellAuth(); return Promise.resolve(); },
    setPersistence: function () { return Promise.resolve(); }, sendPasswordResetEmail: function () { return Promise.resolve(); } };
  var fb = { apps: [], app: function () { return { options: {} }; }, firestore: function () { return db; },
    auth: Object.assign(function () { return auth; }, { Auth: { Persistence: { LOCAL: 'l', SESSION: 's' } } }),
    initializeApp: function (cfg, name) { if (!name) fb.apps.push({}); return { auth: function () { return { createUserWithEmailAndPassword: function (e) { return Promise.resolve({ user: { uid: 'demo-new-' + Date.now(), email: e } }); }, signOut: function () { return Promise.resolve(); } }; }, delete: function () { return Promise.resolve(); } }; } };
  window.firebase = fb;
  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(PREFIX + 'db/') === 0) emit(e.key.slice(PREFIX.length + 3)); });

  var MAIN = 'clinic/main';
  function reseed() {
    var drop = []; for (var i = 0; i < store.length; i++) { var k = store.key(i); if (!/^(copd_theme_v1|role|lessons|panel)$/.test(k)) drop.push(k); }
    drop.forEach(function (k) { store.removeItem(k); });
    var t = JSON.stringify(buildSeed()); mem[MAIN] = t; try { store.setItem('db/' + MAIN, t); } catch (e) { /* ใช้หน่วยความจำ */ }
    store.setItem('seedDay', TODAY); store.setItem('seedAt', String(Date.now()));
  }
  // วันใหม่สร้างข้อมูลใหม่เสมอ ไม่งั้นคิว "วันนี้" จะว่างและบทฝึกทำต่อไม่ได้
  if (store.getItem('seedDay') !== TODAY || !read(MAIN)) reseed();
  if (!store.getItem('copd_firebase_v1')) store.setItem('copd_firebase_v1', JSON.stringify({ apiKey: 'demo', projectId: 'demo' }));

  // ── เอกสารพิมพ์ติดลายน้ำ และไม่เปิด LINE จริง ──
  var realOpen = window.open.bind(window);
  window.open = function (url, target, features) {
    if (url) {
      if (window.rxToast) setTimeout(function () { window.rxToast('โหมดฝึก: แอพจริงจะเปิด LINE ตรงนี้ (คัดลอกข้อความไว้ให้แล้ว)', 'info', 5000); }, 50);
      return { closed: false, close: function () {}, opener: null };
    }
    var w = realOpen('', target || '_blank', features);
    if (!w) return w;
    var write0 = w.document.write.bind(w.document);
    w.document.write = function (html) {
      write0(String(html).replace(/<body([^>]*)>/i, function (m) { return m + '<div style="position:fixed;top:42%;left:0;right:0;text-align:center;font:800 60px sans-serif;color:rgba(200,50,40,.18);transform:rotate(-24deg);z-index:99999;pointer-events:none">เอกสารฝึกหัด<br>ไม่ใช่ของจริง</div>'; }));
    };
    return w;
  };

  // ── 4) บทฝึก ── done() ดูจากข้อมูลที่ถูกบันทึกจริงในฐานข้อมูลจำลอง หรือหน้าที่เปิดอยู่
  function byHN(d, hn) { return d.patients.filter(function (p) { return p.hn === hn; })[0] || {}; }
  function since(x) { return (x || 0) > +store.getItem('seedAt'); }
  function logged(d, action, pid) { return d.auditLog.some(function (e) { return e.action === action && since(e.ts) && (!pid || e.patientId === pid); }); }
  var LESSONS = [
    { id: 'search', t: 'ค้นหาผู้ป่วยด้วย HN', how: ['กด Ctrl+K (มือถือกดปุ่ม "ค้นหา" ด้านล่าง)', 'พิมพ์ 900001 แล้วกด Enter', 'ฟอร์มบันทึกของผู้ป่วยจะเปิดขึ้นมา'], done: function () { return /HN:? ?900001/.test((document.querySelector('.rx-pt-name') || {}).innerText || '') || /^บันทึกการบริบาล/m.test(mainText()) && /HN: 900001/.test(mainText()); } },
    { id: 'visit', t: 'บันทึกการบริบาล 1 ครั้ง', go: 'dashboard', how: ['ใน "วันคลินิกวันนี้" กด "บันทึกการบริบาล" ของผู้ป่วยคนแรก', 'กด "ใช้ข้อมูลครั้งก่อน" เพื่อดึงรายการยาเดิม', 'ประเมินเทคนิคพ่นยาและความร่วมมือในการใช้ยา แล้วกด "บันทึก" (หรือ Ctrl+S)'], done: function (d) { return logged(d, 'create-visit'); } },
    { id: 'inhaler', t: 'ลงทะเบียนยาพ่นที่นำมา', go: 'inhaler', how: ['พิมพ์ HN 900002 แล้วกด Enter', 'พิมพ์ชื่อยาพ่นที่ผู้ป่วยถือมา เช่น Symbicort', 'กดบันทึก'], done: function (d) { return (d.inhalerBrought || []).length > 0; } },
    { id: 'walkin', t: 'เพิ่มผู้ป่วย Walk-in เข้าคิว', go: 'dashboard', how: ['ใต้รายชื่อ "วันคลินิกวันนี้" กด "เพิ่ม Walk-in เข้าคิววันนี้"', 'พิมพ์ HN 900010 แล้วกด Enter'], done: function (d) { return (d.queueWalkIns || []).length > 0; } },
    { id: 'patient', t: 'ลงทะเบียนผู้ป่วยใหม่', go: 'patients', how: ['กด "+ เพิ่มผู้ป่วย"', 'กรอกช่องที่มีดอกจันแดง ใช้ HN 999999 และเบอร์ 0800000099', 'กด "เพิ่มผู้ป่วย" ด้านล่าง'], done: function (d) { return d.patients.length > 24; } },
    { id: 'call', t: 'นัดโทรติดตาม', go: 'telepharmacy', how: ['กด "+ นัด Telepharmacy"', 'พิมพ์ HN 900003 แล้วกด Enter', 'กดปุ่ม "+1 สัปดาห์" แล้วกด "บันทึกนัด"'], done: function (d) { var p = byHN(d, '900003'); return d.telepharmacy.some(function (t) { return t.patientId === p.id; }); } },
    { id: 'result', t: 'บันทึกผลการโทร', go: 'telepharmacy', how: ['หาผู้ป่วย HN 900004 ซึ่งเลยกำหนดโทร แล้วกด "บันทึกผล"', 'เลือก "โทรสำเร็จ" กรอกอาการ', 'ตั้งวันนัดครั้งถัดไป แล้วกด "บันทึกผลการโทร"'], done: function (d) { var p = byHN(d, '900004'); return d.telepharmacy.some(function (t) { return t.patientId === p.id && t.status !== 'Pending'; }); } },
    { id: 'drp', t: 'ปิดปัญหาการใช้ยา (DRP)', go: 'drpTracker', how: ['กดที่แถวใดก็ได้เพื่อเปิดรายละเอียด', 'เปลี่ยนสถานะเป็น "แก้ไขแล้ว" และพิมพ์สิ่งที่ทำ', 'กด "บันทึก"'], done: function (d) { return Object.keys(d.drpTracker || {}).some(function (k) { return d.drpTracker[k].status === 'resolved'; }); } },
    { id: 'kpi', t: 'ดูตัวชี้วัดคุณภาพ', go: 'analytics', how: ['กดแท็บ "Quality KPIs"', 'กดการ์ดตัวชี้วัดเพื่อดูรายชื่อผู้ป่วยที่ต้องติดตาม'], done: function () { return [].some.call(document.querySelectorAll('[role=tab][aria-selected=true]'), function (e) { return /Quality KPIs/.test(e.innerText); }); } },
  ];
  function mainText() { var m = document.getElementById('main-scroll'); return m ? m.innerText.slice(0, 600) : ''; }
  function ticks() { try { return JSON.parse(store.getItem('lessons') || '{}'); } catch (e) { return {}; } }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function mount() {
    document.title = 'โหมดฝึก — Rx-COPD/Asthma';
    var bar = el('div', 'dm-bar'); bar.setAttribute('role', 'note');
    bar.appendChild(el('b', '', 'โหมดฝึก')); var note = el('span'); bar.appendChild(note);
    var sel = el('select'); sel.setAttribute('aria-label', 'ฝึกในบทบาท');
    ROLES.forEach(function (r) { var o = el('option', '', r[1]); o.value = r[0]; sel.appendChild(o); }); sel.value = role();
    sel.onchange = function () { store.setItem('role', sel.value); store.removeItem('signedOut'); location.reload(); };
    var reset = el('button', '', 'เริ่มใหม่'); reset.type = 'button'; reset.title = 'ล้างสิ่งที่ฝึกไว้ แล้วเริ่มด้วยข้อมูลสมมติชุดใหม่';
    reset.onclick = function () { if (!confirm('เริ่มฝึกใหม่ตั้งแต่ต้น? สิ่งที่บันทึกไว้ในโหมดฝึกจะถูกล้าง (ข้อมูลจริงไม่เกี่ยว)')) return; store.removeItem('lessons'); store.removeItem('signedOut'); reseed(); location.reload(); };
    bar.appendChild(sel); bar.appendChild(reset); document.body.appendChild(bar);

    var panel = el('section', 'dm-panel'), head = el('button', 'dm-head'), list = el('ol', 'dm-list'); head.type = 'button'; panel.setAttribute('aria-label', 'บทฝึก');
    panel.appendChild(head); panel.appendChild(list); document.body.appendChild(panel);
    var open = store.getItem('panel') ? store.getItem('panel') === '1' : window.innerWidth > 900, active = null, lastKey = '';
    head.onclick = function () { open = !open; store.setItem('panel', open ? '1' : '0'); draw(true); };
    function draw(force) {
      var t = ticks(), n = LESSONS.filter(function (l) { return t[l.id]; }).length, next = LESSONS.filter(function (l) { return !t[l.id]; })[0];
      var cur = active || (next && next.id), key = [n, cur, open, !!document.querySelector('#main-scroll')].join();
      if (!force && key === lastKey) return; lastKey = key;
      panel.className = 'dm-panel' + (open ? ' open' : ''); document.documentElement.classList.toggle('dm-docked', open && !!document.querySelector('#main-scroll')); panel.style.display = document.querySelector('#main-scroll') ? '' : 'none'; head.setAttribute('aria-expanded', open);
      head.textContent = ''; head.appendChild(el('b', '', n === LESSONS.length ? 'ฝึกครบทุกบทแล้ว' : 'บทฝึก')); head.appendChild(el('span', '', n + '/' + LESSONS.length)); head.appendChild(el('i', '', open ? 'ย่อ' : 'เปิด'));
      list.textContent = ''; if (!open) return;
      LESSONS.forEach(function (l) {
        var li = el('li', (t[l.id] ? 'ok ' : '') + (cur === l.id ? 'cur' : '')), b = el('button', 'dm-t', l.t); b.type = 'button'; b.onclick = function () { active = active === l.id ? null : l.id; draw(true); }; li.appendChild(b);
        if (cur === l.id) { var ul = el('ul'); l.how.forEach(function (h) { ul.appendChild(el('li', '', h)); }); li.appendChild(ul); if (l.go) { var g = el('button', 'dm-go', 'พาไปหน้านี้'); g.type = 'button'; g.onclick = function () { if (window.AppNavigate) window.AppNavigate(l.go); if (window.innerWidth < 1360) { open = false; draw(true); } }; li.appendChild(g); } }
        list.appendChild(li);
      });
    }
    function check() {
      var msg = document.querySelector('input[type=password]') && !document.querySelector('#main-scroll') ? 'ใส่อีเมลและรหัสผ่านอะไรก็ได้เพื่อเข้าฝึก (อย่าใช้รหัสผ่านจริง)' : 'ผู้ป่วยสมมติทั้งหมด ไม่เกี่ยวกับข้อมูลจริง';
      if (note.textContent !== msg) note.textContent = msg;
      var d; try { d = JSON.parse(read(MAIN)); } catch (e) { return; }
      var t = ticks(), changed = null;
      LESSONS.forEach(function (l) { if (t[l.id]) return; var ok = false; try { ok = l.done(d); } catch (e) { ok = false; } if (ok) { t[l.id] = 1; changed = l; } });
      if (changed) { store.setItem('lessons', JSON.stringify(t)); if (active === changed.id) active = null; if (window.rxToast) window.rxToast('ผ่านบทฝึก: ' + changed.t, 'success', 3500); }
      draw(false);
    }
    draw(true); check(); setInterval(check, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
