import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { Item } from '../models';
import { ToastService } from '../toast.service';
import { inr, inr2 } from '../util';

interface Draft { no: string; supplier: string; minOrder: number; total: number; lines: { name: string; qty: number; rate: number }[]; }

@Component({
  selector: 'app-purchase',
  template: `
<section class="view">
  <div class="head"><div><h1>Purchase orders</h1><p>Worked out from your own last 28 days of sales and current stock, using each supplier's current rate and scheme.</p></div></div>
  <div class="pitch"><b>How it decides</b><p>Weekly sales × weeks of cover, minus stock that is still sellable. Batches expiring within 30 days are not counted as stock. The cheapest supplier after free-quantity schemes is chosen, and you can change it.</p></div>

  <div class="panel">
    <div class="panel-h">
      <label class="f" for="wk" style="flex-direction:row;align-items:center;gap:8px">Stock cover wanted
        <select id="wk" class="sel-sm" (change)="weeks.set(+$any($event.target).value)">
          @for (w of [2, 3, 4, 6]; track w) { <option [value]="w" [selected]="weeks() === w">{{ w }} weeks</option> }
        </select></label>
      <span class="muted">{{ rows().length }} medicines need reordering</span>
    </div>
    <div class="tw stack"><table><thead><tr><th style="width:32px"></th><th>Medicine</th><th class="r">Sellable stock</th><th class="r">Sells / week</th><th class="r">Order qty</th><th>Supplier</th><th class="r">Rate (eff.)</th><th class="r">Saves</th></tr></thead>
      <tbody>
        @for (r of rows(); track r.item.id) {
          <tr><td class="pick"><input class="po-check" type="checkbox" [checked]="!off().has(r.item.id)" [attr.aria-label]="'Include ' + r.item.name" (change)="toggle(r.item.id)"></td>
            <td class="t"><b>{{ r.item.name }}</b><span class="sub">{{ r.item.pack }} · min {{ r.item.minStock }}</span></td>
            <td class="r num" data-l="Sellable stock">{{ r.usable }}</td><td class="r num" data-l="Sells / week">{{ r.weekly.toFixed(1) }}</td><td class="r num" data-l="Order qty"><b>{{ r.qty }}</b></td>
            <td data-l="Supplier"><span class="v"><select class="sel-sm" [attr.aria-label]="'Supplier for ' + r.item.name" (change)="pick(r.item.id, $any($event.target).value)">
              @for (o of r.options; track o.sid) { <option [value]="o.sid" [selected]="o.sid === r.chosen.sid">{{ o.name }}{{ o.sid === r.best.sid ? ' (cheapest)' : '' }}</option> }
              </select>
              @if (r.chosen.scheme) { <span class="sub">Scheme {{ r.chosen.scheme }}</span> }</span></td>
            <td class="r num" data-l="Rate (eff.)">{{ inr2(r.chosen.eff) }}</td><td class="r num up" data-l="Saves">{{ r.saving ? inr(r.saving) : '–' }}</td></tr>
        } @empty { <tr><td colspan="8" class="muted">Stock is healthy for {{ weeks() }} weeks of sales.</td></tr> }
      </tbody></table></div>
  </div>

  <div class="panel">
    <div class="panel-h"><h2>Orders by supplier</h2><span class="muted">Order value includes GST</span></div>
    @for (g of groups(); track g.sid) {
      <div class="row" style="align-items:flex-start"><div style="flex:1"><b>{{ g.name }}</b><span class="sub">{{ g.count }} items · minimum order {{ inr(g.minOrder) }}</span>
          <div class="tw stack" style="margin-top:8px"><table style="min-width:420px"><thead><tr><th>Medicine</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">GST</th><th class="r">Amount</th></tr></thead><tbody>
            @for (l of g.lines; track l.name) {
              <tr><td class="t">{{ l.name }}</td><td class="r num" data-l="Qty">{{ l.qty }}</td><td class="r num" data-l="Rate">{{ inr2(l.rate) }}</td><td class="r num" data-l="GST">{{ l.gst }}%</td><td class="r num" data-l="Amount">{{ inr2(l.amount) }}</td></tr>
            }
          </tbody></table></div></div>
        <div style="text-align:right"><b class="num">{{ inr(g.total) }}</b><br>
          <span class="pill" [class.ok]="g.total >= g.minOrder" [class.warn]="g.total < g.minOrder">{{ g.total >= g.minOrder ? 'meets minimum' : 'below minimum by ' + inr(g.minOrder - g.total) }}</span></div></div>
    } @empty { <div class="row"><span class="muted">No items selected.</span></div> }
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap">
      <span class="muted">Saves about <b class="num up">{{ inr(savings()) }}</b> against what you paid last time for the same items.</span>
      <button class="btn primary" type="button" [disabled]="!groups().length" (click)="create()">Create purchase orders</button>
    </div>
  </div>

  @if (drafts().length) {
    <div class="panel">
      <div class="panel-h"><h2>Draft orders</h2><span class="muted">Ready to send (demo)</span></div>
      @for (p of drafts(); track p.no) {
        <div class="row" style="align-items:flex-start"><div><b>{{ p.no }}: {{ p.supplier }}</b>
          @for (l of p.lines; track l.name) { <span class="sub">{{ l.name }} × {{ l.qty }} at {{ inr2(l.rate) }}</span> }</div>
          <div style="text-align:right"><b class="num">{{ inr(p.total) }}</b><br><button class="btn sm" type="button" (click)="toast.show('Order ' + p.no + ' would be sent on WhatsApp (demo).')">Send on WhatsApp</button></div></div>
      }
    </div>
  }
</section>`,
})
export class Purchase {
  protected d = inject(DataService);
  protected toast = inject(ToastService);
  protected inr = inr; protected inr2 = inr2;
  weeks = signal(3);
  off = signal<Set<number>>(new Set());
  chosenSup = signal<Record<number, string>>({});
  drafts = signal<Draft[]>([]);

