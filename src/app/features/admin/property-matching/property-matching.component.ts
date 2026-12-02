import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Customer, CustomerRequirement, MatchFlag, MatchResult, NotificationLog } from '../../../core/models/crm.model';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { MatchingService, WhatsappService } from '../../../core/services/matching.service';
import { NotifyService } from '../../../core/services/notify.service';
import { PickerSources } from '../../../core/services/picker.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { EntityPickerComponent, PickerOption } from '../../../shared/components/entity-picker.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { AreaPipe, InrPipe, LabelPipe } from '../../../shared/pipes/format.pipes';

const FLAG_LABELS: Record<MatchFlag, string> = {
  EXCEEDS_BUDGET: 'Exceeds budget',
  BELOW_BUDGET: 'Below budget',
  DIFFERENT_LOCATION: 'Different location',
  AREA_MISMATCH: 'Area differs',
  BHK_MISMATCH: 'BHK differs',
  DIFFERENT_CATEGORY: 'Different category',
  OTHER: 'Other difference',
};

@Component({
  selector: 'app-property-matching',
  imports: [ReactiveFormsModule, RouterLink, EntityPickerComponent, PageHeaderComponent, StateViewComponent, StatusChipComponent, InrPipe, AreaPipe, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Property matching" subtitle="Find published properties for a customer. Alternatives are kept and clearly labelled." />

    <section class="panel">
      <div class="picker">
        <app-entity-picker label="Customer" [formControl]="customerControl" [fetch]="sources.customers" />
        <mat-form-field>
          <mat-label>Requirement</mat-label>
          <mat-select [value]="requirementId()" (selectionChange)="requirementId.set($event.value)" [disabled]="!requirements().length">
            <mat-option value="">All requirements</mat-option>
            @for (r of requirements(); track r.id) { <mat-option [value]="r.id">{{ r.category | label }} · {{ r.purpose | label }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <button mat-flat-button type="button" [disabled]="!customer() || loading()" (click)="find()"><mat-icon>search</mat-icon> Find matching properties</button>
      </div>
      @if (customer(); as c) {
        <p class="muted">
          <a class="link" [routerLink]="['/admin/customers', c.id]">{{ c.name }}</a> · {{ c.mobile }} · WhatsApp:
          <app-status-chip [value]="c.whatsappConsent" />
        </p>
      }
    </section>

    @if (searched()) {
      <app-state-view [loading]="loading()" [error]="error()" [empty]="!results().length" (retry)="find()" loadingText="Finding matches…"
        emptyTitle="No matching properties" emptyMessage="No published properties are close to this customer's requirements yet.">
        <div class="row">
          <p role="status">{{ results().length }} propert{{ results().length === 1 ? 'y' : 'ies' }} found, best matches first.</p>
          <button mat-flat-button type="button" [disabled]="!canShare()" (click)="share()">
            <mat-icon>chat</mat-icon> Share {{ selected().size }} via WhatsApp
          </button>
        </div>
        @if (customer() && customer()!.whatsappConsent !== 'GRANTED') {
          <p class="alert" role="alert">This customer has not opted in to WhatsApp messages, so sharing is disabled.</p>
        }
        <div class="results">
          @for (m of results(); track m.property.id) {
            <article class="card result">
              <div class="result__head">
                <mat-checkbox [checked]="selected().has(m.property.id)" (change)="toggle(m.property.id)" [attr.aria-label]="'Select ' + m.property.title" />
                <div>
                  <h3>{{ m.property.title }}</h3>
                  <p class="muted">{{ m.property.id }} · {{ m.property.category | label }} · {{ m.property.locality || m.property.city }}, {{ m.property.district }}</p>
                </div>
                <div class="score" [attr.aria-label]="'Match score ' + m.score + ' percent'"><strong>{{ m.score }}%</strong><span>match</span></div>
              </div>
              <mat-progress-bar mode="determinate" [value]="m.score" />
              <p><strong>{{ m.property.price | inr }}</strong> · {{ m.property.area | area: m.property.areaUnit }}</p>
              @if (m.flags.length) {
                <div class="flags">@for (f of m.flags; track f) { <span class="status" data-status="PENDING">{{ flagLabel(f) }}</span> }</div>
              }
              @if (m.mismatches.length) {
                <ul class="reasons">@for (r of m.mismatches; track r) { <li>{{ r }}</li> }</ul>
              }
              @if (m.matchedCriteria.length) { <p class="muted">Matches: {{ m.matchedCriteria.join(', ') }}</p> }
            </article>
          }
        </div>
      </app-state-view>
    }

    @if (shared().length) {
      <section class="panel">
        <h2>Share results</h2>
        <ul>@for (n of shared(); track n.id) { <li>{{ n.property.title }} — <app-status-chip [value]="n.status" />@if (n.errorMessage) { <span class="form-error"> {{ n.errorMessage }}</span> }</li> }</ul>
      </section>
    }
  `,
  styles: `
    .picker { display: grid; grid-template-columns: 2fr 1.4fr auto; gap: 12px; align-items: start; }
    .picker button { height: 56px; }
    .row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
    .results { display: grid; gap: 14px; }
    .result { padding: 16px; }
    .result h3 { margin: 0; font-size: 1.05rem; }
    .result p { margin: 4px 0; }
    .result__head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
    .result__head > div:nth-child(2) { flex: 1; }
    .score { text-align: center; } .score strong { display: block; font: 800 1.5rem 'Manrope', sans-serif; color: var(--green-900); } .score span { font-size: .72rem; color: var(--muted); }
    .flags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .reasons { margin: 4px 0; padding-left: 18px; color: #7a5800; }
    @media (max-width: 800px) { .picker { grid-template-columns: 1fr; } }
  `,
})
export class PropertyMatchingComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly customers = inject(CustomerService);
  private readonly matching = inject(MatchingService);
  private readonly whatsapp = inject(WhatsappService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  protected readonly sources = inject(PickerSources);

  protected readonly customerControl = new FormControl<PickerOption | null>(null);
  protected readonly customer = signal<Customer | null>(null);
  protected readonly requirements = signal<CustomerRequirement[]>([]);
  protected readonly requirementId = signal('');
  protected readonly results = signal<MatchResult[]>([]);
  protected readonly selected = signal<Set<string>>(new Set());
  protected readonly shared = signal<NotificationLog[]>([]);
  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly canShare = computed(() => this.customer()?.whatsappConsent === 'GRANTED' && this.selected().size > 0);

  constructor() {
    this.customerControl.valueChanges.subscribe((option) => {
      this.results.set([]);
      this.searched.set(false);
      this.shared.set([]);
      this.selected.set(new Set());
      this.requirementId.set('');
      if (option) this.loadCustomer(option.id);
      else {
        this.customer.set(null);
        this.requirements.set([]);
      }
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('customerId');
    if (!id) return;
    this.customers.get(id).subscribe({
      next: (c) => {
        this.customerControl.setValue({ id: c.id, label: `${c.name} · ${c.mobile}` });
        this.find();
      },
      error: (e: unknown) => this.notify.error(e),
    });
  }

  private loadCustomer(id: string): void {
    this.customers.get(id).subscribe({ next: (c) => this.customer.set(c), error: (e: unknown) => this.notify.error(e) });
    this.customers.requirements(id).subscribe({ next: (r) => this.requirements.set(r), error: () => this.requirements.set([]) });
  }

  protected flagLabel(f: MatchFlag): string {
    return FLAG_LABELS[f] ?? f;
  }

  protected find(): void {
    const option = this.customerControl.value;
    if (!option) return;
    this.searched.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.matching.forCustomer(option.id, this.requirementId() || null).subscribe({
      next: (r) => {
        this.results.set([...r].sort((a, b) => b.score - a.score));
        this.selected.set(new Set());
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not find matches.'));
        this.loading.set(false);
      },
    });
  }

  protected toggle(id: string): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected share(): void {
    const c = this.customer();
    if (!c) return;
    this.confirm
      .confirm({
        title: 'Share via WhatsApp?',
        message: `Send ${this.selected().size} property detail message(s) to ${c.name}? Messages are sent by the server using approved templates.`,
        confirmText: 'Send',
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.whatsapp.share(c.id, [...this.selected()]).subscribe({
          next: (r) => {
            this.shared.set(r);
            this.notify.success('Messages queued for sending.');
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }
}
