// tests/inhaler-brought.test.js — ตรรกะเก็บ/ตัดรายการ "ยาพ่นที่นำมา" (หน้า นำยาพ่นมาด้วย)
const { readApp, extractBlocks } = require('./extract');

const src = readApp();
const code = extractBlocks(src, ['ibLocalISO', 'inhalerBroughtId', 'upsertInhalerBrought']);
// eslint-disable-next-line no-eval
const { ibLocalISO, inhalerBroughtId, upsertInhalerBrought } = eval(`(function(){ ${code}; return { ibLocalISO, inhalerBroughtId, upsertInhalerBrought }; })()`);

function run(t) {
  t.ok('ibLocalISO: ใช้ส่วนของเวลาท้องถิ่น (ไม่ใช่ UTC)', ibLocalISO(new Date(2026, 11, 2, 0, 30)) === '2026-12-02');
  t.ok('inhalerBroughtId = date_patientId', inhalerBroughtId('2026-12-02', 'p1') === '2026-12-02_p1');

  const today = '2026-12-02';
  const mk = (date, pid, names) => ({ id: inhalerBroughtId(date, pid), date, patientId: pid, items: names.map(name => ({ name })) });
  const a = mk('2026-12-02', 'p1', ['Symbicort']);
  let list = upsertInhalerBrought([], a, today);
  t.ok('upsert: เพิ่มรายการใหม่', list.length === 1 && list[0].id === a.id);

  const a2 = mk('2026-12-02', 'p1', ['Symbicort', 'Ventolin']);
  list = upsertInhalerBrought(list, a2, today);
  t.ok('upsert: ผู้ป่วยเดิมวันเดิมถูกแทนที่ ไม่ซ้ำ', list.length === 1 && list[0].items.length === 2);

  const b = mk('2026-12-02', 'p2', ['Spiriva']);
  list = upsertInhalerBrought(list, b, today);
  t.ok('upsert: ผู้ป่วยคนละคนวันเดียวกันอยู่ด้วยกัน', list.length === 2);

  const old = mk('2026-07-01', 'p3', ['Old']);       // > 120 วันก่อน 2026-12-02
  const recent = mk('2026-09-01', 'p4', ['Recent']); // ~92 วัน
  list = upsertInhalerBrought([old, recent], mk('2026-12-02', 'p5', ['X']), today);
  t.ok('upsert: ตัดรายการเก่าเกิน 120 วันทิ้ง เก็บรายการที่ใหม่กว่า', !list.some(r => r.id === old.id) && list.some(r => r.id === recent.id));
  t.ok('upsert: รับ records เป็น undefined ได้', upsertInhalerBrought(undefined, a, today).length === 1);
}

module.exports = { run };
