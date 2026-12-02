import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EntityRef } from '../../../core/models/common.model';
import { CATEGORY_OPTIONS, CUSTOMER_STATUSES, LEAD_SOURCES, PRIORITIES, categoryConfig } from '../../../core/models/constants';
import { Customer, CustomerStatus, LeadSource, Priority } from '../../../core/models/crm.model';
import { PropertyCategory } from '../../../core/models/property.model';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { LabelPipe } from '../../../shared/pipes/format.pipes';
import { DatePipe } from '@angular/common';

const SORTS = [
  { value: 'createdAt,desc', label: 'Newest first' },
  { value: 'createdAt,asc', label: 'Oldest first' },
  { value: 'name,asc', label: 'Name A–Z' },
  { value: 'priority,desc', label: 'Priority' },
  { value: 'budgetMax,desc', label: 'Budget: high to low' },
];

/** One list component powers the CRM view and the plot/apartment/duplex/farmhouse customer views. */
@Component({
  selector: 'app-customers-list',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header [title]="title()" subtitle="Search, filter and manage customers and their requirements.">
      <a mat-flat-button routerLink="/admin/customers/new"><mat-icon>person_add</mat-icon> Add customer</a>
    </app-page-header>

    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field><mat-label>Search name or mobile</mat-label><input matInput formControlName="q" /></mat-form-field>
      @if (!fixedCategory()) {
        <mat-form-field>
          <mat-label>Category</mat-label>
          <mat-select formControlName="category">
            <mat-option value="">All</mat-option>
            @for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
          </mat-select>
        </mat-form-field>
      }
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status"><mat-option value="">All</mat-option>@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Priority</mat-label>
        <mat-select formControlName="priority"><mat-option value="">All</mat-option>@for (s of priorities; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Lead source</mat-label>
        <mat-select formControlName="leadSource"><mat-option value="">All</mat-option>@for (s of sources; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Representative</mat-label>
        <mat-select formControlName="assignedToId"><mat-option value="">Anyone</mat-option>@for (r of reps(); track r.id) { <mat-option [value]="r.id">{{ r.name }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field><mat-label>District</mat-label><input matInput formControlName="district" /></mat-form-field>
      <mat-form-field>
        <mat-label>Sort by</mat-label>
        <mat-select [value]="sort()" (selectionChange)="sort.set($event.value); load(0)">@for (s of sorts; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No customers found" emptyMessage="Add a customer or adjust the filters.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{{ title() }}</caption>
          <thead><tr><th scope="col">Name</th><th scope="col">Mobile</th><th scope="col">Preference</th><th scope="col">Budget</th><th scope="col">Status</th><th scope="col">Priority</th><th scope="col">Source</th><th scope="col">Representative</th><th scope="col">Added</th></tr></thead>
          <tbody>
            @for (c of rows(); track c.id) {
              <tr>
                <td><a class="link" [routerLink]="['/admin/customers', c.id]">{{ c.name }}</a></td>
                <td>{{ c.mobile }}</td>
                <td>{{ c.preferredCategory ? (c.preferredCategory | label) : '—' }}@if (c.requirementCount && c.requirementCount > 1) { <small class="muted"> +{{ c.requirementCount - 1 }}</small> }</td>
                <td>{{ budget(c) }}</td>
                <td><app-status-chip [value]="c.status" /></td>
                <td><app-status-chip [value]="c.priority" /></td>
                <td>{{ c.leadSource | label }}</td>
                <td>{{ c.assignedTo?.name || '—' }}</td>
                <td>{{ c.createdAt | date: 'mediumDate' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
    </app-state-view>
  `,
})
export class CustomersListComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(CustomerService);
  private readonly route = inject(ActivatedRoute);

  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly statuses = CUSTOMER_STATUSES;
  protected readonly priorities = PRIORITIES;
  protected readonly sources = LEAD_SOURCES;
  protected readonly sorts = SORTS;
  protected readonly sort = signal('createdAt,desc');
  protected readonly rows = signal<Customer[]>([]);
  protected readonly reps = signal<EntityRef[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly fixedCategory = signal<PropertyCategory | ''>('');
  protected readonly title = signal('Customer CRM');
  protected size = 10;

  protected readonly form = this.fb.group({
    q: [''],
    category: ['' as PropertyCategory | ''],
    status: ['' as CustomerStatus | ''],
    priority: ['' as Priority | ''],
    leadSource: ['' as LeadSource | ''],
    assignedToId: [''],
    district: [''],
  });

  ngOnInit(): void {
    const category = (this.route.snapshot.data['category'] as PropertyCategory | '') ?? '';
    this.fixedCategory.set(category);
    this.form.controls.category.setValue(category);
    this.title.set(category ? `${categoryConfig(category)?.label} customers` : 'Customer CRM');
    this.service.representatives().subscribe({ next: (r) => this.reps.set(r), error: () => undefined });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.list({ ...this.form.getRawValue(), page, size: this.size, sort: this.sort() }).subscribe({
      next: (p) => {
        this.rows.set(p.content);
        this.total.set(p.totalElements);
        this.pageIndex.set(p.number);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e));
        this.loading.set(false);
      },
    });
  }

  protected onPage(e: PageEvent): void {
    this.size = e.pageSize;
    this.load(e.pageIndex);
  }

  protected budget(c: Customer): string {
    const f = (n: number) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;
    if (c.budgetMin != null && c.budgetMax != null) return `${f(c.budgetMin)} – ${f(c.budgetMax)}`;
    if (c.budgetMax != null) return `Up to ${f(c.budgetMax)}`;
    if (c.budgetMin != null) return `From ${f(c.budgetMin)}`;
    return '—';
  }
}
