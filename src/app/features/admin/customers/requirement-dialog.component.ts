import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CustomerRequirement } from '../../../core/models/crm.model';
import { CustomerService } from '../../../core/services/customer.service';
import { NotifyService } from '../../../core/services/notify.service';
import { MATERIAL } from '../../../shared/material';
import { RequirementFieldsComponent } from './requirement-fields.component';
import { buildRequirementGroup, patchRequirement, toRequirementRequest } from './requirement-form';

export interface RequirementDialogData {
  customerId: string;
  requirement?: CustomerRequirement;
}

@Component({
  selector: 'app-requirement-dialog',
  imports: [ReactiveFormsModule, RequirementFieldsComponent, ...MATERIAL],
  template: `
    <h2 mat-dialog-title>{{ data.requirement ? 'Edit requirement' : 'Add requirement' }}</h2>
    <mat-dialog-content>
      <p class="muted">Requirements are added to the same customer record — no duplicate customer is created.</p>
      <app-requirement-fields [group]="group" />
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-flat-button type="button" [disabled]="busy()" (click)="save()">{{ busy() ? 'Saving…' : 'Save requirement' }}</button>
    </mat-dialog-actions>
  `,
})
export class RequirementDialogComponent {
  protected readonly data = inject<RequirementDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RequirementDialogComponent, boolean>);
  private readonly service = inject(CustomerService);
  private readonly notify = inject(NotifyService);
  protected readonly group = buildRequirementGroup(inject(FormBuilder).nonNullable);
  protected readonly busy = signal(false);

  constructor() {
    if (this.data.requirement) patchRequirement(this.group, this.data.requirement);
  }

  protected save(): void {
    if (this.group.invalid) {
      this.group.markAllAsTouched();
      return;
    }
    const body = toRequirementRequest(this.group);
    const request = this.data.requirement
      ? this.service.updateRequirement(this.data.requirement.id, { ...body, active: this.data.requirement.active })
      : this.service.addRequirement(this.data.customerId, body);
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.notify.success('Requirement saved.');
        this.ref.close(true);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.notify.error(e);
      },
    });
  }
}
