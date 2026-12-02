import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Property } from '../../../core/models/property.model';
import { PropertyDetailViewComponent } from '../../../shared/components/property-detail-view.component';

@Component({
  selector: 'app-property-preview-dialog',
  imports: [MatDialogModule, MatButtonModule, PropertyDetailViewComponent],
  template: `
    <h2 mat-dialog-title>Preview (not yet published)</h2>
    <mat-dialog-content>
      <app-property-detail-view [property]="property" />
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-flat-button mat-dialog-close>Close preview</button></mat-dialog-actions>
  `,
})
export class PropertyPreviewDialogComponent {
  protected readonly property = inject<Property>(MAT_DIALOG_DATA);
}
