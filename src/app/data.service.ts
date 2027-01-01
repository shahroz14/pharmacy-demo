import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Batch, Customer, Invoice, Item, PurchaseBill, Shop, Supplier } from './models';
import { addDays, diffDays } from './util';

/** Loads the hardcoded JSON once at startup. Every number in the UI is derived from these signals. */
@Injectable({ providedIn: 'root' })
export class DataService {
  private http = inject(HttpClient);

  readonly shop = signal<Shop>({ name: '', address: '', owner: '', demoDate: '2027-01-01', demoTime: '15:00' });
  readonly suppliers = signal<Supplier[]>([]);
  readonly items = signal<Item[]>([]);
  readonly batches = signal<Batch[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly purchases = signal<PurchaseBill[]>([]);

  readonly today = computed(() => this.shop().demoDate);
  readonly itemMap = computed(() => new Map(this.items().map((i) => [i.id, i])));
  readonly supplierMap = computed(() => new Map(this.suppliers().map((s) => [s.id, s])));
  readonly customerMap = computed(() => new Map(this.customers().map((c) => [c.id, c])));
  readonly batchMap = computed(() => new Map(this.batches().map((b) => [b.id, b])));

  async load() {
    const get = <T>(f: string) => firstValueFrom(this.http.get<T>(`data/${f}.json`));
    const [shop, suppliers, items, batches, customers, invoices, purchases] = await Promise.all([
      get<Shop>('shop'), get<Supplier[]>('suppliers'), get<Item[]>('items'), get<Batch[]>('batches'),
      get<Customer[]>('customers'), get<Invoice[]>('invoices'), get<PurchaseBill[]>('purchases'),
    ]);
    this.shop.set(shop); this.suppliers.set(suppliers); this.items.set(items); this.batches.set(batches);
    this.customers.set(customers); this.invoices.set(invoices); this.purchases.set(purchases);
  }

  daysToExpiry(b: Batch) { return diffDays(b.expiry, this.today()); }

  /** Units on hand in batches that are still at least `minDays` from expiry. */
  qtyWithDays(itemId: number, minDays: number) {
    return this.batches().reduce((s, b) => s + (b.itemId === itemId && this.daysToExpiry(b) >= minDays ? b.qty : 0), 0);
  }

  /** Units sold per week over the last 28 days, by item. */
  readonly weeklySales = computed(() => {
    const from = addDays(this.today(), -27);
    const m = new Map<number, number>();
    for (const inv of this.invoices()) {
      if (inv.date < from) continue;
      for (const l of inv.lines) m.set(l.itemId, (m.get(l.itemId) ?? 0) + l.qty);
    }
    for (const [k, v] of m) m.set(k, v / 4);
    return m;
  });

  /** First-expiry-first-out: split `qty` across non-expired batches, earliest expiry first. */
  allocate(itemId: number, qty: number) {
    const bs = this.batches()
      .filter((b) => b.itemId === itemId && b.qty > 0 && this.daysToExpiry(b) >= 0)
      .sort((a, b) => a.expiry.localeCompare(b.expiry));
    const out: { batch: Batch; qty: number }[] = [];
    let left = qty;
    for (const b of bs) {
      if (left <= 0) break;
      const take = Math.min(left, b.qty);
      out.push({ batch: b, qty: take }); left -= take;
    }
    return { parts: out, short: left };
  }

  nextInvoiceNo() {
    const max = this.invoices().reduce((m, v) => Math.max(m, parseInt(v.no.slice(4), 10)), 0);
    return 'INV-' + String(max + 1).padStart(5, '0');
  }

  addInvoice(inv: Invoice) {
    this.invoices.update((a) => [...a, inv]);
    const used = new Map<string, number>();
    for (const l of inv.lines) used.set(l.batchId, (used.get(l.batchId) ?? 0) + l.qty);
    this.batches.update((a) => a.map((b) => (used.has(b.id) ? { ...b, qty: b.qty - used.get(b.id)! } : b)));
  }

  markBillPaid(no: string) {
    this.purchases.update((a) => a.map((p) => (p.no === no ? { ...p, paid: true } : p)));
  }
}
