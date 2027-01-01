import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';
import { DataService } from './data.service';
import { ToastService } from './toast.service';
import { InvoiceView } from './invoice-view';
import { PrintService } from './print.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, InvoiceView],
  templateUrl: './app.html',
})
export class App {
  protected d = inject(DataService);
  protected toast = inject(ToastService);
  protected auth = inject(AuthService);
  protected print = inject(PrintService);
  private router = inject(Router);

  protected logout() { this.auth.logout(); this.router.navigateByUrl('/login'); }

  /** Batches on the shelf that are expired or expire within 60 days. */
  protected atRisk = computed(() =>
    this.d.batches().filter((b) => b.qty > 0 && this.d.daysToExpiry(b) <= 60).length);

  protected toggleTheme() {
    const root = document.documentElement;
    const cur = root.getAttribute('data-theme');
    const dark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', dark ? 'light' : 'dark');
  }
}
