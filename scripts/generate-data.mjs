// Generates the hardcoded demo data (public/data/*.json) deterministically.
// Every figure the app shows is computed from these files, so the numbers are internally consistent.
// All names, doctors, registration numbers and rates are fictitious sample data.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
mkdirSync(OUT, { recursive: true });

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20270101);
const r = (a, b) => a + rnd() * (b - a);
const ri = (a, b) => Math.floor(r(a, b + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const round2 = (n) => Math.round(n * 100) / 100;
const pad = (n, w) => String(n).padStart(w, '0');

const TODAY = '2027-01-01';
const NOW = '15:00';
const D = (s) => new Date(s + 'T00:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);
const add = (s, n) => iso(new Date(D(s).getTime() + n * 864e5));
const eom = (y, m) => iso(new Date(Date.UTC(y, m, 0))); // m is 1-12
const eomFrom = (s, months) => { const d = D(s); return eom(d.getUTCFullYear(), d.getUTCMonth() + 1 + months); };
const diffDays = (a, b) => Math.round((D(a) - D(b)) / 864e5);

const shop = { name: 'Luqmaan Pharmacy', address: 'Chauraha Hathi Khana, Rampur', owner: 'Mohsin Raza Khan', gstin: '09XXXXX0000X1ZX (sample)', drugLicense: 'RAM/20B/SAMPLE (sample)', demoDate: TODAY, demoTime: NOW };

const suppliers = [
  { id: 'S1', name: 'Apex Pharma', city: 'Rampur', prefix: 'AP', creditDays: 15, minOrder: 5000, returnWindowDays: 60, acceptExpiredDays: 90 },
  { id: 'S2', name: 'Medico Distributors', city: 'Moradabad', prefix: 'MD', creditDays: 30, minOrder: 10000, returnWindowDays: 90, acceptExpiredDays: 60 },
  { id: 'S3', name: 'Sri Ganesh Agencies', city: 'Bareilly', prefix: 'SG', creditDays: 7, minOrder: 3000, returnWindowDays: 45, acceptExpiredDays: 30 },
];

// name, salt, maker, pack, mrp, gst, schedule, rack, weekly sales (drives demand), extras
const RAW = [
  ['Dolo 650 Tablet', 'Paracetamol 650 mg', 'Micro Labs', '15 tablets', 32.0, 5, '', 'A-1', 48],
  ['Crocin Advance 500', 'Paracetamol 500 mg', 'GSK', '15 tablets', 20.5, 5, '', 'A-1', 20],
  ['Augmentin 625 Duo', 'Amoxicillin 500 + Clavulanic Acid 125', 'GSK', '10 tablets', 204.0, 5, 'H', 'B-2', 9],
  ['Pantop 40', 'Pantoprazole 40 mg', 'Aristo', '15 tablets', 158.0, 5, 'H', 'B-1', 22],
  ['Azithral 500', 'Azithromycin 500 mg', 'Alembic', '5 tablets', 119.5, 5, 'H', 'B-2', 11],
  ['Taxim-O 200', 'Cefixime 200 mg', 'Alkem', '10 tablets', 112.0, 5, 'H1', 'B-3', 10],
  ['Levoflox 500', 'Levofloxacin 500 mg', 'Cipla', '5 tablets', 96.0, 5, 'H1', 'B-3', 6],
  ['Alprax 0.25', 'Alprazolam 0.25 mg', 'Torrent', '10 tablets', 24.0, 5, 'H1', 'LOCK-1', 6],
  ['Glycomet 500 SR', 'Metformin 500 mg', 'USV', '20 tablets', 28.0, 5, 'H', 'C-2', 35],
  ['Telma 40', 'Telmisartan 40 mg', 'Glenmark', '15 tablets', 231.0, 5, 'H', 'C-2', 17],
  ['Amlokind 5', 'Amlodipine 5 mg', 'Mankind', '15 tablets', 46.0, 5, 'H', 'C-2', 19],
  ['Thyronorm 50 mcg', 'Thyroxine 50 mcg', 'Abbott', '100 tablets', 215.0, 5, 'H', 'C-3', 7],
  ['Ecosprin 75', 'Aspirin 75 mg', 'USV', '14 tablets', 5.6, 5, '', 'A-3', 21],
  ['Okacet 10', 'Cetirizine 10 mg', 'Cipla', '10 tablets', 18.5, 5, '', 'A-2', 14],
  ['Allegra 120', 'Fexofenadine 120 mg', 'Sanofi', '10 tablets', 212.0, 5, '', 'A-2', 5],
  ['Shelcal 500', 'Calcium + Vitamin D3', 'Torrent', '15 tablets', 115.0, 12, '', 'D-1', 13],
  ['Becosules', 'Vitamin B-complex + C', 'Pfizer', '20 capsules', 46.0, 12, '', 'D-1', 15],
  ['Limcee 500 Chewable', 'Vitamin C 500 mg', 'Abbott', '15 tablets', 25.0, 12, '', 'D-1', 18],
  ['Zincovit', 'Multivitamin + Zinc', 'Apex Labs', '15 tablets', 110.0, 12, '', 'D-2', 9],
  ['Electral ORS', 'Oral rehydration salts', 'FDC', '21.8 g sachet', 21.0, 5, '', 'E-1', 26],
  ['Volini Gel', 'Diclofenac gel', 'Sun Pharma', '30 g tube', 98.0, 12, '', 'E-2', 8],
  ['Moov Ointment', 'Pain relief ointment', 'Reckitt', '25 g tube', 129.0, 12, '', 'E-2', 6],
  ['Betadine Ointment 5%', 'Povidone iodine', 'Win-Medicare', '20 g tube', 103.0, 12, '', 'E-2', 7],
  ['Dettol Antiseptic Liquid', 'Chloroxylenol', 'Reckitt', '250 ml', 131.0, 18, '', 'F-1', 5],
  ['Savlon Antiseptic Liquid', 'Chlorhexidine + Cetrimide', 'ITC', '200 ml', 90.0, 18, '', 'F-1', 4],
  ['Benadryl Cough Formula', 'Diphenhydramine + Ammonium chloride', 'Kenvue', '150 ml', 145.0, 12, '', 'F-2', 9],
  ['Ascoril LS Syrup', 'Levosalbutamol + Ambroxol + Guaifenesin', 'Glenmark', '100 ml', 123.0, 12, 'H', 'F-2', 8],
  ['Digene Gel', 'Magaldrate + Simethicone', 'Abbott', '200 ml', 132.0, 12, '', 'F-2', 10],
  ['Omez 20', 'Omeprazole 20 mg', "Dr. Reddy's", '10 capsules', 62.0, 5, 'H', 'B-1', 16],
  ['Zerodol-SP', 'Aceclofenac + Paracetamol + Serratiopeptidase', 'Ipca', '10 tablets', 121.0, 5, 'H', 'B-4', 12],
  ['Combiflam', 'Ibuprofen + Paracetamol', 'Sanofi', '20 tablets', 44.0, 5, '', 'A-3', 24],
  ['Ciplox 500', 'Ciprofloxacin 500 mg', 'Cipla', '10 tablets', 79.0, 5, 'H', 'B-3', 6],
  ['Ondem 4', 'Ondansetron 4 mg', 'Alkem', '10 tablets', 35.0, 5, 'H', 'B-4', 8],
  ['Mixtard 30 Insulin', 'Human insulin 100 IU/ml', 'Novo Nordisk', '10 ml vial', 172.0, 5, 'H', 'FRIDGE-1', 4, { coldChain: true }],
  ['Glucon-D', 'Glucose powder', 'Zydus', '200 g', 68.0, 18, '', 'F-3', 9],
  ['Accu-Chek Active Strips', 'Blood glucose test strips', 'Roche', '50 strips', 999.0, 12, '', 'G-1', 3],
  ['Surgical Mask 3-ply', 'Disposable face mask', 'Generic', 'pack of 10', 50.0, 5, '', 'G-2', 6],
];

const items = RAW.map((a, i) => {
  const [name, salt, maker, pack, mrp, gst, schedule, rack, weekly, extra] = a;
  const n = rnd() < 0.55 ? 3 : 2;
  const sids = [...suppliers.map((s) => s.id)].sort(() => rnd() - 0.5).slice(0, n);
  const base = mrp * r(0.66, 0.76);
  const rates = sids.sort().map((supplierId) => {
    const sch = rnd() < 0.25 ? pick([{ paid: 10, free: 1 }, { paid: 5, free: 1 }]) : { paid: 1, free: 0 };
    return { supplierId, rate: round2(base * r(0.96, 1.04)), paid: sch.paid, free: sch.free };
  });
  return { id: i + 1, name, salt, maker, pack, hsn: '3004', gst, schedule, mrp, rack, minStock: Math.max(2, Math.round(weekly * 1.2)), ...(extra || {}), rates, _weekly: weekly };
});
const eff = (rt) => (rt.rate * rt.paid) / (rt.paid + rt.free);

// ---- batches (current stock) ----
const PLANT = {
  'Okacet 10': { exp: ['2026-09-30', '2026-12-31'], qty: [6, 15], recv: [-230, -70] },
  'Augmentin 625 Duo': { exp: ['2027-01-31', '2027-10-31'], qty: [10, 16] },
  'Ecosprin 75': { exp: ['2027-01-31', '2027-11-30'], qty: [40, 30] },
  'Azithral 500': { exp: ['2027-03-31', '2027-11-30'], qty: [12, 14] },
  'Taxim-O 200': { exp: ['2027-02-28', '2027-12-31'], qty: [8, 18] },
  'Electral ORS': { exp: ['2027-02-28'], qty: [8] },
  'Thyronorm 50 mcg': { exp: ['2027-08-31'], qty: [5] },
  'Volini Gel': { exp: ['2028-01-31'], qty: [5] },
};
const batches = [];
let bc = 0;
for (const it of items) {
  const p = PLANT[it.name];
  let qtys, exps;
  if (p) { qtys = p.qty; exps = p.exp; }
  else {
    const total = Math.max(it.minStock + 2, Math.round(it._weekly * r(4.5, 9)));
    if (rnd() < 0.55) {
      const q1 = Math.max(1, Math.round(total * r(0.3, 0.4)));
      qtys = [q1, total - q1];
      const e1 = eomFrom(TODAY, ri(5, 13));
      exps = [e1, eomFrom(e1, ri(6, 10))];
    } else { qtys = [total]; exps = [eomFrom(TODAY, ri(6, 16))]; }
  }
  qtys.forEach((qty, idx) => {
    const rt = idx === 1 && rnd() < 0.6 ? [...it.rates].sort((a, b) => eff(a) - eff(b))[0] : pick(it.rates);
    const recvAgo = p && p.recv ? -p.recv[idx] : idx === 0 ? ri(45, 120) : qtys.length === 1 ? ri(5, 40) : ri(2, 26);
    const receivedQty = qty + (idx === 0 ? ri(Math.round(it._weekly * 0.5), Math.round(it._weekly * 3)) : ri(0, Math.max(1, Math.round(it._weekly))));
    batches.push({
      id: 'B' + pad(++bc, 4), itemId: it.id,
      batchNo: it.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() + ri(2401, 2610),
      expiry: exps[idx], qty, receivedQty, receivedOn: add(TODAY, -recvAgo),
      cost: round2(eff(rt) * r(0.98, 1.02)), supplierId: rt.supplierId,
    });
  });
}

// ---- customers & prescribers ----
const areas = ['Civil Lines', 'Shahabad Gate', 'Hathi Khana', 'Rajdwara', 'Ganj', 'Kothi Road'];
const customers = ['Imran Ali', 'Farhan Siddiqui', 'Shabana Begum', 'Rashid Hussain', 'Nasreen Fatima', 'Arif Qureshi', 'Meena Gupta', 'Suresh Saxena', 'Zainab Khan', 'Deepak Verma']
  .map((name, i) => ({ id: 'C' + pad(i + 1, 3), name, area: pick(areas) }));
const doctors = [['Dr. A. Khan', 2019], ['Dr. P. Verma', 2011], ['Dr. S. Gupta', 2015], ['Dr. R. Ansari', 2008], ['Dr. N. Saxena', 2017], ['Dr. M. Siddiqui', 2013]]
  .map(([n, y]) => ({ name: n, regNo: `UPMC-${y}-${pad(ri(1000, 99999), 5)}` }));
const patientNames = ['Mohan Lal', 'Sunita Devi', 'Rekha Singh', 'Abdul Rahim', 'Gulshan Bano', 'Vijay Kumar', 'Shamim Ahmad', 'Poonam Rani', 'Irfan Mirza', 'Kavita Sharma', 'Naeem Khan', 'Asha Rani', 'Sabir Ali', 'Lata Devi', 'Yusuf Ansari', 'Rukhsar Jahan', 'Ramesh Chandra', 'Haseena Khatoon'];

// ---- sales: last 28 days ----
const totalWeight = items.reduce((s, i) => s + i._weekly, 0);
const pickItem = (exclude) => { for (;;) { let x = rnd() * totalWeight; for (const it of items) { x -= it._weekly; if (x <= 0) { if (!exclude.has(it.id)) return it; break; } } } };
const byItem = new Map(items.map((i) => [i.id, batches.filter((b) => b.itemId === i.id)]));
const invoices = [];
let seq = 0;
const days = Array.from({ length: 28 }, (_, k) => add(TODAY, -27 + k));
for (const date of days) {
  const isToday = date === TODAY;
  const n = isToday ? ri(24, 28) : ri(44, 60);
  const times = Array.from({ length: n }, () => { const lo = 9 * 60, hi = isToday ? 15 * 60 : 21 * 60 + 30; const m = ri(lo, hi); return `${pad(Math.floor(m / 60), 2)}:${pad(m % 60, 2)}`; }).sort();
  for (const time of times) {
    const k = pick([1, 1, 1, 2, 2, 2, 3, 3, 4]);
    const used = new Set(); const lines = [];
    for (let j = 0; j < k; j++) {
      const it = pickItem(used); used.add(it.id);
      const ok = byItem.get(it.id).filter((b) => b.receivedOn <= date && b.expiry >= date).sort((a, b) => a.expiry.localeCompare(b.expiry));
      if (!ok.length) continue;
      lines.push({ itemId: it.id, batchId: ok[0].id, qty: pick([1, 1, 1, 2, 2, 3]), mrp: it.mrp, gst: it.gst });
    }
    if (!lines.length) continue;
    const credit = rnd() < 0.1;
    const customerId = credit || rnd() < 0.2 ? pick(customers).id : null;
    const payment = credit ? 'credit' : rnd() < 0.5 ? 'cash' : rnd() < 0.85 ? 'upi' : 'card';
    const discountPct = rnd() < 0.08 ? 5 : 0;
    const gross = lines.reduce((s, l) => s + l.mrp * l.qty, 0);
    const inv = {
      no: 'INV-' + pad(++seq + 390, 5), date, time, customerId: credit ? customerId : payment === 'credit' ? customerId : customerId,
      payment, settled: payment !== 'credit' || (diffDays(TODAY, date) > 21 ? rnd() < 0.85 : false),
      discountPct, total: Math.round(gross * (1 - discountPct / 100)), lines,
    };
    if (payment === 'credit' && !inv.customerId) inv.customerId = pick(customers).id;
    if (lines.some((l) => items[l.itemId - 1].schedule)) {
      const d = pick(doctors), pn = pick(patientNames);
      inv.rx = { doctor: d.name, regNo: d.regNo, patient: pn, age: ri(8, 78), address: pick(areas) + ', Rampur' };
    }
    invoices.push(inv);
  }
}
// plant one H1 sale yesterday with the doctor's registration number missing
const yest = add(TODAY, -1);
const bad = [...invoices].reverse().find((v) => v.date === yest && v.rx && v.lines.some((l) => items[l.itemId - 1].schedule === 'H1'));
if (bad) bad.rx.regNo = '';

// ---- purchase bills (one per supplier + receipt date) ----
const groups = new Map();
for (const b of batches) { const key = b.supplierId + '|' + b.receivedOn; (groups.get(key) || groups.set(key, []).get(key)).push(b); }
const counters = Object.fromEntries(suppliers.map((s) => [s.id, 0]));
const purchases = [...groups.entries()].sort((a, b) => a[0].split('|')[1].localeCompare(b[0].split('|')[1])).map(([key, bs]) => {
  const [sid, date] = key.split('|'); const sup = suppliers.find((s) => s.id === sid);
  const dueDate = add(date, sup.creditDays);
  const lines = bs.map((b) => ({ itemId: b.itemId, batchId: b.id, qty: b.receivedQty, rate: b.cost }));
  const total = Math.round(lines.reduce((s, l) => s + l.qty * l.rate * (1 + items[l.itemId - 1].gst / 100), 0) * 100) / 100;
  return { no: `${sup.prefix}/${pad(++counters[sid] + 1200, 5)}`, supplierId: sid, date, dueDate, paid: dueDate < TODAY ? rnd() < 0.85 : false, total, lines };
});
const sgOverdue = purchases.find((p) => p.supplierId === 'S3' && p.dueDate < TODAY);
if (sgOverdue) sgOverdue.paid = false;

const clean = items.map(({ _weekly, ...rest }) => rest);
const lines = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n';
writeFileSync(join(OUT, 'shop.json'), JSON.stringify(shop, null, 2) + '\n');
writeFileSync(join(OUT, 'suppliers.json'), lines(suppliers.map(({ prefix, ...s }) => s)));
writeFileSync(join(OUT, 'items.json'), lines(clean));
writeFileSync(join(OUT, 'batches.json'), lines(batches));
writeFileSync(join(OUT, 'customers.json'), lines(customers));
writeFileSync(join(OUT, 'invoices.json'), lines(invoices));
writeFileSync(join(OUT, 'purchases.json'), lines(purchases));

const day = (d) => invoices.filter((v) => v.date === d).reduce((s, v) => s + v.total, 0);
console.log({ items: items.length, batches: batches.length, invoices: invoices.length, purchases: purchases.length });
console.log('stock at cost', Math.round(batches.reduce((s, b) => s + b.qty * b.cost, 0)));
console.log('last 7 days', Array.from({ length: 7 }, (_, k) => day(add(TODAY, -6 + k))));
console.log('today', day(TODAY), 'H1 missing reg', invoices.filter((v) => v.rx && !v.rx.regNo).length);
console.log('unpaid supplier', suppliers.map((s) => [s.name, Math.round(purchases.filter((p) => p.supplierId === s.id && !p.paid).reduce((t, p) => t + p.total, 0))]));
console.log('credit unsettled', Math.round(invoices.filter((v) => v.payment === 'credit' && !v.settled).reduce((s, v) => s + v.total, 0)));
