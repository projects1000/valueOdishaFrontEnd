import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NotificationMode } from '../../../core/models/crm.model';
import { extractError } from '../../../core/services/error.util';
import { SettingsService } from '../../../core/services/matching.service';
import { NotifyService } from '../../../core/services/notify.service';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';
import { mobileValidator } from '../../../shared/utils/validators';

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, PageHeaderComponent, StateViewComponent, ...MATERIAL],
  template: `
    <app-page-header title="Settings" subtitle="Notification behaviour and the public contact details." />
    <app-state-view [loading]="loading()" [error]="error()" (retry)="load()">
      <form [formGroup]="form" (ngSubmit)="save()" novalidate>
        <section class="panel">
          <h2>WhatsApp notifications</h2>
          <mat-form-field>
            <mat-label>When a property is published</mat-label>
            <mat-select formControlName="notificationMode">
              <mat-option value="MANUAL">Ask for approval before sending</mat-option>
              <mat-option value="AUTOMATIC">Send automatically to eligible customers</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Minimum match score (%)</mat-label>
            <input matInput type="number" min="0" max="100" formControlName="minMatchScore" />
            @if (form.controls.minMatchScore.invalid) { <mat-error>Enter a value between 0 and 100</mat-error> }
          </mat-form-field>
          <p class="muted">Customers who have not opted in are never messaged. WhatsApp credentials are stored only on the server.</p>
        </section>

        <section class="panel" formGroupName="contact">
          <h2>Public contact details</h2>
          <div class="form-grid">
            <mat-form-field><mat-label>Phone</mat-label><input matInput type="tel" formControlName="phone" />@if (form.controls.contact.controls.phone.invalid) { <mat-error>Enter a valid mobile number</mat-error> }</mat-form-field>
            <mat-form-field><mat-label>WhatsApp number</mat-label><input matInput type="tel" formControlName="whatsappNumber" />@if (form.controls.contact.controls.whatsappNumber.invalid) { <mat-error>Enter a valid mobile number</mat-error> }</mat-form-field>
            <mat-form-field><mat-label>Email</mat-label><input matInput type="email" formControlName="email" />@if (form.controls.contact.controls.email.invalid) { <mat-error>Enter a valid email</mat-error> }</mat-form-field>
            <mat-form-field class="span-2"><mat-label>Address</mat-label><input matInput formControlName="address" /></mat-form-field>
          </div>
        </section>

        <div class="form-actions"><button mat-flat-button type="submit" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save settings' }}</button></div>
      </form>
    </app-state-view>
  `,
})
export class SettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(SettingsService);
  private readonly site = inject(SiteConfigService);
  private readonly notify = inject(NotifyService);

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    notificationMode: ['MANUAL' as NotificationMode],
    minMatchScore: [60, [Validators.required, Validators.min(0), Validators.max(100)]],
    contact: this.fb.group({
      phone: ['', mobileValidator],
      whatsappNumber: ['', mobileValidator],
      email: ['', Validators.email],
      address: [''],
    }),
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.get().subscribe({
      next: (s) => {
        this.form.patchValue({
          notificationMode: s.notificationMode,
          minMatchScore: s.minMatchScore,
          contact: {
            phone: s.contact?.phone ?? '',
            whatsappNumber: s.contact?.whatsappNumber ?? '',
            email: s.contact?.email ?? '',
            address: s.contact?.address ?? '',
          },
        });
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load settings.'));
        this.loading.set(false);
      },
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.service
      .update({
        notificationMode: v.notificationMode,
        minMatchScore: v.minMatchScore,
        contact: {
          phone: v.contact.phone.trim() || null,
          whatsappNumber: v.contact.whatsappNumber.trim() || null,
          email: v.contact.email.trim() || null,
          address: v.contact.address.trim() || null,
        },
      })
      .subscribe({
        next: (s) => {
          this.busy.set(false);
          this.site.config.set(s.contact ?? {});
          this.notify.success('Settings saved.');
        },
        error: (e: unknown) => {
          this.busy.set(false);
          this.notify.error(e);
        },
      });
  }
}
