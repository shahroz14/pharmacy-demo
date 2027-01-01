import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataService } from '../data.service';
import { ToastService } from '../toast.service';
import { addDays, computeTotals, diffDays, fmtShort, inr, weekday } from '../util';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
<section class="view">
  <div class="head">
    <div><h1>Good morning, {{ d.shop().owner }}</h1><p>Every figure below is calculated from the sample JSON data: {{ d.invoices().length }} bills, {{ d.batches().length }} stock batches, {{ d.purchases().length }} supplier bills.</p></div>
    <span class="pill ok">Synced 2 min ago</span>
  </div>
  <div class="pitch"><b>Why it matters</b><p>Desktop billing tells you what happened when you open it at the shop. This shows sales, cash owed and expiring stock from anywhere.</p></div>

  <div class="grid kpis">
    <div class="panel kpi"><div class="eyebrow">Today so far</div><div class="v">{{ inr(todaySales()) }}</div>
      <div class="d"><span [class]="delta() >= 0 ? 'up' : 'down'">{{ delta() >= 0 ? '▲' : '▼' }} {{ abs(delta()) }}%</span> <span class="muted">vs last Friday by 3 pm ({{ inr(lastWeekSame()) }})</span></div></div>
    <div class="panel kpi"><div class="eyebrow">Stock value (at cost)</div><div class="v">{{ inr(stockCost()) }}</div>
      <div class="d muted">{{ inr(stockMrp()) }} at MRP · {{ skuInStock() }} of {{ d.items().length }} medicines in stock</div></div>
    <div class="panel kpi"><div class="eyebrow">Expired or expiring in 60 days</div><div class="v">{{ inr(risk().value) }}</div>
      <div class="d down">{{ risk().count }} batches · {{ inr(risk().expired) }} already expired</div></div>
    <div class="panel kpi"><div class="eyebrow">Customers owe you</div><div class="v">{{ inr(credit().total) }}</div>
      <div class="d amber">{{ credit().overdueCount }} accounts overdue ({{ inr(credit().overdue) }})</div></div>
  </div>

  <div class="grid two">
    <div class="panel">
      <div class="panel-h"><h2>Sales, last 7 days</h2><span class="muted num">{{ inr(weekTotal()) }} total · est. margin {{ inr(margin().amount) }} ({{ margin().pct }}%)</span></div>
      <svg class="chart" viewBox="0 0 520 220" width="100%" role="img" aria-label="Bar chart of daily sales for the last 7 days">
        @for (g of chart().grid; track g.v) {
          <line class="grid-l" [attr.x1]="44" [attr.x2]="514" [attr.y1]="g.y" [attr.y2]="g.y" />
          <text [attr.x]="38" [attr.y]="g.y + 4" text-anchor="end">{{ g.v / 1000 }}k</text>
        }
        @for (b of chart().bars; track b.date) {
          <rect class="bar" [class.past]="!b.today" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="3" />
          <text [attr.x]="b.x + b.w / 2" [attr.y]="b.y - 5" text-anchor="middle">{{ (b.value / 1000).toFixed(1) }}k</text>
          <text [attr.x]="b.x + b.w / 2" [attr.y]="212" text-anchor="middle">{{ b.label }}</text>
        }
      </svg>
      <p class="muted" style="margin:6px 0 0;font-size:12px">Today's bar is partial (until 3 pm).</p>
    </div>
    <div class="panel">
      <div class="panel-h"><h2>Needs attention</h2></div>
      <div class="list">
        @for (a of alerts(); track a.title) {
          <div class="row"><div><a [routerLink]="a.link"><b>{{ a.title }}</b></a><span class="sub">{{ a.text }}</span></div>
            <span class="pill" [class.bad]="a.level === 'bad'" [class.warn]="a.level === 'warn'">{{ a.level === 'bad' ? 'Urgent' : 'Soon' }}</span></div>
        } @empty { <div class="row"><span class="muted">Nothing needs attention.</span></div> }
      </div>
    </div>
  </div>

  <div class="panel">
    <div class="panel-h"><h2>Supplier dues</h2><span class="muted">Unpaid purchase bills, including GST</span></div>
    <div class="tw stack"><table><thead><tr><th>Supplier</th><th class="r">Unpaid bills</th><th class="r">Outstanding</th><th>Earliest due</th><th></th></tr></thead>
      <tbody>
        @for (s of dues(); track s.id) {
          <tr><td class="t">{{ s.name }}<span class="sub">{{ s.terms }}</span></td><td class="r num" data-l="Unpaid bills">{{ s.bills.length }}</td><td class="r num" data-l="Outstanding">{{ inr(s.total) }}</td>
            <td data-l="Earliest due"><span class="v">{{ fmtShort(s.due) }} <span class="pill" [class.bad]="s.late" [class.warn]="!s.late && s.left <= 7" [class.ok]="!s.late && s.left > 7">{{ s.late ? -s.left + ' days late' : 'due in ' + s.left + ' days' }}</span></span></td>
            <td class="r"><button class="btn sm" type="button" (click)="pay(s.id)">Mark all paid</button></td></tr>
        } @empty { <tr><td colspan="5" class="muted">All supplier bills are paid.</td></tr> }
      </tbody></table></div>
  </div>
