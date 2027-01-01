import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { Invoice, Item, Payment, SaleLine } from '../models';
import { PrintService } from '../print.service';
import { ToastService } from '../toast.service';
import { computeTotals, fmtMonth, inr2 } from '../util';

interface CartLine { itemId: number; qty: number; }

@Component({
  selector: 'app-billing',
  template: `
<section class="view">
  <div class="head"><div><h1>Billing counter</h1><p>Search a few letters of a brand, salt or company. Batches are picked earliest-expiry-first. Saved bills change stock and every figure elsewhere.</p></div>
    <span class="pill mute num">Next bill {{ d.nextInvoiceNo() }}</span></div>
  <div class="pitch"><b>Try it</b><p>Search "para", "azith" or "alpra", tap a result to add it, and raise the quantity. Schedule H and H1 medicines ask for the doctor and patient. Try "okacet": its expired batches are skipped.</p></div>

  <div class="grid bill">
    <div class="panel">
      <label class="f" for="q">Search medicine, salt, company or rack</label>
      <input id="q" type="text" autocomplete="off" placeholder="e.g. para, pantoprazole, cipla, B-2" [value]="query()" (input)="query.set($any($event.target).value)">
      <div class="results">
        @for (i of results(); track i.id) {
          <button class="res" type="button" [disabled]="avail(i) === 0" (click)="add(i)">
            <div><b>{{ i.name }}</b> @if (i.schedule) { <span class="pill warn">Sch {{ i.schedule }}</span> }
              <span class="sub">{{ i.salt }} · {{ i.maker }} · {{ i.pack }}</span>
              <span class="sub">Rack {{ i.rack }}@if (nearest(i); as n) { · next batch {{ n.batchNo }}, exp {{ fmtMonth(n.expiry) }} }</span></div>
            <div style="text-align:right"><span class="num">{{ inr2(i.mrp) }}</span>
              @if (avail(i) === 0) { <span class="sub" style="color:var(--bad)">No usable stock</span> } @else { <span class="sub">{{ avail(i) }} in stock</span> }</div>
          </button>
        } @empty { <div class="row" style="padding:12px"><span class="muted">No match. Try a salt name such as "cetirizine".</span></div> }
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h2>Current bill</h2><button class="btn sm" type="button" (click)="cart.set([])">Clear</button></div>
      <div class="tw stack"><table style="min-width:420px"><thead><tr><th>Item</th><th>Qty</th><th class="r">MRP</th><th class="r">Amount</th></tr></thead><tbody>
        @for (c of lines(); track c.item.id) {
          <tr><td class="t">{{ c.item.name }}<span class="sub">{{ c.batches }}</span></td>
            <td data-l="Qty"><span class="qty"><button type="button" aria-label="Decrease" (click)="step(c.item.id, -1)">−</button><span class="num">{{ c.qty }}</span><button type="button" aria-label="Increase" [disabled]="c.qty >= avail(c.item)" (click)="step(c.item.id, 1)">+</button></span></td>
            <td class="r num" data-l="MRP">{{ inr2(c.item.mrp) }}</td><td class="r num" data-l="Amount">{{ inr2(c.item.mrp * c.qty) }}</td></tr>
        } @empty { <tr><td colspan="4" class="muted">Bill is empty. Search and tap a medicine on the left.</td></tr> }
      </tbody></table></div>

      @if (needsRx()) {
        <div class="rx"><b>Prescription needed</b> for {{ schedNames() }}
          <div class="two-f">
            <label class="f" for="doc">Doctor name<input id="doc" type="text" placeholder="Dr. A. Khan" [value]="doctor()" (input)="doctor.set($any($event.target).value)"></label>
            <label class="f" for="reg">Doctor reg. no.<input id="reg" type="text" placeholder="UPMC-2019-01123" [value]="regNo()" (input)="regNo.set($any($event.target).value)"></label>
            <label class="f" for="pat">Patient name<input id="pat" type="text" placeholder="Sunita Devi" [value]="patient()" (input)="patient.set($any($event.target).value)"></label>
            <label class="f" for="age">Patient age<input id="age" type="number" min="0" max="120" [value]="age()" (input)="age.set($any($event.target).value)"></label>
          </div>
        </div>
      }

      <div class="two-f" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
        <label class="f" for="pay">Payment
          <select id="pay" (change)="payment.set($any($event.target).value)">
            @for (p of payments; track p) { <option [value]="p" [selected]="payment() === p">{{ p }}</option> }
          </select></label>
        <label class="f" for="disc">Discount %
          <select id="disc" (change)="discount.set(+$any($event.target).value)">
            @for (p of [0, 5, 10]; track p) { <option [value]="p" [selected]="discount() === p">{{ p }}%</option> }
          </select></label>
        @if (payment() === 'credit') {
          <label class="f" for="cust" style="grid-column:1 / -1">Customer (on credit)
            <select id="cust" (change)="customerId.set($any($event.target).value)">
              <option value="">Choose a customer</option>
              @for (c of d.customers(); track c.id) { <option [value]="c.id" [selected]="customerId() === c.id">{{ c.name }}, {{ c.area }}</option> }
            </select></label>
        }
      </div>

      <div class="totals">
        <div><span class="muted">Items total (MRP)</span><span class="num">{{ inr2(totals().gross) }}</span></div>
        @if (totals().discount > 0) { <div><span class="muted">Discount {{ discount() }}%</span><span class="num">−{{ inr2(totals().discount) }}</span></div> }
        <div><span class="muted">Taxable value</span><span class="num">{{ inr2(totals().taxable) }}</span></div>
        @for (s of totals().slabs; track s.gst) {
          <div><span class="muted">CGST {{ s.gst / 2 }}% + SGST {{ s.gst / 2 }}% on {{ inr2(s.taxable) }}</span><span class="num">{{ inr2(s.tax) }}</span></div>
        }
        <div><span class="muted">Round off</span><span class="num">{{ totals().round >= 0 ? '+' : '−' }}{{ abs(totals().round).toFixed(2) }}</span></div>
        <div class="big"><span>Total</span><span class="num">{{ inr2(totals().total) }}</span></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn primary" type="button" (click)="save(false)">Save &amp; print</button>
        <button class="btn" type="button" (click)="save(true)">Save &amp; send on WhatsApp</button>
      </div>
      <div class="err" role="alert">{{ error() }}</div>
    </div>
  </div>
</section>`,
})
export class Billing {
  protected d = inject(DataService);
  private toast = inject(ToastService);
  private print = inject(PrintService);
  protected inr2 = inr2; protected fmtMonth = fmtMonth; protected abs = Math.abs;
  protected payments: Payment[] = ['cash', 'upi', 'card', 'credit'];

