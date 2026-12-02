import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { EnquiryFormComponent } from './enquiry-form.component';

@Component({
  selector: 'app-express-interest-dialog',
  imports: [MatDialogModule, MatButtonModule, EnquiryFormComponent],
  template: `
    <h2 mat-dialog-title>Express interest</h2>
    <mat-dialog-content>
      <p class="muted">{{ data.title }} ({{ data.id }})</p>
      <app-enquiry-form [propertyId]="data.id" [compact]="true" />
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>Close</button></mat-dialog-actions>
  `,
})
export class ExpressInterestDialogComponent {
  protected readonly data = inject<{ id: string; title: string }>(MAT_DIALOG_DATA);
}
