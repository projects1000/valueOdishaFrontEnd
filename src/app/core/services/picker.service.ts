import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CustomerService } from './customer.service';
import { PropertyService } from './property.service';
import { PickerOption } from '../../shared/components/entity-picker.component';

@Injectable({ providedIn: 'root' })
export class PickerSources {
  private readonly customersApi = inject(CustomerService);
  private readonly propertiesApi = inject(PropertyService);

  readonly customers = (q: string): Observable<PickerOption[]> =>
    this.customersApi
      .list({ q, size: 10 })
      .pipe(map((p) => p.content.map((c) => ({ id: c.id, label: `${c.name} · ${c.mobile}` }))));

  readonly properties = (q: string): Observable<PickerOption[]> =>
    this.propertiesApi
      .adminList({ q, size: 10 })
      .pipe(map((p) => p.content.map((x) => ({ id: x.id, label: `${x.id} · ${x.title}` }))));
}
