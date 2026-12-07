// tests/tint.test.js — tint(): สีจางที่ใช้ได้ทั้งสี hex และสีธีม var(--c-*) (เดิม `${color}15` ใช้ไม่ได้กับ var())
const { readApp, extractBlocks } = require('./extract');
const code = extractBlocks(readApp(), ['tint']);
// eslint-disable-next-line no-eval
const { tint } = eval(`(function(){ ${code}; return { tint }; })()`);

function run(t) {
  t.ok('hex + alpha ต่อท้ายตรงๆ', tint('#DC2626', '15') === '#DC262615');
  t.ok('สีธีม var() -> color-mix (ไม่ต่อสตริงเป็น var(...)15)', /^color-mix\(in srgb, var\(--c-low\) \d+%, transparent\)$/.test(tint('var(--c-low)', '30')));
  t.ok('alpha 0x30 ~ 19%', tint('var(--c-low)', '30').includes(' 19%'));
  t.ok('alpha 0x08 ~ 3%', tint('var(--c-high)', '08').includes(' 3%'));
  t.ok('ไม่ผลิต "var(...)NN" ที่ใช้ไม่ได้', !/\)[0-9A-Fa-f]{2}$/.test(tint('var(--c-medium)', '40')));
}
module.exports = { run };
