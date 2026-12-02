import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { CATEGORY_OPTIONS, PURPOSES } from '../../../core/models/constants';
import { CustomerRequirement, Purpose } from '../../../core/models/crm.model';
import { PropertyCategory } from '../../../core/models/property.model';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { AreaPipe, InrPipe, LabelPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'app-requirements-list',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, StateViewComponent, StatusChipComponent, InrPipe, AreaPipe, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Customer requirements" subtitle="Every active and past requirement across all customers." />
    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field><mat-label>Search customer</mat-label><input matInput formControlName="q" /></mat-form-field>
      <mat-form-field>
        <mat-label>Category</mat-label>
        <mat-select formControlName="category"><mat-option value="">All</mat-option>@for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Purpose</mat-label>
        <mat-select formControlName="purpose"><mat-option value="">All</mat-option>@for (p of purposes; track p.value) { <mat-option [value]="p.value">{{ p.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-checkbox formControlName="activeOnly">Active only</mat-checkbox>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No requirements" emptyMessage="Requirements added to customers will appear here.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Customer requirements</caption>
          <thead><tr><th scope="col">Customer</th><th scope="col">Category</th><th scope="col">Purpose</th><th scope="col">Budget</th><th scope="col">Area</th><th scope="col">BHK</th><th scope="col">Locations</th><th scope="col">Status</th></tr></thead>
          <tbody>
            @for (r of rows(); track r.id) {
              <tr>
                <td><a class="link" [routerLink]="['/admin/customers', r.customerId]">{{ r.customerName || r.customerId }}</a></td>
                <td>{{ r.category | label }}</td>
                <td>{{ r.purpose | label }}</td>
                <td>{{ r.budgetMin != null ? (r.budgetMin | inr) : '—' }} – {{ r.budgetMax != null ? (r.budgetMax | inr) : '—' }}</td>
                <td>{{ r.areaMin != null ? (r.areaMin | area: r.areaUnit) : '—' }} – {{ r.areaMax != null ? (r.areaMax | area: r.areaUnit) : '—' }}</td>
                <td>{{ r.bhk || '—' }}</td>
                <td>{{ places(r) }}</td>
                <td><app-status-chip [value]="r.active ? 'PUBLISHED' : 'ARCHIVED'" [text]="r.active ? 'Active' : 'Inactive'" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
    </app-state-view>
  `,
})
export class RequirementsListComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(CustomerService);

  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly purposes = PURPOSES;
  protected readonly rows = signal<CustomerRequirement[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;

  protected readonly form = this.fb.group({
    q: [''],
    category: ['' as PropertyCategory | ''],
    purpose: ['' as Purpose | ''],
    activeOnly: [true],
  });

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    const { activeOnly, ...rest } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.service.listRequirements({ ...rest, active: activeOnly ? true : null, page, size: this.size }).subscribe({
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

  protected places(r: CustomerRequirement): string {
    return [...r.localities, ...r.cities, ...r.districts].join(', ') || 'Any';
  }

  protected onPage(e: PageEvent): void {
    this.size = e.pageSize;
    this.load(e.pageIndex);
  }
}
