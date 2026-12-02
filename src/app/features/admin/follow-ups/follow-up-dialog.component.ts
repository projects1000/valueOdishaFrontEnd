import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FOLLOW_UP_OUTCOMES, FOLLOW_UP_TYPES } from '../../../core/models/constants';
import { FollowUpOutcome, FollowUpType } from '../../../core/models/crm.model';
import { FollowUpService } from '../../../core/services/activity.service';
import { NotifyService } from '../../../core/services/notify.service';
import { PickerSources } from '../../../core/services/picker.service';
import { EntityPickerComponent, PickerOption } from '../../../shared/components/entity-picker.component';
import { MATERIAL } from '../../../shared/material';
import { todayIso } from '../../../shared/utils/date';

@Component({
  selector: 'app-follow-up-dialog',
  imports: [ReactiveFormsModule, EntityPickerComponent, ...MATERIAL],
  template: `
    <h2 mat-dialog-title>Log follow-up</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid" novalidate>
        <app-entity-picker class="span-2" label="Customer" [required]="true" formControlName="customer" [fetch]="sources.customers" />
        @if (form.controls.customer.invalid && form.controls.customer.touched) { <p class="form-error span-2">Choose a customer from the list.</p> }
        <mat-form-field>
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">@for (t of types; track t.value) { <mat-option [value]="t.value">{{ t.label }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Outcome</mat-label>
          <mat-select formControlName="outcome">@for (o of outcomes; track o.value) { <mat-option [value]="o.value">{{ o.label }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="span-2">
          <mat-label>Next follow-up date</mat-label>
          <input matInput type="date" formControlName="nextFollowUpDate" [min]="today" />
        </mat-form-field>
        <mat-form-field class="span-2"><mat-label>Notes</mat-label><textarea matInput rows="3" formControlName="notes" maxlength="2000"></textarea></mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-flat-button type="button" [disabled]="busy()" (click)="save()">{{ busy() ? 'Saving…' : 'Save follow-up' }}</button>
    </mat-dialog-actions>
  `,
})
export class FollowUpDialogComponent {
  protected readonly data = inject<{ customer?: PickerOption } | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly ref = inject(MatDialogRef<FollowUpDialogComponent, boolean>);
  private readonly service = inject(FollowUpService);
  private readonly notify = inject(NotifyService);
  protected readonly sources = inject(PickerSources);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly types = FOLLOW_UP_TYPES;
  protected readonly outcomes = FOLLOW_UP_OUTCOMES;
  protected readonly today = todayIso();
  protected readonly busy = signal(false);

  protected readonly form = this.fb.group({
    customer: [this.data?.customer ?? (null as PickerOption | null), Validators.required],
    type: ['CALL' as FollowUpType],
    outcome: ['CONNECTED' as FollowUpOutcome],
    nextFollowUpDate: [''],
    notes: [''],
  });

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.service
      .create({
        customerId: v.customer!.id,
        type: v.type,
        outcome: v.outcome,
        nextFollowUpDate: v.nextFollowUpDate || null,
        notes: v.notes.trim() || null,
      })
      .subscribe({
        next: () => {
          this.notify.success('Follow-up logged.');
          this.ref.close(true);
        },
        error: (e: unknown) => {
          this.busy.set(false);
          this.notify.error(e);
        },
      });
  }
}
