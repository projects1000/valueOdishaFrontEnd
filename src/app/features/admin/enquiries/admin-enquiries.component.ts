import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { ENQUIRY_STATUSES } from '../../../core/models/constants';
import { Enquiry, EnquiryStatus } from '../../../core/models/crm.model';
import { EnquiryService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { LabelPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'app-admin-enquiries',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Customer enquiries" subtitle="Website enquiries. Convert them into customers without creating duplicates." />
    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field><mat-label>Search name or mobile</mat-label><input matInput formControlName="q" /></mat-form-field>
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status"><mat-option value="">All</mat-option>@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No enquiries" emptyMessage="Enquiries submitted on the website will appear here.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Enquiries</caption>
          <thead><tr><th scope="col">Received</th><th scope="col">Name</th><th scope="col">Mobile</th><th scope="col">Property</th><th scope="col">Requirements</th><th scope="col">WhatsApp consent</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>
            @for (e of rows(); track e.id) {
              <tr>
                <td>{{ e.createdAt | date: 'medium' }}</td>
                <td>{{ e.name }}</td>
                <td><a [href]="'tel:' + e.mobile">{{ e.mobile }}</a></td>
                <td>@if (e.propertyId) { <a class="link" [routerLink]="['/admin/properties', e.propertyId, 'edit']">{{ e.propertyTitle || e.propertyId }}</a> } @else { {{ e.preferredCategory ? (e.preferredCategory | label) : '—' }} }</td>
                <td>{{ e.requirements || '—' }}</td>
                <td>{{ e.whatsappConsent ? 'Opted in' : 'No' }}</td>
                <td><app-status-chip [value]="e.status" /></td>
                <td class="actions">
                  <button mat-icon-button type="button" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for ' + e.name"><mat-icon>more_vert</mat-icon></button>
                  <mat-menu #menu="matMenu">
                    @if (e.customerId) { <a mat-menu-item [routerLink]="['/admin/customers', e.customerId]"><mat-icon>person</mat-icon> Open customer</a> }
                    @else { <button mat-menu-item type="button" (click)="convert(e)"><mat-icon>person_add</mat-icon> Convert to customer</button> }
                    @for (s of statuses; track s.value) {
                      @if (s.value !== e.status && s.value !== 'CONVERTED') { <button mat-menu-item type="button" (click)="setStatus(e, s.value)">Mark {{ s.label.toLowerCase() }}</button> }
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
export class AdminEnquiriesComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(EnquiryService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  protected readonly statuses = ENQUIRY_STATUSES;
  protected readonly rows = signal<Enquiry[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;
  protected readonly form = this.fb.group({ q: [''], status: ['' as EnquiryStatus | ''] });

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.list({ ...this.form.getRawValue(), page, size: this.size }).subscribe({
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

  protected setStatus(e: Enquiry, status: EnquiryStatus): void {
    this.service.updateStatus(e.id, status).subscribe({
      next: () => {
        this.notify.success('Enquiry updated.');
        this.load(this.pageIndex());
      },
      error: (err: unknown) => this.notify.error(err),
    });
  }

  protected convert(e: Enquiry): void {
    this.confirm
      .confirm({
        title: 'Convert to customer?',
        message: `${e.name} (${e.mobile}) will be added to the CRM. If this mobile number already exists, the enquiry is linked to the existing customer.`,
        confirmText: 'Convert',
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.convert(e.id).subscribe({
          next: () => {
            this.notify.success('Enquiry converted.');
            this.load(this.pageIndex());
          },
          error: (err: unknown) => this.notify.error(err),
        });
      });
  }
}
