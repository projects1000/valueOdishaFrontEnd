import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CONSENT_STATUSES } from '../../../core/models/constants';
import { Customer, CustomerRequirement, FollowUp, SiteVisit } from '../../../core/models/crm.model';
import { FollowUpService, SiteVisitService } from '../../../core/services/activity.service';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { AreaPipe, InrPipe, LabelPipe } from '../../../shared/pipes/format.pipes';
import { FollowUpDialogComponent } from '../follow-ups/follow-up-dialog.component';
import { SiteVisitDialogComponent } from '../site-visits/site-visit-dialog.component';
import { RequirementDialogComponent } from './requirement-dialog.component';

@Component({
  selector: 'app-customer-detail',
  imports: [RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, InrPipe, AreaPipe, LabelPipe, ...MATERIAL],
  template: `
    <app-state-view [loading]="loading()" [error]="error()" (retry)="load()">
      @if (customer(); as c) {
        <app-page-header [title]="c.name" [subtitle]="'Customer since ' + (c.createdAt | date: 'mediumDate')">
          <a mat-stroked-button [routerLink]="['/admin/customers', c.id, 'edit']"><mat-icon>edit</mat-icon> Edit</a>
          <a mat-flat-button [routerLink]="['/admin/matching']" [queryParams]="{ customerId: c.id }"><mat-icon>join_inner</mat-icon> Find matching properties</a>
        </app-page-header>

        <section class="panel">
          <h2>Profile</h2>
          <dl class="profile">
            <div><dt>Mobile</dt><dd><a [href]="'tel:' + c.mobile">{{ c.mobile }}</a></dd></div>
            <div><dt>WhatsApp number</dt><dd>{{ c.whatsappNumber || '—' }}</dd></div>
            <div><dt>Status</dt><dd><app-status-chip [value]="c.status" /></dd></div>
            <div><dt>Priority</dt><dd><app-status-chip [value]="c.priority" /></dd></div>
            <div><dt>Lead source</dt><dd>{{ c.leadSource | label }}</dd></div>
            <div><dt>Representative</dt><dd>{{ c.assignedTo?.name || 'Unassigned' }}</dd></div>
            <div>
              <dt>WhatsApp consent</dt>
              <dd><app-status-chip [value]="c.whatsappConsent" [text]="consentLabel()" />@if (c.whatsappConsentAt) { <small class="muted"> {{ c.whatsappConsentAt | date: 'medium' }}</small> }</dd>
            </div>
          </dl>
          @if (c.notes) { <p>{{ c.notes }}</p> }
        </section>

        <section class="panel">
          <div class="row"><h2>Requirements</h2><button mat-stroked-button type="button" (click)="editRequirement()"><mat-icon>add</mat-icon> Add requirement</button></div>
          @if (requirements().length) {
            <div class="req-grid">
              @for (r of requirements(); track r.id) {
                <article class="card req">
                  <div class="row"><strong>{{ r.category | label }} · {{ r.purpose | label }}</strong>
                    <button mat-icon-button type="button" aria-label="Edit requirement" (click)="editRequirement(r)"><mat-icon>edit</mat-icon></button></div>
                  <p>Budget: {{ r.budgetMin !== null && r.budgetMin !== undefined ? (r.budgetMin | inr) : '—' }} to {{ r.budgetMax !== null && r.budgetMax !== undefined ? (r.budgetMax | inr) : '—' }}</p>
                  <p>Area: {{ r.areaMin !== null && r.areaMin !== undefined ? (r.areaMin | area: r.areaUnit) : '—' }} to {{ r.areaMax !== null && r.areaMax !== undefined ? (r.areaMax | area: r.areaUnit) : '—' }}</p>
                  @if (r.bhk) { <p>BHK / bedrooms: {{ r.bhk }}</p> }
                  <p>Locations: {{ locations(r) }}</p>
                  @if (r.notes) { <p class="muted">{{ r.notes }}</p> }
                </article>
              }
            </div>
          } @else { <p class="muted">No requirements recorded yet.</p> }
        </section>

        <section class="panel">
          <div class="row"><h2>Site visits</h2><button mat-stroked-button type="button" (click)="scheduleVisit()"><mat-icon>event</mat-icon> Schedule visit</button></div>
          @if (visits().length) {
            <ul class="timeline">
              @for (v of visits(); track v.id) {
                <li>{{ v.scheduledAt | date: 'medium' }} — {{ v.property.title }} <app-status-chip [value]="v.status" />@if (v.feedback) { <br /><span class="muted">Feedback: {{ v.feedback }}</span> }</li>
              }
            </ul>
          } @else { <p class="muted">No site visits yet.</p> }
        </section>

        <section class="panel">
          <div class="row"><h2>Follow-up history</h2><button mat-stroked-button type="button" (click)="logFollowUp()"><mat-icon>add</mat-icon> Log follow-up</button></div>
          @if (followUps().length) {
            <ul class="timeline">
              @for (f of followUps(); track f.id) {
                <li>{{ f.createdAt | date: 'medium' }} — {{ f.type | label }}: {{ f.outcome | label }}
                  @if (f.nextFollowUpDate) { · next {{ f.nextFollowUpDate | date: 'mediumDate' }} }
                  @if (f.notes) { <br /><span class="muted">{{ f.notes }}</span> }</li>
              }
            </ul>
          } @else { <p class="muted">No follow-ups logged yet.</p> }
        </section>
      }
    </app-state-view>
  `,
  styles: `
    .profile { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; margin: 0; }
    .profile dt { color: var(--muted); font-size: .78rem; } .profile dd { margin: 2px 0 0; font-weight: 600; }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
    .row h2 { margin: 0; }
    .req-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .req { padding: 14px; } .req p { margin: 4px 0; }
    .timeline { margin: 0; padding-left: 18px; display: grid; gap: 10px; }
  `,
})
export class CustomerDetailComponent implements OnInit {
  readonly id = input.required<string>();

