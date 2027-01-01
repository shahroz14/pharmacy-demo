import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { PrintService } from '../print.service';
import { Invoice, SaleLine } from '../models';
import { addDays, fmtDate, inr, inr2 } from '../util';

type Period = 'today' | '7' | '28';

@Component({
  selector: 'app-sales',
  template: `
<section class="view">
  <div class="head"><div><h1>Sales</h1><p>Every bill and every medicine sold. New bills from the billing counter appear here straight away.</p></div></div>

  <div class="grid kpis">
    <div class="panel kpi"><div class="eyebrow">Sales</div><div class="v">{{ inr(summary().sales) }}</div><div class="d muted">{{ periodLabel() }}</div></div>
    <div class="panel kpi"><div class="eyebrow">Bills</div><div class="v">{{ summary().bills }}</div><div class="d muted">avg {{ inr(summary().bills ? summary().sales / summary().bills : 0) }} a bill</div></div>
    <div class="panel kpi"><div class="eyebrow">Units sold</div><div class="v">{{ summary().units }}</div><div class="d muted">{{ medicines().length }} different medicines</div></div>
  </div>

  <div class="panel">
    <div class="panel-h">
      <div class="chips" role="group" aria-label="Period">
        @for (p of periods; track p.k) { <button class="chip" type="button" [attr.aria-pressed]="period() === p.k" (click)="setPeriod(p.k)">{{ p.label }}</button> }
      </div>
      <div class="chips" role="group" aria-label="View">
        <button class="chip" type="button" [attr.aria-pressed]="view() === 'medicines'" (click)="view.set('medicines')">Medicines sold</button>
        <button class="chip" type="button" [attr.aria-pressed]="view() === 'bills'" (click)="view.set('bills')">Bills</button>
      </div>
    </div>
    <label class="f" for="sq" style="margin-bottom:12px">Search
      <input id="sq" type="text" autocomplete="off" [placeholder]="view() === 'bills' ? 'bill number, customer or medicine' : 'medicine or salt'" [value]="q()" (input)="q.set($any($event.target).value); limit.set(50)"></label>

    @if (view() === 'medicines') {
      <div class="tw tall stack"><table><thead><tr><th>Medicine</th><th class="r">Units sold</th><th class="r">Bills</th><th class="r">Sales</th><th class="r">Share</th><th class="r">In stock now</th></tr></thead>
        <tbody>
          @for (m of medicines(); track m.item.id) {
            <tr><td class="t"><b>{{ m.item.name }}</b><span class="sub">{{ m.item.salt }}</span></td>
              <td class="r num" data-l="Units sold">{{ m.units }}</td><td class="r num" data-l="Bills">{{ m.bills }}</td>
              <td class="r num" data-l="Sales">{{ inr(m.sales) }}</td><td class="r num" data-l="Share">{{ m.share.toFixed(1) }}%</td>
              <td class="r num" data-l="In stock now"><span class="v">{{ m.stock }}@if (m.stock < m.item.minStock) { <span class="pill warn"> low</span> }</span></td></tr>
          } @empty { <tr><td colspan="6" class="muted">No sales match.</td></tr> }
        </tbody>
        <tfoot><tr><td colspan="1">{{ medicines().length }} medicines</td><td class="r num">{{ medTotals().units }}</td><td></td><td class="r num">{{ inr(medTotals().sales) }}</td><td colspan="2"></td></tr></tfoot></table></div>
    } @else {
      <div class="tw tall stack"><table><thead><tr><th>Bill</th><th>Customer</th><th class="r">Items</th><th>Payment</th><th class="r">Total</th><th></th></tr></thead>
        <tbody>
          @for (v of shownBills(); track v.no) {
            <tr><td class="t"><b class="num">{{ v.no }}</b><span class="sub">{{ fmtDate(v.date) }}, {{ v.time }}</span></td>
              <td data-l="Customer">{{ customer(v) }}</td><td class="r num" data-l="Items">{{ v.lines.length }}</td>
              <td data-l="Payment"><span class="pill" [class.warn]="v.payment === 'credit' && !v.settled" [class.mute]="!(v.payment === 'credit' && !v.settled)">{{ v.payment === 'credit' ? (v.settled ? 'credit, paid' : 'credit, unpaid') : v.payment }}</span></td>
              <td class="r num" data-l="Total">{{ inr2(v.total) }}</td>
              <td class="r"><button class="btn sm" type="button" (click)="toggle(v.no)">{{ open().has(v.no) ? 'Hide items' : 'Show items' }}</button> <button class="btn sm" type="button" (click)="print.open(v)">Print</button></td></tr>
            @if (open().has(v.no)) {
              <tr class="detail"><td colspan="6">
                @for (l of v.lines; track $index) {
                  <div class="ln"><span>{{ name(l) }} × {{ l.qty }} <span class="muted num">batch {{ batchNo(l) }}</span></span><span class="num">{{ inr2(net(v, l)) }}</span></div>
                }
                @if (v.discountPct) { <div class="ln muted"><span>Bill discount</span><span class="num">{{ v.discountPct }}%</span></div> }
              </td></tr>
            }
          } @empty { <tr><td colspan="6" class="muted">No bills match.</td></tr> }
        </tbody></table></div>
      @if (bills().length > limit()) {
        <div style="margin-top:12px;text-align:center"><button class="btn" type="button" (click)="limit.set(limit() + 50)">Show 50 more ({{ bills().length - limit() }} left)</button></div>
      }
    }
  </div>
</section>`,
})
export class Sales {
  protected d = inject(DataService);
  protected print = inject(PrintService);
  protected inr = inr; protected inr2 = inr2; protected fmtDate = fmtDate;
  protected periods: { k: Period; label: string }[] = [{ k: 'today', label: 'Today' }, { k: '7', label: 'Last 7 days' }, { k: '28', label: 'Last 28 days' }];
  period = signal<Period>('7'); view = signal<'medicines' | 'bills'>('medicines');
  q = signal(''); limit = signal(50); open = signal<Set<string>>(new Set());

