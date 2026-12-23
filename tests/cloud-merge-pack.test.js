// tests/cloud-merge-pack.test.js — รวมข้อมูลสองเครื่อง (mergeThreeWay) และบีบอัด visit เก่า (packForCloud/unpackFromCloud)
const { readApp, extractBlocks } = require('./extract');
const { loadSourceData } = require('../migration/migrate');
const src = readApp();
const consts = src.match(/^const PACK_(AT_BYTES|KEEP_AUDIT) = \d+;/gm).join('\n');
const names = ['sameJson', 'mergeKeyFn', 'mergeThreeWay', 'utf8Bytes', 'gzipToB64', 'b64ToValue', 'unpackFromCloud', 'packForCloud'];
// eslint-disable-next-line no-eval
const A = eval(`(function(){ ${consts}\n${extractBlocks(src, names)}; return { ${names.join(',')}, PACK_AT_BYTES }; })()`);

const clone = x => JSON.parse(JSON.stringify(x));
const P = (id, extra) => ({ id, hn: id, phone: '1', allergies: ['NKDA'], exacerbationEvents: [], ...extra });

async function run(t) {
  const base = { patients: [P('a'), P('b'), P('c')], visits: [{ id: 'v1', patientId: 'a', soap: { s: 'x', p: 'y' } }], queueWalkIns: [], auditLog: [{ id: 'l1', ts: 1 }], drpTracker: {}, clinicCode: '' };
  const M = (fo, ft) => { const o = clone(base), h = clone(base); fo(o); ft(h); return A.mergeThreeWay(base, o, h); };
  const pt = (d, id) => d.patients.find(p => p.id === id);

  let m = M(o => { pt(o, 'a').phone = 'A'; }, h => { pt(h, 'b').phone = 'B'; });
  t.ok('แก้ผู้ป่วยคนละคน -> เก็บครบทั้งสองเครื่อง', pt(m, 'a').phone === 'A' && pt(m, 'b').phone === 'B' && m.patients.length === 3);
  m = M(o => { pt(o, 'a').phone = 'A'; }, h => { pt(h, 'a').address = 'บ้าน'; });
  t.ok('แก้คนเดียวกันคนละช่อง -> เก็บทั้งสองช่อง', pt(m, 'a').phone === 'A' && pt(m, 'a').address === 'บ้าน');
  m = M(o => { pt(o, 'a').phone = 'A'; }, h => { pt(h, 'a').phone = 'H'; });
  t.ok('แก้ช่องเดียวกัน -> ใช้ของเครื่องที่กำลังบันทึก', pt(m, 'a').phone === 'A');
  m = M(o => o.visits.push({ id: 'v2' }), h => h.visits.push({ id: 'v3' }));
  t.ok('เพิ่ม visit พร้อมกัน -> ได้ทั้งสอง visit', ['v1', 'v2', 'v3'].every(i => m.visits.some(v => v.id === i)));
  m = M(o => { o.patients = o.patients.filter(p => p.id !== 'c'); }, h => { pt(h, 'a').phone = 'H'; });
  t.ok('ลบผู้ป่วยที่อีกเครื่องไม่ได้แตะ -> ลบจริง ไม่ฟื้นกลับมา', !pt(m, 'c') && pt(m, 'a').phone === 'H');
  m = M(o => { o.patients = o.patients.filter(p => p.id !== 'c'); }, h => { pt(h, 'c').phone = 'H'; });
  t.ok('ลบชนกับแก้ -> เก็บไว้ (กันข้อมูลหาย)', pt(m, 'c') && pt(m, 'c').phone === 'H');
  m = M(() => {}, h => { h.patients = h.patients.filter(p => p.id !== 'c'); h.clinicCode = '123'; });
  t.ok('เครื่องนี้ไม่ได้แก้อะไร -> ได้ของ cloud ทั้งหมด', !pt(m, 'c') && m.clinicCode === '123');
  m = M(o => { o.drpTracker.k1 = { status: 'resolved' }; }, h => { h.drpTracker.k2 = { status: 'open' }; });
  t.ok('สถานะ DRP คนละรายการ -> เก็บทั้งคู่', m.drpTracker.k1 && m.drpTracker.k2);
  m = M(o => o.queueWalkIns.push({ date: 'd', patientId: 'a' }), h => h.queueWalkIns.push({ date: 'd', patientId: 'a' }, { date: 'd', patientId: 'b' }));
  t.ok('คิว walk-in คนเดียวกันจากสองเครื่อง -> ไม่ซ้ำ', m.queueWalkIns.length === 2);
  m = M(o => o.auditLog.unshift({ id: 'l2', ts: 5 }), h => h.auditLog.unshift({ id: 'l3', ts: 9 }));
  t.ok('audit log รวมครบและเรียงใหม่ไปเก่า', m.auditLog.map(x => x.id).join() === 'l3,l2,l1');
  m = M(o => pt(o, 'a').exacerbationEvents.push({ id: 'e1' }), h => pt(h, 'a').exacerbationEvents.push({ id: 'e2' }));
  t.ok('เหตุการณ์กำเริบของคนเดียวกันจากสองเครื่อง -> ครบทั้งคู่', pt(m, 'a').exacerbationEvents.length === 2);
  m = M(o => { o.newKey = 1; }, h => { delete h.clinicCode; });
  t.ok('field ใหม่/field ที่ถูกลบระดับบน', m.newKey === 1 && !('clinicCode' in m));

  // ── บีบอัด ──
  const now = Date.parse('2026-12-23T00:00:00Z');
  const small = { patients: [P('a')], visits: [], auditLog: [] };
  t.ok('ข้อมูลยังเล็ก -> ไม่บีบอัด รูปแบบเดิม', !('_packed' in await A.packForCloud(small, now)));
  t.ok('ค่า undefined ถูกตัดก่อนส่ง (Firestore ปฏิเสธทั้งเอกสาร)', !('x' in await A.packForCloud({ ...small, x: undefined }, now)));
  const visits = Array.from({ length: 1500 }, (_, i) => ({ id: 'v' + i, patientId: 'p' + (i % 90), visitDate: new Date(now - i * 0.4 * 86400000).toISOString().slice(0, 10),
    soap: { s: 'ผู้ป่วยหอบเหนื่อย ครั้งที่ ' + i, o: 'SpO2 ' + (90 + i % 9), a: 'ควบคุมได้บางส่วน '.repeat(6), p: 'นัดติดตาม '.repeat(8) + i }, medications: [{ id: 'm' + i, name: 'Tiotropium' }] }));
  const big = { patients: Array.from({ length: 90 }, (_, i) => P('p' + i)), visits, auditLog: Array.from({ length: 1000 }, (_, i) => ({ id: 'l' + i, ts: now - i, summary: 'สร้าง Visit ' + i })), clinicCode: 'x' };
  const packed = await A.packForCloud(big, now);
  t.ok('ข้อมูลเกิน 900KB -> เอกสารที่ส่งเล็กกว่าเกณฑ์', A.utf8Bytes(big) > 900000 && A.utf8Bytes(packed) < A.PACK_AT_BYTES);
  t.ok('visit ล่าสุดยังอ่านได้ตรงๆ โดยไม่ต้องคลาย (แอพรุ่นเก่าไม่พัง)', Array.isArray(packed.visits) && packed.visits.some(v => v.id === 'v0') && Array.isArray(packed.patients));
  const back = await A.unpackFromCloud(packed);
  const byId = l => clone(l).sort((a, b) => (a.id < b.id ? -1 : 1));
  t.ok('คลายแล้วได้ visit ครบทุกตัวอักษร', JSON.stringify(byId(back.visits)) === JSON.stringify(byId(visits)) && !('_packed' in back));
  t.ok('คลายแล้ว audit log ครบ', back.auditLog.length === 1000 && back.auditLog[0].id === 'l0');
  const stale = { ...packed, visits: packed.visits.map(v => (v.id === 'v0' ? { ...v, note: 'แก้โดยรุ่นเก่า' } : v)) };
  t.ok('แอพรุ่นเก่าแก้ visit ล่าสุดแล้วเขียนกลับ -> ได้ค่าที่แก้ และ visit เก่ายังครบ', await A.unpackFromCloud(stale).then(d => d.visits.length === 1500 && d.visits.find(v => v.id === 'v0').note));
  const viaNode = await loadSourceData({ collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => clone(packed) }) }) }) });
  t.ok('migration/migrate.js คลายข้อมูลที่บีบอัดก่อนย้าย', viaNode.visits.length === 1500 && viaNode.auditLog.length === 1000);
}
module.exports = { run };
