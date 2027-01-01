import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../data.service';
import { inr } from '../util';

const FEATURES = [
  'Works on my phone, away from the shop', 'Keeps billing when the internet drops', 'Batch-wise expiry with early alerts',
  'Return list per supplier', 'Suggests what to reorder, and from whom', 'Schedule H / H1 register fills itself',
  'GST returns ready without re-typing', 'Bill sent on WhatsApp to the customer', 'Several branches in one view',
  'Automatic backup, no pen drive', 'Help in my language, on WhatsApp', 'Easy to take my data out',
];

@Component({
  selector: 'app-compare',
  template: `
<section class="view">
  <div class="head"><div><h1>Compare with what you use today</h1><p>Tick what your current software does well. Be honest; it is your shop.</p></div></div>
  <div class="grid two">
    <div class="panel">
      <div class="panel-h"><h2>Your current software</h2><span class="muted">{{ n() }} ticked</span></div>
      @for (f of features; track f; let i = $index) {
        <label class="check"><input type="checkbox" [checked]="have()[i]" (change)="toggle(i)"><span>{{ f }}</span></label>
      }
    </div>
    <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
      <div class="panel"><h2>Coverage</h2>
        <div class="score" style="margin-top:10px">
          <div class="s"><div class="eyebrow">Your software</div><div class="num" style="font-size:22px">{{ n() }} of {{ features.length }}</div><div class="meter cur"><i [style.width.%]="n() / features.length * 100"></i></div></div>
          <div class="s"><div class="eyebrow">PharmaDesk (planned)</div><div class="num" style="font-size:22px">{{ features.length }} of {{ features.length }}</div><div class="meter"><i style="width:100%"></i></div></div>
        </div>
        <p class="muted" style="margin:12px 0 0">Costs and a full feature list can only be compared once a real build exists. This page shows intent.</p></div>
      <div class="panel"><h2>What expiry losses could cost you</h2>
        <p class="muted" style="margin:6px 0 0">In this shop's sample data, {{ inr(atRisk()) }} of stock at cost is expired or expires within 60 days.</p>
        <label class="f" for="loss" style="margin-top:10px">Stock you write off as expired in a typical month: <b class="num">{{ inr(loss()) }}</b></label>
        <input id="loss" type="range" min="0" max="100000" step="1000" [value]="loss()" (input)="loss.set(+$any($event.target).value)">
        <div class="row"><span>If early alerts and timely returns cut it by <span class="num">30%</span></span><b class="num up">{{ inr(loss() * 0.3) }} a month</b></div>
        <div class="row"><span>Per year</span><b class="num up">{{ inr(loss() * 0.3 * 12) }}</b></div>
        <p class="muted" style="margin:10px 0 0;font-size:12px">The 30% is an assumption for discussion, not a measured result.</p></div>
    </div>
  </div>
  <div class="panel"><div class="panel-h"><h2>Questions worth asking any vendor</h2></div>
    <div class="list">
      @for (q of questions; track q) { <div class="row"><span>{{ q }}</span></div> }
    </div></div>
</section>`,
})
export class Compare {
  private d = inject(DataService);
  protected inr = inr;
  protected features = FEATURES;
  protected questions = [
    "Can I see today's sales from my phone when I am not at the shop?", 'What happens to billing when the internet is down?',
    'How do I get my data out if I leave? In what format?', 'Who do I call when something breaks, and in which language?',
    'What is the full yearly cost, including updates, extra users and extra branches?',
  ];
  have = signal<boolean[]>([false, true, true, false, false, true, true, false, false, false, true, false]);
  n = computed(() => this.have().filter(Boolean).length);
  atRisk = computed(() => this.d.batches().reduce((s, b) => s + (b.qty > 0 && this.d.daysToExpiry(b) <= 60 ? b.qty * b.cost : 0), 0));
  loss = signal(12000);
  toggle(i: number) { this.have.update((a) => a.map((v, k) => (k === i ? !v : v))); }
}
