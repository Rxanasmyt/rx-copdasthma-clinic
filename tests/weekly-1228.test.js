// tests/weekly-1228.test.js — ตัวเลขที่ตรวจพบว่าผิดในรอบ 28/12/2569
const fs = require('fs'); const path = require('path');
const { readApp, extractBlocks } = require('./extract');
const src = readApp();
// eslint-disable-next-line no-eval
const { sumExacerbations, calculateKPIs } = eval(`(function(){ const window = { computeDRPWorklist: () => [{ status: 'resolved' }, { status: 'open' }] };
  ${extractBlocks(src, ['sumExacerbations', 'calculateKPIs'])}; return { sumExacerbations, calculateKPIs }; })()`);
function run(t) {
  const ex = (patientId, visitDate, n, adherence) => ({ patientId, visitDate, exacerbation: { countThisYear: n }, adherence });
  t.ok('กำเริบรวม: คนเดียวมา 2 ครั้งในเดือน นับจาก visit ล่าสุดครั้งเดียว', sumExacerbations([ex('a', '2026-12-01', 3), ex('a', '2026-12-20', 3), ex('b', '2026-12-05', 1)]) === 4);
  t.ok('กำเริบรวม: รายการว่าง', sumExacerbations([]) === 0);
  const k = calculateKPIs({ patients: [{ id: 'a' }, { id: 'b' }], drpTracker: {}, visits: [ex('a', '2026-12-01', 3, { score: 2, assessed: true }), ex('a', '2026-12-20', 3, { score: 0, assessed: false })] });
  t.ok('Adherence เฉลี่ยไม่นับครั้งที่ยังไม่ประเมิน', k.avgAdherence === '2.0');
  t.ok('อัตรากำเริบหารด้วยผู้ป่วยที่มี visit', k.exacerbRate === '3.00');
  t.ok('DRP Resolution มาจาก DRP Tracker', k.drpResolutionRate === '50');
  // Code.gs: ป้ายเดือนย้อนหลัง 12 เดือนต้องไม่ซ้ำ แม้รันวันที่ 31
  const gs = fs.readFileSync(path.join(__dirname, '..', 'gas-sync', 'Code.gs'), 'utf8');
  const line = gs.match(/const d = new Date\(\);[^\n]*setMonth[^\n]*/)[0].replace('new Date()', 'new Date(2026, 11, 31)');
  // eslint-disable-next-line no-new-func
  const months = Array.from({ length: 12 }, (_, m) => new Function('m', line + ' return d.getFullYear() + "-" + (d.getMonth() + 1);')(m));
  t.ok('กราฟรายเดือนใน Google Sheet ครบ 12 เดือนไม่ซ้ำ เมื่อรันวันที่ 31', new Set(months).size === 12 && months[0] === '2026-1' && months[11] === '2026-12');
  const donut = src.slice(src.indexOf('function DonutChart('), src.indexOf('function VisitTrendBars('));   // extractBlock ตัดฟังก์ชันที่รับพารามิเตอร์แบบ destructure ไม่ได้
  t.ok('กราฟวงกลมแปลงตัวแปรสีก่อนวาดบน canvas', /getPropertyValue/.test(donut) && /strokeStyle = ink\(seg\.color\)/.test(donut) && !/strokeStyle = (seg\.color|C\.)/.test(donut));
}
module.exports = { run };
