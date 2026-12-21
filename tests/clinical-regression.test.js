// tests/clinical-regression.test.js — ตรรกะยา/DRP ที่เคยผิด: ยาตีกันซ้ำ, beta-blocker, ยาชื่อการค้า, ป้ายความถี่ยาฉุกเฉิน
const { readApp, extractBlocks } = require('./extract');

const code = extractBlocks(readApp(), [
  'COMMON_MEDICATIONS', 'INHALER_CHECKLISTS', 'DRUG_INTERACTIONS', 'RESP_DRUG_KEYWORDS', 'classifyRespiratoryMed',
  'checkInteractions', 'detectDRP', 'normalizeDrpProblem',
]);
// eslint-disable-next-line no-eval
eval(code + `
global.AppStore = { COMMON_MEDICATIONS, INHALER_CHECKLISTS, DRUG_INTERACTIONS, checkInteractions: undefined };
global.__t = { detectDRP, checkInteractions, classifyRespiratoryMed };
`);
const T = global.__t;
global.AppStore.checkInteractions = T.checkInteractions;
global.window = global.window || {};

const patient = (dx, extra) => ({ id: 'p', diagnosis: dx, comorbidities: [], ...extra });
const visit = (names, extra) => ({ id: 'v', visitDate: '2026-06-01', medications: names.map(name => ({ name })), ...extra });
const dDRP = (...a) => T.detectDRP(...a);
const text = (drps) => drps.map(d => `${d.problemEn} ${d.problemTh}`).join(' | ');

