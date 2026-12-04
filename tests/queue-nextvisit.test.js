// tests/queue-nextvisit.test.js — นัดที่ถูกแทนที่ด้วย visit ใหม่ไม่ควรโผล่ในคิววันเก่า (latestPriorNextVisit)
const { readApp, extractBlocks } = require('./extract');
const code = extractBlocks(readApp(), ['latestPriorNextVisit', 'addMonthsClamped']);
// eslint-disable-next-line no-eval
const { latestPriorNextVisit, addMonthsClamped } = eval(`(function(){ ${code}; return { latestPriorNextVisit, addMonthsClamped }; })()`);

function run(t) {
  const v = (visitDate, nextVisit) => ({ visitDate, nextVisit });
  const visits = [v('2026-01-05', '2026-04-05'), v('2026-02-10', '2026-05-10')];
  t.ok('นัด 05/04 ถูกแทนที่ด้วย visit 10/02 (นัดใหม่ 10/05) -> วันที่ 05/04 ไม่ใช่วันนัดแล้ว', latestPriorNextVisit(visits, '2026-04-05') !== '2026-04-05');
  t.ok('วันที่ 10/05 ยังเป็นวันนัดตาม visit ล่าสุด', latestPriorNextVisit(visits, '2026-05-10') === '2026-05-10');
  t.ok('ก่อน visit ที่ 2 (วันที่ 2026-02-01) นัดของ visit แรกยังมีผล', latestPriorNextVisit(visits, '2026-02-01') === '2026-04-05');
  t.ok('ผู้ป่วยไม่มี visit -> null', latestPriorNextVisit([], '2026-04-05') === null);
  t.ok('visit ในวันนั้นเอง (เช็กอิน) ไม่ทำให้นัดหาย', latestPriorNextVisit([v('2026-01-05', '2026-04-05'), v('2026-04-05', '2026-07-05')], '2026-04-05') === '2026-04-05');
}

function runMonths(t) {
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  t.ok('31 ส.ค. + 1 เดือน = 30 ก.ย. (ไม่ล้นเป็น 1 ต.ค.)', iso(addMonthsClamped(new Date(2026, 7, 31), 1)) === '2026-09-30');
  t.ok('30 พ.ย. + 3 เดือน = 28 ก.พ. (ปีไม่อธิกสุรทิน)', iso(addMonthsClamped(new Date(2026, 10, 30), 3)) === '2027-02-28');
  t.ok('29 ก.พ. 2028 + 12 เดือน = 28 ก.พ. 2029', iso(addMonthsClamped(new Date(2028, 1, 29), 12)) === '2029-02-28');
  t.ok('31 ส.ค. - 6 เดือน = 28 ก.พ. (ไม่ใช่ 3 มี.ค.)', iso(addMonthsClamped(new Date(2026, 7, 31), -6)) === '2026-02-28');
  t.ok('วันที่ปกติไม่เปลี่ยนวัน', iso(addMonthsClamped(new Date(2026, 0, 15), 1)) === '2026-02-15');
}
const _run = run;
module.exports = { run: (t) => { _run(t); runMonths(t); } };
