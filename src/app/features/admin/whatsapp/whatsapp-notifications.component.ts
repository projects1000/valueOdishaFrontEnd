import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { NOTIFICATION_STATUSES } from '../../../core/models/constants';
import { NotificationLog, NotificationMode, NotificationStatus } from '../../../core/models/crm.model';
import { extractError } from '../../../core/services/error.util';
import { SettingsService, WhatsappService } from '../../../core/services/matching.service';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { LabelPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'app-whatsapp-notifications',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="WhatsApp notifications" subtitle="Property alerts and shares sent by the server through the WhatsApp Business Platform.">
      <button mat-stroked-button type="button" (click)="load(pageIndex())"><mat-icon>refresh</mat-icon> Refresh</button>
    </app-page-header>

    <p class="alert info" role="note">
      Sending mode: <strong>{{ mode() === 'AUTOMATIC' ? 'Automatic' : 'Manual approval' }}</strong>.
      Only customers who opted in are messaged, and the server prevents duplicate notifications for the same property and customer.
      Change the mode in <a class="link" routerLink="/admin/settings">Settings</a>.
    </p>

    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status"><mat-option value="">All</mat-option>@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <mat-form-field><mat-label>Property ID</mat-label><input matInput formControlName="propertyId" /></mat-form-field>
      <mat-form-field><mat-label>Customer ID</mat-label><input matInput formControlName="customerId" /></mat-form-field>
      <button mat-flat-button type="submit">Filter</button>
      @if (pendingIds().length) {
        <button mat-stroked-button type="button" (click)="approve()"><mat-icon>check</mat-icon> Approve {{ pendingIds().length }} selected</button>
        <button mat-stroked-button type="button" class="danger" (click)="cancel()">Cancel selected</button>
      }
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No notifications yet" emptyMessage="Notifications appear here after a property is published or shared.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Notification history</caption>
          <thead><tr><th scope="col"><span class="sr-only">Select</span></th><th scope="col">Created</th><th scope="col">Customer</th><th scope="col">Property</th><th scope="col">Type</th><th scope="col">Score</th><th scope="col">Status</th><th scope="col">Details</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>
            @for (n of rows(); track n.id) {
              <tr>
                <td>@if (n.status === 'PENDING_APPROVAL') { <mat-checkbox [checked]="picked().has(n.id)" (change)="toggle(n.id)" [attr.aria-label]="'Select notification for ' + n.customer.name" /> }</td>
                <td>{{ n.createdAt | date: 'short' }}</td>
                <td><a class="link" [routerLink]="['/admin/customers', n.customer.id]">{{ n.customer.name }}</a></td>
                <td>{{ n.property.title }}<br /><small class="muted">{{ n.property.id }}</small></td>
                <td>{{ n.kind | label }}</td>
                <td>{{ n.matchScore != null ? n.matchScore + '%' : '—' }}</td>
                <td><app-status-chip [value]="n.status" /></td>
                <td>
                  @if (n.errorMessage) { <span class="form-error">{{ n.errorCode ? n.errorCode + ': ' : '' }}{{ n.errorMessage }}</span> }
                  @else if (n.readAt) { Read {{ n.readAt | date: 'short' }} }
                  @else if (n.deliveredAt) { Delivered {{ n.deliveredAt | date: 'short' }} }
                  @else if (n.sentAt) { Sent {{ n.sentAt | date: 'short' }} }
                  @else { — }
                </td>
                <td class="actions">@if (n.status === 'FAILED') { <button mat-stroked-button type="button" (click)="retry(n)">Retry</button> }</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
    </app-state-view>
  `,
  styles: `.info { margin-bottom: 16px; background: #f1f7f3; border-color: #cfe3d6; color: #24493c; }`,
})
export class WhatsappNotificationsComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(WhatsappService);
  private readonly settings = inject(SettingsService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  protected readonly statuses = NOTIFICATION_STATUSES;
  protected readonly mode = signal<NotificationMode>('MANUAL');
  protected readonly rows = signal<NotificationLog[]>([]);
  protected readonly picked = signal<Set<string>>(new Set());
  protected readonly pendingIds = computed(() => [...this.picked()]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;

  protected readonly form = this.fb.group({
    status: ['' as NotificationStatus | ''],
    propertyId: [''],
    customerId: [''],
  });

  ngOnInit(): void {
    this.settings.get().subscribe({ next: (s) => this.mode.set(s.notificationMode), error: () => undefined });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.picked.set(new Set());
    this.service.list({ ...this.form.getRawValue(), page, size: this.size, sort: 'createdAt,desc' }).subscribe({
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

  protected toggle(id: string): void {
    this.picked.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected approve(): void {
    this.confirm
      .confirm({ title: 'Approve and send?', message: `Send ${this.pendingIds().length} notification(s) now?`, confirmText: 'Approve' })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.approve(this.pendingIds()).subscribe({
          next: () => {
            this.notify.success('Notifications approved.');
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }

  protected cancel(): void {
    this.confirm
      .confirm({ title: 'Cancel notifications?', message: 'The selected notifications will not be sent.', confirmText: 'Cancel notifications', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.cancel(this.pendingIds()).subscribe({
          next: () => {
            this.notify.success('Notifications cancelled.');
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }

  protected retry(n: NotificationLog): void {
    this.service.retry(n.id).subscribe({
      next: () => {
        this.notify.success('Retry queued.');
        this.load(this.pageIndex());
      },
      error: (e: unknown) => this.notify.error(e),
    });
  }
}