</section>`,
})
export class Dashboard {
  protected d = inject(DataService);
  private toast = inject(ToastService);
  protected inr = inr; protected fmtShort = fmtShort; protected abs = Math.abs;

  private today = this.d.today;
  private sumOn = (date: string, upTo?: string) =>
    this.d.invoices().reduce((s, v) => s + (v.date === date && (!upTo || v.time <= upTo) ? v.total : 0), 0);

  todaySales = computed(() => this.sumOn(this.today(), this.d.shop().demoTime));
  lastWeekSame = computed(() => this.sumOn(addDays(this.today(), -7), this.d.shop().demoTime));
  delta = computed(() => { const l = this.lastWeekSame(); return l ? Math.round(((this.todaySales() - l) / l) * 100) : 0; });

  stockCost = computed(() => this.d.batches().reduce((s, b) => s + b.qty * b.cost, 0));
  stockMrp = computed(() => { const m = this.d.itemMap(); return this.d.batches().reduce((s, b) => s + b.qty * (m.get(b.itemId)?.mrp ?? 0), 0); });
  skuInStock = computed(() => this.d.items().filter((i) => this.d.qtyWithDays(i.id, 0) > 0).length);

  risk = computed(() => {
    let value = 0, expired = 0, count = 0;
    for (const b of this.d.batches()) {
      if (b.qty <= 0) continue; const days = this.d.daysToExpiry(b);
      if (days > 60) continue;
      count++; value += b.qty * b.cost; if (days < 0) expired += b.qty * b.cost;
    }
    return { value, expired, count };
  });

  credit = computed(() => {
    let total = 0, overdue = 0; const who = new Set<string | null>();
    for (const v of this.d.invoices()) {
      if (v.payment !== 'credit' || v.settled) continue;
      total += v.total;
      if (diffDays(this.today(), v.date) > 15) { overdue += v.total; who.add(v.customerId); }
    }
    return { total, overdue, overdueCount: who.size };
  });

  private series = computed(() => Array.from({ length: 7 }, (_, k) => {
    const date = addDays(this.today(), -6 + k);
    return { date, label: weekday(date), value: this.sumOn(date), today: date === this.today() };
  }));
  weekTotal = computed(() => this.series().reduce((s, x) => s + x.value, 0));

  margin = computed(() => {
    const from = addDays(this.today(), -6); const bm = this.d.batchMap();
    let rev = 0, cost = 0;
    for (const v of this.d.invoices()) {
      if (v.date < from) continue;
      rev += computeTotals(v.lines, v.discountPct).taxable;
      for (const l of v.lines) cost += l.qty * (bm.get(l.batchId)?.cost ?? 0);
    }
    return { amount: rev - cost, pct: rev ? Math.round(((rev - cost) / rev) * 100) : 0 };
  });

  chart = computed(() => {
    const s = this.series(); const max = Math.max(5000, Math.ceil(Math.max(...s.map((x) => x.value)) / 5000) * 5000);
    const L = 44, R = 514, T = 14, B = 196; const bw = (R - L) / s.length;
    const y = (v: number) => B - ((B - T) * v) / max;
    const step = max / 4;
    return {
      grid: [0, 1, 2, 3, 4].map((i) => ({ v: i * step, y: y(i * step) })),
      bars: s.map((x, i) => ({ ...x, x: L + i * bw + bw * 0.18, w: bw * 0.64, y: y(x.value), h: B - y(x.value) })),
    };
  });

  dues = computed(() => {
    const sm = this.d.supplierMap();
    return this.d.suppliers().map((s) => {
      const bills = this.d.purchases().filter((p) => p.supplierId === s.id && !p.paid);
      const due = bills.map((b) => b.dueDate).sort()[0] ?? '';
      const left = due ? diffDays(due, this.today()) : 0;
      return { id: s.id, name: sm.get(s.id)!.name, terms: `${s.creditDays} days credit`, bills, total: bills.reduce((t, b) => t + b.total, 0), due, left, late: left < 0 };
    }).filter((x) => x.bills.length).sort((a, b) => a.due.localeCompare(b.due));
  });
  pay(id: string) {
    const bills = this.d.purchases().filter((p) => p.supplierId === id && !p.paid);
    bills.forEach((b) => this.d.markBillPaid(b.no));
    this.toast.show(`${bills.length} bill(s) marked paid. Dues updated.`);
  }

  alerts = computed(() => {
    const out: { level: 'bad' | 'warn'; title: string; text: string; link: string }[] = [];
    const m = this.d.itemMap(); const live = this.d.batches().filter((b) => b.qty > 0);
    const expired = live.filter((b) => this.d.daysToExpiry(b) < 0);
    if (expired.length) out.push({ level: 'bad', link: '/stock', title: `${expired.length} expired batches on the shelf`,
      text: expired.map((b) => `${m.get(b.itemId)!.name} ×${b.qty}`).join(', ') + ` · ${inr(expired.reduce((s, b) => s + b.qty * b.cost, 0))} at cost` });
    const soon = live.filter((b) => { const x = this.d.daysToExpiry(b); return x >= 0 && x <= 30; });
    if (soon.length) out.push({ level: 'bad', link: '/stock', title: `${soon.length} batches expire within 30 days`, text: soon.map((b) => `${m.get(b.itemId)!.name} ×${b.qty}`).join(', ') });
    const low = this.d.items().filter((i) => this.d.qtyWithDays(i.id, 0) < i.minStock);
    if (low.length) out.push({ level: 'warn', link: '/purchase', title: `${low.length} medicines below minimum stock`, text: low.slice(0, 4).map((i) => i.name).join(', ') + (low.length > 4 ? '…' : '') });
    const miss = this.d.invoices().filter((v) => v.rx && !v.rx.regNo);
    if (miss.length) out.push({ level: 'warn', link: '/register', title: `${miss.length} Schedule bill missing the doctor's registration no.`, text: miss.map((v) => `${v.no} (${fmtShort(v.date)})`).join(', ') });
    const late = this.dues().filter((x) => x.late);
    if (late.length) out.push({ level: 'warn', link: '/dashboard', title: 'Supplier payment overdue', text: late.map((x) => `${x.name} ${inr(x.total)}`).join(', ') });
    return out;
  });
}
