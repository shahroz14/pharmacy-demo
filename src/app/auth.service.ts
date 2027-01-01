import { Injectable, computed, signal } from '@angular/core';

export type Role = 'owner' | 'staff';
export interface User { username: string; name: string; role: Role; }

// Hardcoded demo accounts. Client-side only: this is a prototype gate, not real security.
const ACCOUNTS: (User & { password: string })[] = [
  { username: 'mohsin', password: 'demo123', name: 'Mohsin Raza Khan', role: 'owner' },
  { username: 'counter', password: 'demo123', name: 'Counter staff', role: 'staff' },
];
const KEY = 'luqmaan-demo-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(this.restore());
  readonly home = computed(() => (this.user()?.role === 'staff' ? '/billing' : '/dashboard'));
  readonly accounts = ACCOUNTS.map(({ password, ...u }) => ({ ...u, password }));

  login(username: string, password: string): boolean {
    const a = ACCOUNTS.find((x) => x.username === username.trim().toLowerCase() && x.password === password);
    if (!a) return false;
    const { password: _p, ...u } = a;
    this.user.set(u);
    try { sessionStorage.setItem(KEY, JSON.stringify(u)); } catch { /* storage may be blocked */ }
    return true;
  }

  logout() {
    this.user.set(null);
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  }

  can(...roles: Role[]) { const u = this.user(); return !!u && roles.includes(u.role); }

  private restore(): User | null {
    try { const s = sessionStorage.getItem(KEY); return s ? (JSON.parse(s) as User) : null; } catch { return null; }
  }
}
