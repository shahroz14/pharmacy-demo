import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';

const owner = { roles: ['owner'] };
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', title: 'Sign in', loadComponent: () => import('./pages/login').then((m) => m.Login) },
  { path: 'dashboard', title: 'Owner dashboard', canActivate: [authGuard], data: owner, loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard) },
  { path: 'billing', title: 'Billing counter', canActivate: [authGuard], loadComponent: () => import('./pages/billing').then((m) => m.Billing) },
  { path: 'sales', title: 'Sales', canActivate: [authGuard], loadComponent: () => import('./pages/sales').then((m) => m.Sales) },
  { path: 'stock', title: 'Stock & expiry', canActivate: [authGuard], loadComponent: () => import('./pages/stock').then((m) => m.Stock) },
  { path: 'purchase', title: 'Purchase orders', canActivate: [authGuard], data: owner, loadComponent: () => import('./pages/purchase').then((m) => m.Purchase) },
  { path: 'register', title: 'Drug registers', canActivate: [authGuard], loadComponent: () => import('./pages/register').then((m) => m.Register) },
  { path: 'compare', title: 'Compare', canActivate: [authGuard], data: owner, loadComponent: () => import('./pages/compare').then((m) => m.Compare) },
  { path: '**', redirectTo: 'dashboard' },
];
