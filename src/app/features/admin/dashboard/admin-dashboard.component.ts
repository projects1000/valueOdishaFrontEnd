import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardSummary } from '../../../core/models/crm.model';
import { extractError } from '../../../core/services/error.util';
import { SettingsService } from '../../../core/services/matching.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';

interface Stat {
  label: string;
  value: number;
  link: string;
  query?: Record<string, string>;
}

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, PageHeaderComponent, StateViewComponent, ...MATERIAL],
  template: `
    <app-page-header title="Dashboard" subtitle="A quick view of listings, customers and today's work.">
      <a mat-flat-button routerLink="/admin/properties/new"><mat-icon>add</mat-icon> Add property</a>
      <a mat-stroked-button routerLink="/admin/customers/new"><mat-icon>person_add</mat-icon> Add customer</a>
    </app-page-header>

    <app-state-view [loading]="loading()" [error]="error()" (retry)="load()">
      @for (g of groups(); track g.title) {
        <h2 class="group">{{ g.title }}</h2>
        <div class="stat-grid">
          @for (s of g.stats; track s.label) {
            <a class="card stat" [routerLink]="s.link" [queryParams]="s.query">
              <strong>{{ s.value }}</strong>
              <span>{{ s.label }}</span>
            </a>
          }
        </div>
      }
    </app-state-view>
  `,
  styles: `.group { margin: 20px 0 10px; font-size: 1rem; color: var(--muted); }`,
})
export class AdminDashboardComponent implements OnInit {
  private readonly service = inject(SettingsService);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly groups = signal<{ title: string; stats: Stat[] }[]>([]);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.dashboard().subscribe({
      next: (s) => {
        this.groups.set(this.build(s));
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load the dashboard.'));
        this.loading.set(false);
      },
    });
  }

  private build(s: DashboardSummary): { title: string; stats: Stat[] }[] {
    return [
      {
        title: 'Properties',
        stats: [
          { label: 'Published', value: s.properties.published, link: '/admin/properties', query: { status: 'PUBLISHED' } },
          { label: 'Drafts', value: s.properties.draft, link: '/admin/properties', query: { status: 'DRAFT' } },
          { label: 'Featured', value: s.properties.featured, link: '/admin/properties' },
          { label: 'Archived', value: s.properties.archived, link: '/admin/properties', query: { status: 'ARCHIVED' } },
        ],
      },
      {
        title: 'Customers and enquiries',
        stats: [
          { label: 'New enquiries', value: s.enquiries.new, link: '/admin/enquiries' },
          { label: 'Total customers', value: s.customers.total, link: '/admin/customers' },
          { label: 'Plot customers', value: s.customers.plot, link: '/admin/plot-customers' },
          { label: 'Apartment customers', value: s.customers.apartment, link: '/admin/apartment-customers' },
          { label: 'Duplex customers', value: s.customers.duplex, link: '/admin/duplex-customers' },
          { label: 'Farmhouse customers', value: s.customers.farmhouse, link: '/admin/farmhouse-customers' },
        ],
      },
      {
        title: 'Today',
        stats: [
          { label: 'Site visits today', value: s.visits.today, link: '/admin/site-visits' },
          { label: 'Upcoming visits', value: s.visits.upcoming, link: '/admin/site-visits' },
          { label: 'Follow-ups due today', value: s.followUps.dueToday, link: '/admin/follow-ups' },
          { label: 'Overdue follow-ups', value: s.followUps.overdue, link: '/admin/follow-ups' },
          { label: 'WhatsApp pending', value: s.notifications.pending, link: '/admin/whatsapp' },
          { label: 'WhatsApp failed', value: s.notifications.failed, link: '/admin/whatsapp' },
        ],
      },
    ];
  }
}