  private options(it: Item) {
    const sm = this.d.supplierMap();
    return it.rates.map((r) => ({ sid: r.supplierId, name: sm.get(r.supplierId)!.name, eff: (r.rate * r.paid) / (r.paid + r.free), scheme: r.free ? `${r.paid}+${r.free}` : '' }))
      .sort((a, b) => a.eff - b.eff);
  }

  rows = computed(() => {
    const wk = this.d.weeklySales(); const w = this.weeks(); const pick = this.chosenSup();
    return this.d.items().map((it) => {
      const usable = this.d.qtyWithDays(it.id, 31); const weekly = wk.get(it.id) ?? 0;
      if (!(usable < it.minStock || usable < weekly * 1.5)) return null;
      const qty = Math.max(Math.ceil(weekly * w - usable), it.minStock - usable, 1);
      const options = this.options(it); const best = options[0];
      const chosen = options.find((o) => o.sid === pick[it.id]) ?? best;
      const last = this.d.batches().filter((b) => b.itemId === it.id).sort((a, z) => z.receivedOn.localeCompare(a.receivedOn))[0];
      const saving = last ? Math.max(0, (last.cost - chosen.eff) * qty) : 0;
      return { item: it, usable, weekly, qty, options, best, chosen, saving };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, z) => a.usable / (a.weekly || 1) - z.usable / (z.weekly || 1));
  });
  selected = computed(() => this.rows().filter((r) => !this.off().has(r.item.id)));
  groups = computed(() => {
    const sm = this.d.supplierMap(); const m = new Map<string, { sid: string; name: string; minOrder: number; total: number; count: number; lines: { name: string; qty: number; rate: number; gst: number; amount: number }[] }>();
    for (const r of this.selected()) {
      const s = sm.get(r.chosen.sid)!; const g = m.get(s.id) ?? { sid: s.id, name: s.name, minOrder: s.minOrder, total: 0, count: 0, lines: [] };
      const amount = r.qty * r.chosen.eff * (1 + r.item.gst / 100);
      g.total += amount; g.count++; g.lines.push({ name: r.item.name, qty: r.qty, rate: r.chosen.eff, gst: r.item.gst, amount }); m.set(s.id, g);
    }
    return [...m.values()];
  });
  savings = computed(() => this.selected().reduce((s, r) => s + r.saving, 0));

  toggle(id: number) { this.off.update((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  pick(id: number, sid: string) { this.chosenSup.update((o) => ({ ...o, [id]: sid })); }
  create() {
    const by = new Map<string, Draft>(); let n = this.drafts().length;
    for (const r of this.selected()) {
      const sid = r.chosen.sid; const g = this.groups().find((x) => x.sid === sid)!;
      const dr = by.get(sid) ?? { no: 'PO-2027-' + String(++n).padStart(4, '0'), supplier: g.name, minOrder: g.minOrder, total: g.total, lines: [] };
      dr.lines.push({ name: r.item.name, qty: r.qty, rate: r.chosen.eff }); by.set(sid, dr);
    }
    this.drafts.set([...this.drafts(), ...by.values()]);
    this.toast.show(`${by.size} purchase order(s) drafted.`);
  }
}
