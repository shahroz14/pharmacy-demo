export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const inr2 = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const D = (s: string) => new Date(s + 'T00:00:00Z');
export const diffDays = (a: string, b: string) => Math.round((D(a).getTime() - D(b).getTime()) / 864e5);
export const addDays = (s: string, n: number) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
export const fmtDate = (s: string) => D(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const fmtShort = (s: string) => D(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtMonth = (s: string) => D(s).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const weekday = (s: string) => D(s).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });

export interface TotalsLine { mrp: number; qty: number; gst: number; }
export interface Totals {
  gross: number; discount: number; net: number; taxable: number; tax: number; round: number; total: number;
  slabs: { gst: number; taxable: number; tax: number }[];
}
/** MRP already includes GST, so taxable value is backed out of the (discounted) line amount. */
export function computeTotals(lines: TotalsLine[], discountPct: number): Totals {
  const f = 1 - discountPct / 100;
  let gross = 0, taxable = 0, tax = 0;
  const by = new Map<number, { taxable: number; tax: number }>();
  for (const l of lines) {
    const amt = l.mrp * l.qty;
    const net = amt * f;
    const t = net / (1 + l.gst / 100);
    gross += amt; taxable += t; tax += net - t;
    const s = by.get(l.gst) ?? { taxable: 0, tax: 0 };
    s.taxable += t; s.tax += net - t; by.set(l.gst, s);
  }
  const net = gross * f;
  const total = Math.round(net);
  return {
    gross, discount: gross - net, net, taxable, tax, round: total - net, total,
    slabs: [...by.entries()].sort((a, b) => a[0] - b[0]).map(([gst, v]) => ({ gst, ...v })),
  };
}