  query = signal('');
  cart = signal<CartLine[]>([{ itemId: 1, qty: 3 }, { itemId: 4, qty: 1 }]);
  payment = signal<Payment>('cash'); discount = signal(0); customerId = signal('');
  doctor = signal(''); regNo = signal(''); patient = signal(''); age = signal('');
  error = signal('');

  results = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.d.items().filter((i) => !q || `${i.name} ${i.salt} ${i.maker} ${i.rack}`.toLowerCase().includes(q));
  });
  avail(i: Item) { return this.d.qtyWithDays(i.id, 0); }
  nearest(i: Item) { return this.d.allocate(i.id, 1).parts[0]?.batch; }

  add(i: Item) {
    this.cart.update((c) => {
      const ex = c.find((x) => x.itemId === i.id);
      if (ex) return c.map((x) => (x.itemId === i.id ? { ...x, qty: Math.min(x.qty + 1, this.avail(i)) } : x));
      return [...c, { itemId: i.id, qty: 1 }];
    });
  }
  step(id: number, by: number) {
    this.cart.update((c) => c.map((x) => (x.itemId === id ? { ...x, qty: x.qty + by } : x)).filter((x) => x.qty > 0));
  }

  /** Cart joined with item and first-expiry-first-out batch allocation. */
  allocated = computed(() => {
    const m = this.d.itemMap();
    this.d.batches(); // recompute when stock changes
    return this.cart().map((c) => {
      const item = m.get(c.itemId)!; const a = this.d.allocate(c.itemId, c.qty);
      return { item, qty: c.qty - a.short, parts: a.parts };
    }).filter((x) => x.qty > 0);
  });
  lines = computed(() => this.allocated().map((x) => ({
    item: x.item, qty: x.qty,
    batches: x.parts.map((p) => `Batch ${p.batch.batchNo} ×${p.qty} (exp ${fmtMonth(p.batch.expiry)})`).join(' + '),
  })));
  totals = computed(() => computeTotals(this.allocated().map((x) => ({ mrp: x.item.mrp, qty: x.qty, gst: x.item.gst })), this.discount()));
  sched = computed(() => this.allocated().filter((x) => x.item.schedule));
  needsRx = computed(() => this.sched().length > 0);
  schedNames = computed(() => this.sched().map((x) => `${x.item.name} (Sch ${x.item.schedule})`).join(', '));

  save(whatsapp: boolean) {
    const al = this.allocated();
    if (!al.length) return this.error.set('Add at least one medicine.');
    if (this.needsRx() && !(this.doctor().trim() && this.patient().trim() && this.age())) {
      return this.error.set('Schedule H/H1 medicines need the doctor and patient details before the bill can be saved.');
    }
    if (this.sched().some((x) => x.item.schedule === 'H1') && !this.regNo().trim()) {
      return this.error.set("Schedule H1 needs the doctor's registration number for the register.");
    }
    if (this.payment() === 'credit' && !this.customerId()) return this.error.set('Choose the customer for a credit bill.');
    this.error.set('');
    const lines: SaleLine[] = al.flatMap((x) => x.parts.map((p) => ({ itemId: x.item.id, batchId: p.batch.id, qty: p.qty, mrp: x.item.mrp, gst: x.item.gst })));
    const inv: Invoice = {
      no: this.d.nextInvoiceNo(), date: this.d.today(), time: this.d.shop().demoTime,
      customerId: this.customerId() || null, payment: this.payment(), settled: this.payment() !== 'credit',
      discountPct: this.discount(), total: this.totals().total, lines,
      ...(this.needsRx() ? { rx: { doctor: this.doctor().trim(), regNo: this.regNo().trim(), patient: this.patient().trim(), age: +this.age(), address: 'Rampur' } } : {}),
    };
    this.d.addInvoice(inv);
    this.cart.set([]); this.doctor.set(''); this.regNo.set(''); this.patient.set(''); this.age.set(''); this.customerId.set('');
    this.toast.show(`${inv.no} saved for ${inr2(inv.total)}${whatsapp ? ' and sent on WhatsApp (demo)' : ''}. Stock and dashboard updated.`);
    if (!whatsapp) this.print.open(inv);
  }
}
