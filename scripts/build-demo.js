// สร้างหน้าโหมดฝึก /demo/ จากหน้าแอพที่ build แล้ว — โค้ดแอพชุดเดียวกัน แต่ไม่มี Firebase และไม่มีรหัสเชื่อมต่อ
// ใช้: node scripts/build-demo.js <_site/index.html> <_site/demo/index.html>
const fs = require('fs');
const path = require('path');

function buildDemo(html) {
  const swap = (re, to, what) => { const out = html.replace(re, to); if (out === html) throw new Error('build-demo: ไม่พบ ' + what); html = out; };
  const js = fs.readFileSync(path.join(__dirname, '../demo/demo.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '../demo/demo.css'), 'utf8');
  if (/<\/script/i.test(js)) throw new Error('build-demo: demo.js มี </script');
  swap(/<script src="https:\/\/www\.gstatic\.com\/firebasejs\/[^"]*"><\/script>\s*/g, '', 'Firebase SDK');
  swap(/<!-- Auto-inject Firebase config -->\s*<script>[\s\S]*?<\/script>/, '', 'Firebase config');
  swap(/<link rel="manifest"[^>]*>\s*/, '', 'manifest');
  swap("if ('serviceWorker' in navigator) {", 'if (false) {', 'service worker');
  html = html.replace(/(["'])(icon-192\.png|icon-512\.png|favicon\.ico|apple-touch-icon\.png)\1/g, '$1../$2$1');
  // connect-src 'none': เบราว์เซอร์ปฏิเสธทุกคำขอที่จะส่งข้อมูลออกจากหน้านี้ แม้โค้ดส่วนไหนจะพยายามก็ตาม
  // สคริปต์โหมดฝึกต้องเป็นตัวแรกสุด ก่อนสคริปต์ใดของแอพจะแตะ localStorage
  swap(/<head>/, () => `<head>\n<meta http-equiv="Content-Security-Policy" content="connect-src 'none'" />\n<meta name="robots" content="noindex" />\n<script>\n${js}\n</script>`, '<head>');
  swap(/<\/head>/, () => `<style>\n${css}\n</style>\n</head>`, '</head>');
  const leak = html.match(/firebasejs|AIza[0-9A-Za-z_-]{20,}|rxcopdasthmaclinic/);
  if (leak) throw new Error('build-demo: ยังมีร่องรอยการเชื่อมต่อจริง: ' + leak[0]);
  if (html.indexOf("var PREFIX = 'rxdemo:'") > html.indexOf('copd_theme_v1\')')) throw new Error('build-demo: สคริปต์แยกพื้นที่เก็บข้อมูลไม่ได้อยู่ก่อนแอพ');
  return html;
}
module.exports = { buildDemo };

if (require.main === module) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) { console.error('usage: node scripts/build-demo.js <built.html> <out.html>'); process.exit(1); }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, buildDemo(fs.readFileSync(input, 'utf8')));
  console.log('demo -> ' + output);
}
