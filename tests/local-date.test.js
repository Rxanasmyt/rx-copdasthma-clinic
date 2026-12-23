// tests/local-date.test.js — "วันนี้" ต้องเป็นวันตามเวลาไทย ไม่ใช่ UTC (ช่วง 00:00-07:00 น. เคยได้วันเมื่อวาน)
const { execFileSync } = require('child_process');
const { readApp, extractBlocks } = require('./extract');
const src = readApp();
const run = t => {
  const code = extractBlocks(src, ['fmtDMY', 'fmtDatesInText']) + `
    const RX_DATE_BUDDHIST = true;
    const early = new Date('2026-12-23T18:30:00Z');
    console.log(JSON.stringify([isoLocal(early), early.toISOString().slice(0, 10), isoLocal(new Date('2026-01-05')), fmtDatesInText('สร้าง Visit 2026-10-20 (x)')]));`;
  const [local, utc, pad, text] = JSON.parse(execFileSync(process.execPath, ['-e', code], { env: { ...process.env, TZ: 'Asia/Bangkok' } }).toString());
  t.ok('ตี 1 ครึ่งของวันที่ 24 ในไทย ได้วันที่ 24 (เดิม UTC ให้วันที่ 23)', local === '2026-12-24' && utc === '2026-12-23');
  t.ok('เติมศูนย์เดือนและวัน', pad === '2026-01-05');
  t.ok('วันที่ ISO ในข้อความ audit log แสดงเป็น วว/ดด/ปปปป', text === 'สร้าง Visit 20/10/2569 (x)');
  const babel = src.split('<script type="text/babel">').slice(1).join('\n');
  t.ok('ไม่มีที่ไหนหา "วันนี้" จาก UTC อีก', !/new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/.test(babel));
};
module.exports = { run };
