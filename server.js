const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 3000;
const APP_DIR = __dirname;
// เดิมชี้ไปที่ 'app.html' ซึ่งไม่มีอยู่จริงในโปรเจกต์นี้เลย (ไฟล์จริงคือ RxClinic.html) — ทำให้ทุกครั้งที่
// รัน server.js ผ่าน launcher (RxClinic.bat -> RxClinic-Launcher.vbs -> node.exe server.js) จะเจอ error
// "Cannot load app.html" (500) ทันที เปิด Chrome ไปที่ localhost:3000 แล้วเจอหน้า error อ่านไม่รู้เรื่อง
// โดยไม่มีสาเหตุชัดเจนสำหรับผู้ใช้คลินิกที่ไม่ใช่สายเทคนิค
const HTML_FILE = path.join(APP_DIR, 'RxClinic.html');

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

console.log(`Serving from: ${APP_DIR}`);
console.log(`HTML file: ${HTML_FILE}`);

// ไฟล์ที่หน้าเว็บอ้างถึง (ไอคอน/manifest/service worker) — เดิม server ตอบเฉพาะ "/" ทำให้ไอคอนและ splash พังบน localhost
const STATIC_FILES = {
  '/manifest.json': ['manifest.json', 'application/manifest+json; charset=utf-8'],
  '/sw.js': ['sw.js', 'text/javascript; charset=utf-8'],
  '/icon-192.png': ['icon-192.png', 'image/png'],
  '/icon-512.png': ['icon-512.png', 'image/png'],
  '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png'],
  '/favicon.ico': ['favicon.ico', 'image/x-icon'],
};

const server = http.createServer((req, res) => {
  const pathname = (req.url || '/').split('?')[0];
  if (pathname === '/' || pathname === '/index.html') {
    fs.readFile(HTML_FILE, 'utf8', (err, data) => {
      if (err) {
        console.error('Error reading RxClinic.html:', err);
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Error: Cannot load RxClinic.html\n' + err.message);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
  } else if (STATIC_FILES[pathname]) {
    const [file, type] = STATIC_FILES[pathname];
    fs.readFile(path.join(APP_DIR, file), (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': type });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// ผูกกับเครื่องนี้เท่านั้น (127.0.0.1) — เดิม 0.0.0.0 เปิดให้ทุกเครื่องในเครือข่ายคลินิกเปิดแอพ (มีค่า Firebase config ฝังอยู่) ได้
server.listen(PORT, '127.0.0.1', () => {
  console.log(`✓ Server ready at http://localhost:${PORT}/`);
  console.log(`✓ Press Ctrl+C to stop`);
});
