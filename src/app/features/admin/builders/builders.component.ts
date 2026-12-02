import { Component } from '@angular/core';
import { CrudField, SimpleCrudComponent } from '../../../shared/components/simple-crud.component';

@Component({
  selector: 'app-builders',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud title="Builders" singular="builder" subtitle="Builders and developers linked to properties."
    endpoint="admin/builders" [fields]="fields" />`,
})
export class BuildersComponent {
  protected readonly fields: CrudField[] = [
    { key: 'name', label: 'Name', required: true, maxLength: 120 },
    { key: 'phone', label: 'Phone', type: 'tel', maxLength: 20 },
    { key: 'email', label: 'Email', type: 'email', maxLength: 120 },
    { key: 'notes', label: 'Notes', maxLength: 500 },
  ];
}