  setPeriod(p: Period) { this.period.set(p); this.limit.set(50); }
  toggle(no: string) { this.open.update((s) => { const n = new Set(s); n.has(no) ? n.delete(no) : n.add(no); return n; }); }
  periodLabel = computed(() => (this.period() === 'today' ? 'today, till 3 pm' : this.period() === '7' ? 'last 7 days' : 'last 28 days'));

  private inPeriod = computed(() => {
    const t = this.d.today(); const p = this.period();
    const from = p === 'today' ? t : addDays(t, p === '7' ? -6 : -27);
    return this.d.invoices().filter((v) => v.date >= from);
  });
  summary = computed(() => {
    const a = this.inPeriod();
    return { bills: a.length, sales: a.reduce((s, v) => s + v.total, 0), units: a.reduce((s, v) => s + v.lines.reduce((t, l) => t + l.qty, 0), 0) };
  });

  net(v: Invoice, l: SaleLine) { return l.mrp * l.qty * (1 - v.discountPct / 100); }
  name(l: SaleLine) { return this.d.itemMap().get(l.itemId)?.name ?? ''; }
  batchNo(l: SaleLine) { return this.d.batchMap().get(l.batchId)?.batchNo ?? ''; }
  customer(v: Invoice) { return (v.customerId && this.d.customerMap().get(v.customerId)?.name) || 'Walk-in'; }

  private allMedicines = computed(() => {
    const m = new Map<number, { units: number; sales: number; bills: Set<string> }>();
    for (const v of this.inPeriod()) for (const l of v.lines) {
      const r = m.get(l.itemId) ?? { units: 0, sales: 0, bills: new Set<string>() };
      r.units += l.qty; r.sales += this.net(v, l); r.bills.add(v.no); m.set(l.itemId, r);
    }
    const total = [...m.values()].reduce((s, r) => s + r.sales, 0) || 1; const im = this.d.itemMap();
    return [...m.entries()].map(([id, r]) => ({
      item: im.get(id)!, units: r.units, sales: r.sales, bills: r.bills.size, share: (r.sales / total) * 100, stock: this.d.qtyWithDays(id, 0),
    })).sort((a, z) => z.sales - a.sales);
  });
  medicines = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.allMedicines().filter((m) => !q || `${m.item.name} ${m.item.salt}`.toLowerCase().includes(q));
  });
  medTotals = computed(() => ({ units: this.medicines().reduce((s, m) => s + m.units, 0), sales: this.medicines().reduce((s, m) => s + m.sales, 0) }));

  bills = computed(() => {
    const q = this.q().trim().toLowerCase(); const im = this.d.itemMap();
    return this.inPeriod().filter((v) => !q || v.no.toLowerCase().includes(q) || this.customer(v).toLowerCase().includes(q) || v.lines.some((l) => im.get(l.itemId)!.name.toLowerCase().includes(q)))
      .sort((a, z) => (z.date + z.time).localeCompare(a.date + a.time));
  });
  shownBills = computed(() => this.bills().slice(0, this.limit()));
}
