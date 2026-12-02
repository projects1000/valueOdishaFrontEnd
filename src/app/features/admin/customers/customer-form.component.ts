import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EntityRef } from '../../../core/models/common.model';
import { CONSENT_STATUSES, CUSTOMER_STATUSES, LEAD_SOURCES, PRIORITIES } from '../../../core/models/constants';
import { Customer, CustomerRequest, CustomerStatus, LeadSource, Priority } from '../../../core/models/crm.model';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { NotifyService } from '../../../core/services/notify.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';
import { mobileValidator, normalizeMobile } from '../../../shared/utils/validators';
import { RequirementFieldsComponent } from './requirement-fields.component';
import { buildRequirementGroup, toRequirementRequest } from './requirement-form';

@Component({
  selector: 'app-customer-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, RequirementFieldsComponent, ...MATERIAL],
  template: `
    <app-page-header [title]="id() ? 'Edit customer' : 'Add customer'"
      subtitle="One record per customer. Add several requirements to the same customer instead of creating duplicates.">
      <a mat-stroked-button [routerLink]="id() ? ['/admin/customers', id()] : '/admin/customers'"><mat-icon>arrow_back</mat-icon> Back</a>
    </app-page-header>

    <app-state-view [loading]="loading()" [error]="error()" (retry)="load()">
      <form [formGroup]="form" (ngSubmit)="save()" novalidate>
        <section class="panel">
          <h2>Customer details</h2>
          <div class="form-grid">
            <mat-form-field>
              <mat-label>Customer name</mat-label>
              <input matInput formControlName="name" maxlength="100" />
              @if (form.controls.name.invalid) { <mat-error>Name is required (2–100 characters)</mat-error> }
            </mat-form-field>
            <mat-form-field>
              <mat-label>Mobile number</mat-label>
              <input matInput type="tel" formControlName="mobile" (blur)="checkDuplicate()" />
              @if (form.controls.mobile.hasError('required')) { <mat-error>Mobile number is required</mat-error> }
              @else if (form.controls.mobile.hasError('mobile')) { <mat-error>Enter a valid 10-digit Indian mobile number</mat-error> }
            </mat-form-field>
            <mat-form-field>
              <mat-label>WhatsApp number (optional)</mat-label>
              <input matInput type="tel" formControlName="whatsappNumber" />
              @if (form.controls.whatsappNumber.hasError('mobile')) { <mat-error>Enter a valid 10-digit Indian mobile number</mat-error> }
            </mat-form-field>
            <mat-form-field>
              <mat-label>Lead source</mat-label>
              <mat-select formControlName="leadSource">@for (s of sources; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Priority</mat-label>
              <mat-select formControlName="priority">@for (s of priorities; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Status</mat-label>
              <mat-select formControlName="status">@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Assigned representative</mat-label>
              <mat-select formControlName="assignedToId"><mat-option value="">Unassigned</mat-option>@for (r of reps(); track r.id) { <mat-option [value]="r.id">{{ r.name }}</mat-option> }</mat-select>
            </mat-form-field>
            <mat-form-field class="span-2">
              <mat-label>Notes</mat-label>
              <textarea matInput rows="2" formControlName="notes" maxlength="2000"></textarea>
            </mat-form-field>
          </div>
          @if (duplicate(); as d) {
            <p class="alert" role="alert">
              A customer with this mobile number already exists: <a class="link" [routerLink]="['/admin/customers', d.id]">{{ d.name }}</a>.
              Open that record and add the new requirement there instead of creating a duplicate.
            </p>
          }
          <mat-checkbox formControlName="whatsappConsent">Customer has opted in to WhatsApp property alerts</mat-checkbox>
          <p class="muted">
            Only tick this if the customer has clearly agreed. The server records the consent time.
            Current status: {{ consentLabel() }}@if (customer()?.whatsappConsentAt) { (since {{ customer()?.whatsappConsentAt | date: 'medium' }}) }.
          </p>
        </section>

        @if (!id()) {
          <section class="panel">
            <mat-checkbox [checked]="withRequirement()" (change)="withRequirement.set($event.checked)">Add a property requirement now</mat-checkbox>
            @if (withRequirement()) { <div style="margin-top: 12px"><app-requirement-fields [group]="requirement" /></div> }
          </section>
        }

        <div class="form-actions">
          <a mat-button routerLink="/admin/customers">Cancel</a>
          <button mat-flat-button type="submit" [disabled]="busy() || !!duplicateBlocking()">{{ busy() ? 'Saving…' : 'Save customer' }}</button>
        </div>
      </form>
    </app-state-view>
  `,
})
export class CustomerFormComponent implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(CustomerService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);

  protected readonly sources = LEAD_SOURCES;
  protected readonly priorities = PRIORITIES;
  protected readonly statuses = CUSTOMER_STATUSES;
  protected readonly reps = signal<EntityRef[]>([]);
  protected readonly customer = signal<Customer | null>(null);
  protected readonly duplicate = signal<Customer | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly withRequirement = signal(true);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    mobile: ['', [Validators.required, mobileValidator]],
    whatsappNumber: ['', mobileValidator],
    leadSource: ['WEBSITE' as LeadSource],
    priority: ['MEDIUM' as Priority],
    status: ['NEW' as CustomerStatus],
    assignedToId: [''],
    whatsappConsent: [false],
    notes: [''],
  });
  protected readonly requirement = buildRequirementGroup(this.fb);

  protected duplicateBlocking = () => (!this.id() ? this.duplicate() : null);

  protected consentLabel(): string {
    const status = this.customer()?.whatsappConsent ?? 'NOT_PROVIDED';
    return CONSENT_STATUSES.find((s) => s.value === status)?.label ?? status;
  }

  ngOnInit(): void {
    this.service.representatives().subscribe({ next: (r) => this.reps.set(r), error: () => undefined });
    if (this.id()) this.load();
  }

  protected load(): void {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    this.error.set(null);
    this.service.get(id).subscribe({
      next: (c) => {
        this.customer.set(c);
        this.form.patchValue({
          name: c.name,
          mobile: c.mobile,
          whatsappNumber: c.whatsappNumber ?? '',
          leadSource: c.leadSource,
          priority: c.priority,
          status: c.status,
          assignedToId: c.assignedTo?.id ?? '',
          whatsappConsent: c.whatsappConsent === 'GRANTED',
          notes: c.notes ?? '',
        });
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load this customer.'));
        this.loading.set(false);
      },
    });
  }

  protected checkDuplicate(): void {
    const control = this.form.controls.mobile;
    this.duplicate.set(null);
    if (control.invalid || !control.value) return;
    this.service.lookupByMobile(normalizeMobile(control.value)).subscribe((existing) => {
      if (existing && existing.id !== this.id()) this.duplicate.set(existing);
    });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    const needsRequirement = !this.id() && this.withRequirement();
    if (needsRequirement) this.requirement.markAllAsTouched();
    if (this.form.invalid || (needsRequirement && this.requirement.invalid)) {
      this.notify.error('Please correct the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    const body: CustomerRequest = {
      name: v.name.trim(),
      mobile: normalizeMobile(v.mobile),
      whatsappNumber: v.whatsappNumber ? normalizeMobile(v.whatsappNumber) : null,
      leadSource: v.leadSource,
      priority: v.priority,
      status: v.status,
      assignedToId: v.assignedToId || null,
      whatsappConsent: v.whatsappConsent,
      notes: v.notes.trim() || null,
      requirement: needsRequirement ? toRequirementRequest(this.requirement) : null,
    };
    this.busy.set(true);
    const id = this.id();
    (id ? this.service.update(id, body) : this.service.create(body)).subscribe({
      next: (c) => {
        this.notify.success('Customer saved.');
        void this.router.navigate(['/admin/customers', c.id]);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.notify.error(e);
      },
    });
  }
}