function run(t) {
  // ── ยาตีกันซ้ำ: คู่ยาเดียวกันต้องได้แจ้งเตือนเดียว ──
  const a1 = T.checkInteractions([{ name: 'Salbutamol MDI 100 mcg/dose' }, { name: 'Propranolol 40 mg' }], {});
  t.ok('Salbutamol + Propranolol = แจ้งเตือน 1 รายการ (เดิม 3)', a1.length === 1);
  const a2 = T.checkInteractions([{ name: 'Theophylline 200 mg' }, { name: 'Ciprofloxacin 500 mg' }], {});
  t.ok('Theophylline + Ciprofloxacin = แจ้งเตือน 1 รายการ (เดิม 2)', a2.length === 1);

  // ── การจัดหมวดยาพ่น (ชื่อการค้า/ยาผสม) ──
  const c = (n) => T.classifyRespiratoryMed(n);
  t.ok('Foster = ICS + LABA', c('Foster').ICS && c('Foster').LABA);
  t.ok('Relvar = ICS + LABA', c('Relvar Ellipta').ICS && c('Relvar Ellipta').LABA);
  t.ok('Trimbow = ICS + LABA + LAMA', c('Trimbow').ICS && c('Trimbow').LABA && c('Trimbow').LAMA);
  t.ok('Duaklir = LABA + LAMA', c('Duaklir').LABA && c('Duaklir').LAMA);
  t.ok('beclometasone (สะกด INN) = ICS', c('Beclometasone HFA').ICS);
  t.ok('Ventolin = SABA, Atrovent = SAMA, Combivent = SABA + SAMA', c('Ventolin').SABA && c('Atrovent').SAMA && c('Combivent').SABA && c('Combivent').SAMA);
  t.ok('ยาที่ไม่ใช่ยาระบบหายใจ = ไม่ถูกจัดหมวด', !Object.values(c('Metformin 500 mg')).some(Boolean));

  // ── detectDRP: beta-blocker ──
  const asthmaProp = text(dDRP(visit(['Propranolol 40 mg']), patient('Asthma')));
  t.ok('Propranolol ในหืด = ข้อห้ามเด็ดขาด และไม่ขึ้นคำเตือน cardioselective ซ้อน', /absolute contraindication/i.test(asthmaProp) && !/Cardioselective BB in asthma|Cardioselective BB ในผู้ป่วยหืด/i.test(asthmaProp));
  const asthmaCarv = text(dDRP(visit(['Carvedilol 6.25 mg']), patient('Asthma')));
  t.ok('Carvedilol (non-selective) ในหืด = ข้อห้ามเด็ดขาด', /absolute contraindication/i.test(asthmaCarv));
  const asthmaMeto = text(dDRP(visit(['Metoprolol 50 mg']), patient('Asthma')));
  t.ok('Metoprolol (cardioselective) ในหืด = เตือนระวัง ไม่ใช่ข้อห้ามเด็ดขาด', !/absolute contraindication/i.test(asthmaMeto) && /Cardioselective/i.test(asthmaMeto));

  // ── detectDRP: ยาที่พิมพ์เอง/ชื่อการค้า ──
  const copdFree = dDRP(visit(['Spiriva'], { exacerbation: { countThisYear: 2 } }), patient('COPD'));
  t.ok('COPD ≥2 exacerbation ที่ใช้ "Spiriva" (LAMA พิมพ์เอง) ไม่ถูกเตือนว่าขาด LABA/LAMA', !/no LABA|LABA.*LAMA.*ขาด|ไม่มี LABA/i.test(text(copdFree)) && !copdFree.some(d => d.code === 'P1.2' && /LABA\/LAMA/i.test(d.problemEn)));
  const asthmaSabaFree = text(dDRP(visit(['Ventolin']), patient('Asthma')));
  t.ok('หืดที่ใช้ "Ventolin" (SABA พิมพ์เอง) อย่างเดียว ถูกตรวจพบว่าไม่มี controller', /SABA-only|without ICS/i.test(asthmaSabaFree));
  const asthmaOk = text(dDRP(visit(['Symbicort Turbuhaler', 'Ventolin']), patient('Asthma')));
  t.ok('หืดที่ใช้ Symbicort + Ventolin ไม่ถูกตรวจว่า SABA อย่างเดียว', !/SABA-only|without ICS/i.test(asthmaOk));

  // ── รอบ 21/12: ผลข้างเคียงจากรอบก่อน + รูปแบบยาที่ไม่ใช่ยาพ่นสูด ──
  t.ok('Salbutamol + Propranolol: ยังคงข้อความ "ห้ามใช้ร่วมกัน" หลังรวมกฎซ้ำ', T.checkInteractions([{ name: 'Salbutamol MDI 100 mcg/dose' }, { name: 'Propranolol 40 mg' }], {})[0].action.includes('⛔'));
  const cc = (n) => T.classifyRespiratoryMed(n);
  t.ok('สเปรย์พ่นจมูก (Beclomethasone/Fluticasone/Budesonide nasal) ไม่ใช่ ICS แบบสูด', !cc('Beclomethasone nasal spray').ICS && !cc('Fluticasone nasal spray').ICS && !cc('Budesonide nasal').ICS);
  t.ok('Salbutamol เม็ด/น้ำ และ Terbutaline เม็ด ไม่ใช่ SABA แบบสูด', !cc('Salbutamol 2 mg tab').SABA && !cc('Salbutamol syrup').SABA && !cc('Terbutaline 2.5 mg tab').SABA);
  t.ok('ยาพ่นสูดที่มีคำว่า MDI/nebule ยังจัดหมวดถูก', cc('Salbutamol MDI 100 mcg/dose').SABA && cc('Salbutamol nebule 2.5 mg').SABA);
  t.ok('หืดที่ใช้ Ventolin + สเปรย์จมูกสเตียรอยด์ ยังถูกตรวจว่า SABA อย่างเดียว (ไม่มี controller สูด)', /SABA-only|without ICS/i.test(text(dDRP(visit(['Ventolin', 'Beclomethasone nasal spray']), patient('Asthma')))));
  t.ok('หืดที่ใช้ Salbutamol เม็ดอย่างเดียว ไม่ถูกนับเป็นยาพ่น SABA', !/SABA-only/i.test(text(dDRP(visit(['Salbutamol 2 mg tab']), patient('Asthma')))));
}
module.exports = { run };
