import { Component } from '@angular/core';
import { CrudField, SimpleCrudComponent } from '../../../shared/components/simple-crud.component';

@Component({
  selector: 'app-locations',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud title="Locations" singular="location" subtitle="Districts, cities and localities used across the platform."
    endpoint="admin/locations" [fields]="fields" />`,
})
export class LocationsComponent {
  protected readonly fields: CrudField[] = [
    { key: 'state', label: 'State', required: true, maxLength: 80 },
    { key: 'district', label: 'District', required: true, maxLength: 80 },
    { key: 'city', label: 'City', required: true, maxLength: 80 },
    { key: 'locality', label: 'Locality', maxLength: 120 },
  ];
}
