import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EntityRef } from '../../../core/models/common.model';
import { REMINDER_OPTIONS, VISIT_STATUSES } from '../../../core/models/constants';
import { SiteVisit, VisitStatus } from '../../../core/models/crm.model';
import { SiteVisitService } from '../../../core/services/activity.service';
import { CustomerService } from '../../../core/services/customer.service';
import { NotifyService } from '../../../core/services/notify.service';
import { PickerSources } from '../../../core/services/picker.service';
import { EntityPickerComponent, PickerOption } from '../../../shared/components/entity-picker.component';
import { MATERIAL } from '../../../shared/material';
import { fromLocalInput, toLocalInput } from '../../../shared/utils/date';

export interface SiteVisitDialogData {
  visit?: SiteVisit;
  customer?: PickerOption;
  property?: PickerOption;
}

@Component({
  selector: 'app-site-visit-dialog',
  imports: [ReactiveFormsModule, EntityPickerComponent, ...MATERIAL],
  template: `
    <h2 mat-dialog-title>{{ data.visit ? 'Edit site visit' : 'Schedule site visit' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid" novalidate>
        <app-entity-picker class="span-2" label="Customer" [required]="true" formControlName="customer" [fetch]="sources.customers" />
        @if (showError('customer')) { <p class="form-error span-2">Choose a customer from the list.</p> }
        <app-entity-picker class="span-2" label="Property" [required]="true" formControlName="property" [fetch]="sources.properties" />
        @if (showError('property')) { <p class="form-error span-2">Choose a property from the list.</p> }
        <mat-form-field>
          <mat-label>Visit date and time</mat-label>
          <input matInput type="datetime-local" formControlName="scheduledAt" />
          @if (form.controls.scheduledAt.invalid) { <mat-error>Date and time are required</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">@for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="span-2">
          <mat-label>Meeting location</mat-label>
          <input matInput formControlName="meetingLocation" />
          @if (form.controls.meetingLocation.invalid) { <mat-error>Meeting location is required</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Assigned representative</mat-label>
          <mat-select formControlName="assignedToId"><mat-option value="">Unassigned</mat-option>@for (r of reps(); track r.id) { <mat-option [value]="r.id">{{ r.name }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Reminder</mat-label>
          <mat-select formControlName="reminder">@for (r of reminders; track r.value) { <mat-option [value]="r.value">{{ r.label }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="span-2"><mat-label>Notes</mat-label><textarea matInput rows="2" formControlName="notes"></textarea></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Visit feedback</mat-label><textarea matInput rows="2" formControlName="feedback"></textarea></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Next action</mat-label><input matInput formControlName="nextAction" /></mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-flat-button type="button" [disabled]="busy()" (click)="save()">{{ busy() ? 'Saving…' : 'Save visit' }}</button>
    </mat-dialog-actions>
  `,
})
export class SiteVisitDialogComponent {
  protected readonly data = inject<SiteVisitDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SiteVisitDialogComponent, boolean>);
  private readonly service = inject(SiteVisitService);
  private readonly notify = inject(NotifyService);
  protected readonly sources = inject(PickerSources);
  protected readonly statuses = VISIT_STATUSES;
  protected readonly reminders = REMINDER_OPTIONS;
  protected readonly reps = signal<EntityRef[]>([]);
  protected readonly busy = signal(false);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    customer: [null as PickerOption | null, Validators.required],
    property: [null as PickerOption | null, Validators.required],
    scheduledAt: ['', Validators.required],
    status: ['SCHEDULED' as VisitStatus],
    meetingLocation: ['', [Validators.required, Validators.maxLength(300)]],
    assignedToId: [''],
    reminder: [''],
    notes: [''],
    feedback: [''],
    nextAction: [''],
  });

  constructor() {
    inject(CustomerService).representatives().subscribe({ next: (r) => this.reps.set(r), error: () => undefined });
    const v = this.data.visit;
    this.form.patchValue({
      customer: v ? { id: v.customer.id, label: v.customer.name } : (this.data.customer ?? null),
      property: v ? { id: v.property.id, label: `${v.property.id} · ${v.property.title}` } : (this.data.property ?? null),
      scheduledAt: toLocalInput(v?.scheduledAt),
      status: v?.status ?? 'SCHEDULED',
      meetingLocation: v?.meetingLocation ?? '',
      assignedToId: v?.assignedTo?.id ?? '',
      reminder: v?.reminderMinutesBefore ? String(v.reminderMinutesBefore) : '',
      notes: v?.notes ?? '',
      feedback: v?.feedback ?? '',
      nextAction: v?.nextAction ?? '',
    });
  }

  protected showError(key: 'customer' | 'property'): boolean {
    const c = this.form.controls[key];
    return c.invalid && c.touched;
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = {
      customerId: v.customer!.id,
      propertyId: v.property!.id,
      scheduledAt: fromLocalInput(v.scheduledAt),
      meetingLocation: v.meetingLocation.trim(),
      assignedToId: v.assignedToId || null,
      reminderMinutesBefore: v.reminder ? Number(v.reminder) : null,
      notes: v.notes.trim() || null,
      status: v.status,
      feedback: v.feedback.trim() || null,
      nextAction: v.nextAction.trim() || null,
    };
    this.busy.set(true);
    (this.data.visit ? this.service.update(this.data.visit.id, body) : this.service.create(body)).subscribe({
      next: () => {
        this.notify.success('Site visit saved.');
        this.ref.close(true);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.notify.error(e);
      },
    });
  }
}
