// tests/misfiled-visits.test.js — หา visit ที่บันทึกผิดแฟ้ม และกันไม่ให้ฟอร์มเดิมถูกใช้ต่อกับผู้ป่วยคนใหม่
const { readApp, extractBlocks } = require('./extract');
const src = readApp();
// eslint-disable-next-line no-eval
const { findMisfiledVisits } = eval(`(function(){ ${extractBlocks(src, ['findMisfiledVisits'])}; return { findMisfiledVisits }; })()`);
function run(t) {
  const patients = [{ id: 'A' }, { id: 'B' }];
  const visits = [{ id: 'ok', patientId: 'A' }, { id: 'bad', patientId: 'A' }, { id: 'over', patientId: 'A' }];
  const auditLog = [
    { action: 'create-visit', visitId: 'ok', patientId: 'A' }, { action: 'create-visit', visitId: 'bad', patientId: 'B' },
    { action: 'edit-visit', visitId: 'over', patientId: 'B' }, { action: 'create-visit', visitId: 'over', patientId: 'A' },
    { action: 'create-visit', visitId: 'deleted', patientId: 'B' }, { action: 'edit-patient', patientId: 'B' },
  ];
  const ids = d => findMisfiledVisits(d).map(x => x.visit.id).join();
  t.ok('พบเฉพาะ visit ที่ผู้ป่วยบนจอไม่ตรงกับแฟ้ม ทั้งแบบสร้างใหม่และทับของเดิม', ids({ patients, visits, auditLog }) === 'bad,over');
  t.ok('กดตรวจแล้ว รายการนั้นหายไป', ids({ patients, visits, auditLog: [{ action: 'misfiled-reviewed', visitId: 'bad' }, ...auditLog] }) === 'over');
  t.ok('ข้อมูลว่าง/ไม่มี audit log ไม่พัง', findMisfiledVisits({}).length === 0);
  t.ok('VisitForm ผูก key กับผู้ป่วยและ visit', /<VisitForm key=\{`\$\{selectedPtId\}_\$\{editVisitId/.test(src));
}
module.exports = { run };
