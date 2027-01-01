import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  template: `
<section class="login">
  <div class="panel login-card">
    <div class="brand" style="padding:0"><div class="brand-mark"><svg viewBox="0 0 64 64" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M26 8h12a2 2 0 0 1 2 2v14h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H40v14a2 2 0 0 1-2 2H26a2 2 0 0 1-2-2V40H10a2 2 0 0 1-2-2V26a2 2 0 0 1 2-2h14V10a2 2 0 0 1 2-2z"/></svg></div><div><b>PharmaDesk</b><small>Pharmacy management, in the cloud</small></div></div>
    <h1 style="margin-top:18px">Sign in</h1>
    <p class="muted" style="margin:4px 0 16px">Use one of the demo accounts below.</p>
    <form (submit)="submit($event)" style="display:flex;flex-direction:column;gap:12px">
      <label class="f" for="u">Username<input id="u" type="text" autocomplete="username" [value]="username()" (input)="username.set($any($event.target).value)"></label>
      <label class="f" for="p">Password<input id="p" type="password" autocomplete="current-password" [value]="password()" (input)="password.set($any($event.target).value)"></label>
      <div class="err" role="alert">{{ error() }}</div>
      <button class="btn primary" type="submit">Sign in</button>
    </form>
    <div class="demo-accts">
      <div class="eyebrow">Demo accounts (password demo123)</div>
      @for (a of auth.accounts; track a.username) {
        <button class="btn" type="button" (click)="fill(a.username, a.password)"><b>{{ a.username }}</b> <span class="muted">{{ a.role === 'owner' ? 'Owner: all screens' : 'Staff: billing, stock, registers' }}</span></button>
      }
    </div>
  </div>
</section>`,
})
export class Login {
  protected auth = inject(AuthService);
  private router = inject(Router);
  username = signal(''); password = signal(''); error = signal('');

  fill(u: string, p: string) { this.username.set(u); this.password.set(p); this.error.set(''); }
  submit(e: Event) {
    e.preventDefault();
    if (this.auth.login(this.username(), this.password())) this.router.navigateByUrl(this.auth.home());
    else this.error.set('Wrong username or password.');
  }
}
