import { Injectable, signal } from '@angular/core';
import { Invoice } from './models';

export type BillFormat = 'thermal' | 'a4';

@Injectable({ providedIn: 'root' })
export class PrintService {
  readonly invoice = signal<Invoice | null>(null);
  readonly format = signal<BillFormat>('thermal');

  open(inv: Invoice) { this.invoice.set(inv); }
  close() { this.invoice.set(null); }

  /** Sets the paper size for the chosen format, then opens the browser print dialog. */
  print() {
    const css = this.format() === 'thermal' ? '@page{size:80mm auto;margin:3mm}' : '@page{size:A4;margin:12mm}';
    let el = document.getElementById('page-style');
    if (!el) { el = document.createElement('style'); el.id = 'page-style'; document.head.appendChild(el); }
    el.textContent = css;
    setTimeout(() => window.print(), 60);
  }
}
