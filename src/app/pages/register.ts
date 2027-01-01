import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { ToastService } from '../toast.service';
import { fmtDate } from '../util';

@Component({
  selector: 'app-register',
  template: `
<section class="view">
  <div class="head"><div><h1>Drug registers</h1><p>Schedule H and H1 entries come straight from saved bills. No separate notebook.</p></div>
    <button class="btn" type="button" (click)="toast.show('Register would export as PDF here (demo).')">Export for inspection</button></div>
  <div class="pitch"><b>Why it matters</b><p>When the drug inspector visits, the register is complete, sorted by date and searchable by patient, doctor or medicine. Bills saved on the billing screen appear here immediately.</p></div>
  <div class="panel">
    <div class="panel-h">
      <div class="chips" role="group" aria-label="Register">
        <button class="chip" type="button" [attr.aria-pressed]="tab() === 'H1'" (click)="tab.set('H1')">Schedule H1 <span class="num">{{ count('H1') }}</span></button>
        <button class="chip" type="button" [attr.aria-pressed]="tab() === 'H'" (click)="tab.set('H')">Schedule H <span class="num">{{ count('H') }}</span></button>
      </div>
      <div style="min-width:220px;flex:1;max-width:320px"><label class="f" for="rq">Search<input id="rq" type="text" placeholder="patient, doctor or medicine" [value]="q()" (input)="q.set($any($event.target).value)"></label></div>
    </div>
    <p class="muted" style="margin:0 0 10px">{{ rows().length }} entries · last 28 days @if (missing() > 0) { · <span class="down">{{ missing() }} missing the doctor's registration number</span> }</p>
    <div class="tw tall stack"><table style="min-width:860px"><thead><tr><th>Date</th><th>Bill</th><th>Medicine (batch)</th><th class="r">Qty</th><th>Patient</th><th>Doctor (reg. no.)</th></tr></thead>
      <tbody>
        @for (r of rows(); track r.key) {
          <tr><td class="num" data-l="Date">{{ fmtDate(r.date) }} {{ r.time }}</td><td class="num" data-l="Bill">{{ r.no }}</td>
            <td class="t">{{ r.medicine }}<span class="sub num">Batch {{ r.batchNo }}</span></td><td class="r num" data-l="Qty">{{ r.qty }}</td>
            <td data-l="Patient"><span class="v">{{ r.patient }}, {{ r.age }}<span class="sub">{{ r.address }}</span></span></td>
            <td data-l="Doctor"><span class="v">{{ r.doctor }} @if (r.regNo) { <span class="sub num">{{ r.regNo }}</span> } @else { <span class="pill bad">reg. no. missing</span> }</span></td></tr>
        } @empty { <tr><td colspan="6" class="muted">No entries match.</td></tr> }
      </tbody></table></div>
  </div>
</section>`,
})
export class Register {
  protected d = inject(DataService);
  protected toast = inject(ToastService);
  protected fmtDate = fmtDate;
  tab = signal<'H' | 'H1'>('H1');
  q = signal('');

  private all = computed(() => {
    const im = this.d.itemMap(); const bm = this.d.batchMap();
    return this.d.invoices().filter((v) => v.rx).flatMap((v) => v.lines.filter((l) => im.get(l.itemId)!.schedule).map((l, i) => ({
      key: v.no + '-' + i, sched: im.get(l.itemId)!.schedule, date: v.date, time: v.time, no: v.no, medicine: im.get(l.itemId)!.name,
      batchNo: bm.get(l.batchId)?.batchNo ?? '', qty: l.qty, ...v.rx!,
    }))).sort((a, z) => (z.date + z.time).localeCompare(a.date + a.time));
  });
  count(s: 'H' | 'H1') { return this.all().filter((r) => r.sched === s).length; }
  rows = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.all().filter((r) => r.sched === this.tab() && (!q || `${r.patient} ${r.doctor} ${r.medicine}`.toLowerCase().includes(q)));
  });
  missing = computed(() => this.rows().filter((r) => !r.regNo).length);
}
