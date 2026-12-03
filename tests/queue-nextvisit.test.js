// tests/queue-nextvisit.test.js — นัดที่ถูกแทนที่ด้วย visit ใหม่ไม่ควรโผล่ในคิววันเก่า (latestPriorNextVisit)
const { readApp, extractBlocks } = require('./extract');
const code = extractBlocks(readApp(), ['latestPriorNextVisit']);
// eslint-disable-next-line no-eval
const { latestPriorNextVisit } = eval(`(function(){ ${code}; return { latestPriorNextVisit }; })()`);

function run(t) {
  const v = (visitDate, nextVisit) => ({ visitDate, nextVisit });
  const visits = [v('2026-01-05', '2026-04-05'), v('2026-02-10', '2026-05-10')];
  t.ok('นัด 05/04 ถูกแทนที่ด้วย visit 10/02 (นัดใหม่ 10/05) -> วันที่ 05/04 ไม่ใช่วันนัดแล้ว', latestPriorNextVisit(visits, '2026-04-05') !== '2026-04-05');
  t.ok('วันที่ 10/05 ยังเป็นวันนัดตาม visit ล่าสุด', latestPriorNextVisit(visits, '2026-05-10') === '2026-05-10');
  t.ok('ก่อน visit ที่ 2 (วันที่ 2026-02-01) นัดของ visit แรกยังมีผล', latestPriorNextVisit(visits, '2026-02-01') === '2026-04-05');
  t.ok('ผู้ป่วยไม่มี visit -> null', latestPriorNextVisit([], '2026-04-05') === null);
  t.ok('visit ในวันนั้นเอง (เช็กอิน) ไม่ทำให้นัดหาย', latestPriorNextVisit([v('2026-01-05', '2026-04-05'), v('2026-04-05', '2026-07-05')], '2026-04-05') === '2026-04-05');
}
module.exports = { run };