  private readonly customers = inject(CustomerService);
  private readonly visitService = inject(SiteVisitService);
  private readonly followUpService = inject(FollowUpService);
  private readonly dialog = inject(MatDialog);

  protected readonly customer = signal<Customer | null>(null);
  protected readonly requirements = signal<CustomerRequirement[]>([]);
  protected readonly visits = signal<SiteVisit[]>([]);
  protected readonly followUps = signal<FollowUp[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly consentLabel = computed(
    () => CONSENT_STATUSES.find((s) => s.value === this.customer()?.whatsappConsent)?.label ?? '',
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      customer: this.customers.get(this.id()),
      requirements: this.customers.requirements(this.id()),
      visits: this.visitService.forCustomer(this.id()),
      followUps: this.followUpService.history(this.id()),
    }).subscribe({
      next: (r) => {
        this.customer.set(r.customer);
        this.requirements.set(r.requirements);
        this.visits.set(r.visits);
        this.followUps.set(r.followUps);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load this customer.'));
        this.loading.set(false);
      },
    });
  }

  protected locations(r: CustomerRequirement): string {
    const parts = [...r.localities, ...r.cities, ...r.districts];
    return parts.length ? parts.join(', ') : 'Any';
  }

  private reload = (saved: unknown) => saved && this.load();
  private picker() {
    const c = this.customer();
    return c ? { id: c.id, label: `${c.name} · ${c.mobile}` } : undefined;
  }

  protected editRequirement(requirement?: CustomerRequirement): void {
    this.dialog
      .open(RequirementDialogComponent, { data: { customerId: this.id(), requirement }, width: '720px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe(this.reload);
  }

  protected scheduleVisit(): void {
    this.dialog
      .open(SiteVisitDialogComponent, { data: { customer: this.picker() }, width: '640px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe(this.reload);
  }

  protected logFollowUp(): void {
    this.dialog
      .open(FollowUpDialogComponent, { data: { customer: this.picker() }, width: '560px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe(this.reload);
  }
}
