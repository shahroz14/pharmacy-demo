import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { ToastService } from '../toast.service';
import { fmtDate, inr } from '../util';

type Filter = 'all' | 'd30' | 'd90' | 'expired' | 'low';

@Component({
  selector: 'app-stock',
  template: `
<section class="view">
  <div class="head"><div><h1>Stock &amp; expiry</h1><p>Every batch with its own expiry and rack, so money stuck in dead stock shows up early.</p></div></div>
  <div class="pitch"><b>Why it matters</b><p>Most shops find expired strips during a shelf check. Here the return list per supplier is ready while the supplier still accepts returns.</p></div>

  <div class="panel">
    <div class="panel-h">
      <div class="chips" role="group" aria-label="Filter stock">
        @for (f of filters; track f.k) { <button class="chip" type="button" [attr.aria-pressed]="filter() === f.k" (click)="filter.set(f.k)">{{ f.label }} <span class="num">{{ counts()[f.k] }}</span></button> }
      </div>
    </div>
    <div class="tw tall stack"><table><thead><tr><th>Medicine</th><th>Rack</th><th>Batch</th><th>Expiry</th><th class="r">Stock</th><th class="r">Value at cost</th><th>Status</th></tr></thead>
      <tbody>
        @for (r of rows(); track r.b.id) {
          <tr><td class="t"><b>{{ r.item.name }}</b><span class="sub">{{ r.item.salt }}</span></td><td class="num" data-l="Rack">{{ r.item.rack }}</td><td class="num" data-l="Batch">{{ r.b.batchNo }}</td>
            <td class="num" data-l="Expiry">{{ fmtDate(r.b.expiry) }}</td>
            <td class="r num" data-l="Stock"><span class="v">{{ r.b.qty }}@if (r.low) { <span class="pill warn"> low</span> }</span></td>
            <td class="r num" data-l="Value at cost">{{ inr(r.b.qty * r.b.cost) }}</td>
            <td data-l="Status"><span class="pill" [class.bad]="r.tone === 'bad'" [class.warn]="r.tone === 'warn'" [class.ok]="r.tone === 'ok'">{{ r.label }}</span></td></tr>
        } @empty { <tr><td colspan="7" class="muted">Nothing here. Good.</td></tr> }
      </tbody>
      <tfoot><tr><td colspan="4">{{ rows().length }} batches shown</td><td class="r num">{{ units() }}</td><td class="r num">{{ inr(value()) }}</td><td></td></tr></tfoot></table></div>
  </div>

  <div class="panel">
    <div class="panel-h"><h2>Return list, by supplier</h2><span class="muted">Uses each supplier's own return window</span></div>
    @for (g of returns(); track g.s.id) {
      <div class="row" style="align-items:flex-start">
        <div>
          <b>{{ g.s.name }}</b>
          <span class="sub">Takes back stock expiring within {{ g.s.returnWindowDays }} days, or expired up to {{ g.s.acceptExpiredDays }} days ago</span>
          @for (x of g.returnable; track x.b.id) { <span class="sub">Return: {{ x.item.name }} ×{{ x.b.qty }} · batch {{ x.b.batchNo }} · {{ x.days < 0 ? 'expired ' + (-x.days) + ' d ago' : 'expires in ' + x.days + ' d' }}</span> }
          @for (x of g.writeOff; track x.b.id) { <span class="sub" style="color:var(--bad)">Too late to return, write off: {{ x.item.name }} ×{{ x.b.qty }} · expired {{ -x.days }} d ago ({{ inr(x.b.qty * x.b.cost) }})</span> }
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
          <span class="num"><b>{{ inr(g.returnValue) }}</b><span class="sub">to claim back</span></span>
          @if (g.returnable.length) {
            <button class="btn sm" type="button" [disabled]="drafted().has(g.s.id)" (click)="draft(g.s.id, g.s.name)">{{ drafted().has(g.s.id) ? 'Note drafted' : 'Make return note' }}</button>
          }
        </div>
      </div>
    } @empty { <div class="row"><span class="muted">Nothing to return right now.</span></div> }
  </div>
</section>`,
})
export class Stock {
  protected d = inject(DataService);
  private toast = inject(ToastService);
  protected inr = inr; protected fmtDate = fmtDate;
  filter = signal<Filter>('all');
  drafted = signal<Set<string>>(new Set());
  protected filters: { k: Filter; label: string }[] = [
    { k: 'all', label: 'All batches' }, { k: 'd30', label: 'Expiring ≤ 30 days' }, { k: 'd90', label: 'Expiring ≤ 90 days' },
    { k: 'expired', label: 'Expired' }, { k: 'low', label: 'Low stock' },
  ];

  private all = computed(() => {
    const m = this.d.itemMap();
    return this.d.batches().filter((b) => b.qty > 0).map((b) => {
      const item = m.get(b.itemId)!; const days = this.d.daysToExpiry(b);
      const low = this.d.qtyWithDays(item.id, 0) < item.minStock;
      const tone = days < 0 ? 'bad' : days <= 30 ? 'bad' : days <= 90 ? 'warn' : 'ok';
      const label = days < 0 ? `Expired ${-days} d ago` : days <= 90 ? `Expires in ${days} d` : 'OK';
      return { b, item, days, low, tone, label };
    }).sort((a, z) => a.days - z.days);
  });
  private match = (r: { days: number; low: boolean }, f: Filter) =>
    f === 'all' || (f === 'd30' && r.days >= 0 && r.days <= 30) || (f === 'd90' && r.days >= 0 && r.days <= 90) || (f === 'expired' && r.days < 0) || (f === 'low' && r.low);
  counts = computed(() => {
    const a = this.all();
    return Object.fromEntries(this.filters.map((f) => [f.k, a.filter((r) => this.match(r, f.k)).length])) as Record<Filter, number>;
  });
  rows = computed(() => this.all().filter((r) => this.match(r, this.filter())));
  units = computed(() => this.rows().reduce((s, r) => s + r.b.qty, 0));
  value = computed(() => this.rows().reduce((s, r) => s + r.b.qty * r.b.cost, 0));

  returns = computed(() => {
    const all = this.all();
    return this.d.suppliers().map((s) => {
      const mine = all.filter((r) => r.b.supplierId === s.id);
      const returnable = mine.filter((r) => r.days <= s.returnWindowDays && r.days >= -s.acceptExpiredDays);
      const writeOff = mine.filter((r) => r.days < -s.acceptExpiredDays);
      return { s, returnable, writeOff, returnValue: returnable.reduce((t, r) => t + r.b.qty * r.b.cost, 0) };
    }).filter((g) => g.returnable.length || g.writeOff.length);
  });
  draft(id: string, name: string) {
    this.drafted.update((s) => new Set(s).add(id));
    this.toast.show(`Return note for ${name} drafted (demo).`);
  }
}
