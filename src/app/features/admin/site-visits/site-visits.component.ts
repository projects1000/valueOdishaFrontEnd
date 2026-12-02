import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { EntityRef } from '../../../core/models/common.model';
import { VISIT_STATUSES } from '../../../core/models/constants';
import { SiteVisit, VisitStatus } from '../../../core/models/crm.model';
import { SiteVisitService } from '../../../core/services/activity.service';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { SiteVisitDialogComponent } from './site-visit-dialog.component';

@Component({
  selector: 'app-site-visits',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, ...MATERIAL],
  template: `
    <app-page-header title="Site visits" subtitle="Schedule visits, track status and capture feedback.">
      <button mat-flat-button type="button" (click)="open()"><mat-icon>add</mat-icon> Schedule visit</button>
    </app-page-header>

    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status"><mat-option value="">All</mat-option>@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field><mat-label>From</mat-label><input matInput type="date" formControlName="from" /></mat-form-field>
      <mat-form-field><mat-label>To</mat-label><input matInput type="date" formControlName="to" /></mat-form-field>
      <mat-form-field>
        <mat-label>Representative</mat-label>
        <mat-select formControlName="assignedToId"><mat-option value="">Anyone</mat-option>@for (r of reps(); track r.id) { <mat-option [value]="r.id">{{ r.name }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-checkbox formControlName="upcoming">Upcoming only</mat-checkbox>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No site visits" emptyMessage="Scheduled visits will appear here.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Site visits</caption>
          <thead><tr><th scope="col">When</th><th scope="col">Customer</th><th scope="col">Property</th><th scope="col">Meeting location</th><th scope="col">Representative</th><th scope="col">Status</th><th scope="col">Next action</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>
            @for (v of rows(); track v.id) {
              <tr>
                <td>{{ v.scheduledAt | date: 'medium' }}</td>
                <td><a class="link" [routerLink]="['/admin/customers', v.customer.id]">{{ v.customer.name }}</a></td>
                <td>{{ v.property.title }}<br /><small class="muted">{{ v.property.id }}</small></td>
                <td>{{ v.meetingLocation }}</td>
                <td>{{ v.assignedTo?.name || '—' }}</td>
                <td><app-status-chip [value]="v.status" /></td>
                <td>{{ v.nextAction || '—' }}</td>
                <td class="actions">
                  <button mat-icon-button type="button" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for visit with ' + v.customer.name"><mat-icon>more_vert</mat-icon></button>
                  <mat-menu #menu="matMenu">
                    <button mat-menu-item type="button" (click)="open(v)"><mat-icon>edit</mat-icon> Edit / add feedback</button>
                    @for (s of statuses; track s.value) {
                      @if (s.value !== v.status) { <button mat-menu-item type="button" (click)="setStatus(v, s.value)">Mark {{ s.label.toLowerCase() }}</button> }
                    }
                  </mat-menu>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
    </app-state-view>
  `,
})
export class SiteVisitsComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(SiteVisitService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);

  protected readonly statuses = VISIT_STATUSES;
  protected readonly rows = signal<SiteVisit[]>([]);
  protected readonly reps = signal<EntityRef[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;

  protected readonly form = this.fb.group({
    status: ['' as VisitStatus | ''],
    from: [''],
    to: [''],
    assignedToId: [''],
    upcoming: [true],
  });

  constructor() {
    inject(CustomerService).representatives().subscribe({ next: (r) => this.reps.set(r), error: () => undefined });
  }

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    const v = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.service
      .list({ ...v, upcoming: v.upcoming ? true : null, page, size: this.size, sort: 'scheduledAt,asc' })
      .subscribe({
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

  protected open(visit?: SiteVisit): void {
    this.dialog
      .open(SiteVisitDialogComponent, { data: { visit }, width: '640px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe((saved) => saved && this.load(this.pageIndex()));
  }

  protected setStatus(v: SiteVisit, status: VisitStatus): void {
    const apply = () =>
      this.service.updateStatus(v.id, status).subscribe({
        next: () => {
          this.notify.success('Visit status updated.');
          this.load(this.pageIndex());
        },
        error: (e: unknown) => this.notify.error(e),
      });
    if (status === 'CANCELLED' || status === 'NO_SHOW') {
      this.confirm
        .confirm({ title: 'Update visit status?', message: `Mark this visit as ${status.replace('_', ' ').toLowerCase()}?`, confirmText: 'Update', destructive: true })
        .subscribe((ok) => ok && apply());
    } else {
      apply();
    }
  }
}
