import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSidenav } from '@angular/material/sidenav';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Role } from '../../../core/models/auth.model';
import { MATERIAL } from '../../../shared/material';

interface NavItem {
  label: string;
  icon: string;
  link: string;
  roles?: Role[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', icon: 'dashboard', link: 'dashboard' },
      { label: 'Customer enquiries', icon: 'mark_email_unread', link: 'enquiries' },
    ],
  },
  {
    title: 'Properties',
    items: [
      { label: 'Manage properties', icon: 'home_work', link: 'properties' },
      { label: 'Add property', icon: 'add_home', link: 'properties/new' },
      { label: 'Images & documents', icon: 'perm_media', link: 'media' },
      { label: 'Builders', icon: 'engineering', link: 'builders' },
      { label: 'Locations', icon: 'location_on', link: 'locations' },
    ],
  },
  {
    title: 'Customers',
    items: [
      { label: 'Customer CRM', icon: 'groups', link: 'customers' },
      { label: 'Plot customers', icon: 'landscape', link: 'plot-customers' },
      { label: 'Apartment customers', icon: 'apartment', link: 'apartment-customers' },
      { label: 'Duplex customers', icon: 'home', link: 'duplex-customers' },
      { label: 'Farmhouse customers', icon: 'agriculture', link: 'farmhouse-customers' },
      { label: 'Requirements', icon: 'checklist', link: 'requirements' },
    ],
  },
  {
    title: 'Activity',
    items: [
      { label: 'Site visits', icon: 'event', link: 'site-visits' },
      { label: 'Follow-ups', icon: 'phone_callback', link: 'follow-ups' },
      { label: 'Property matching', icon: 'join_inner', link: 'matching' },
      { label: 'WhatsApp notifications', icon: 'chat', link: 'whatsapp' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Reports & exports', icon: 'table_view', link: 'reports' },
      { label: 'Settings', icon: 'settings', link: 'settings', roles: ['ADMIN'] },
    ],
  },
];

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ...MATERIAL],
  template: `
    <a class="skip-link" href="#admin-main">Skip to main content</a>
    <mat-toolbar class="top">
      @if (mobile()) {
        <button mat-icon-button type="button" aria-label="Open navigation" (click)="sidenav().toggle()"><mat-icon>menu</mat-icon></button>
      }
      <a routerLink="/admin/dashboard" class="brand">Value Odisha <small>Admin</small></a>
      <span class="spacer"></span>
      <a mat-button routerLink="/" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> View site</a>
      <button mat-button type="button" [matMenuTriggerFor]="menu" aria-label="Account menu">
        <mat-icon>account_circle</mat-icon> {{ auth.user()?.name }}
      </button>
      <mat-menu #menu="matMenu">
        <button mat-menu-item type="button" (click)="auth.logout()"><mat-icon>logout</mat-icon> Sign out</button>
      </mat-menu>
    </mat-toolbar>

    <mat-sidenav-container class="container-shell">
      <mat-sidenav #nav [mode]="mobile() ? 'over' : 'side'" [opened]="!mobile()" [fixedInViewport]="mobile()" fixedTopGap="64">
        <nav aria-label="Admin">
          @for (g of groups(); track g.title) {
            <h2 class="nav-title">{{ g.title }}</h2>
            @for (i of g.items; track i.link) {
              <a [routerLink]="i.link" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" (click)="mobile() && nav.close()">
                <mat-icon>{{ i.icon }}</mat-icon> {{ i.label }}
              </a>
            }
          }
        </nav>
      </mat-sidenav>
      <mat-sidenav-content>
        <main id="admin-main" class="admin-main"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    :host { display: block; }
    .top { position: sticky; top: 0; z-index: 10; background: var(--green-950); color: #fff; }
    .top button, .top a[mat-button] { color: #fff; }
    .brand { font: 800 1.1rem 'Manrope', sans-serif; color: #fff; }
    .brand small { font-weight: 500; opacity: .7; margin-left: 6px; }
    .spacer { flex: 1; }
    .container-shell { min-height: calc(100vh - 64px); background: var(--canvas); }
    mat-sidenav { width: 264px; border-right: 1px solid var(--line); }
    nav { display: grid; padding: 8px 10px 24px; }
    .nav-title { margin: 14px 8px 4px; font: 700 .7rem 'DM Sans', sans-serif; text-transform: uppercase; letter-spacing: .12em; color: var(--muted); }
    nav a { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 8px; color: #2e4038; font-weight: 600; font-size: .92rem; }
    nav a:hover { background: var(--green-100); }
    nav a.active { background: var(--green-900); color: #fff; }
    .admin-main { padding: 24px; max-width: 1400px; }
    @media (max-width: 600px) { .admin-main { padding: 16px; } }
  `,
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly sidenav = viewChild.required<MatSidenav>('nav');

  protected readonly mobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 960px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly groups = computed(() =>
    NAV.map((g) => ({ ...g, items: g.items.filter((i) => this.auth.hasAnyRole(i.roles)) })).filter((g) => g.items.length),
  );
}
