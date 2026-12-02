import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import { EntityRef, Page } from '../models/common.model';
import {
  Customer,
  CustomerFilters,
  CustomerRequest,
  CustomerRequirement,
  Enquiry,
  EnquiryRequest,
  EnquiryStatus,
  RequirementFilters,
  RequirementRequest,
} from '../models/crm.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly api = inject(ApiService);

  list(filters: CustomerFilters): Observable<Page<Customer>> {
    return this.api.get<Page<Customer>>('admin/customers', filters);
  }

  get(id: string): Observable<Customer> {
    return this.api.get<Customer>(`admin/customers/${encodeURIComponent(id)}`);
  }

  /** Returns the existing customer for this mobile number, or null. */
  lookupByMobile(mobile: string): Observable<Customer | null> {
    return this.api
      .get<Customer | null>('admin/customers/lookup', { mobile })
      .pipe(catchError(() => of(null)));
  }

  create(body: CustomerRequest): Observable<Customer> {
    return this.api.post<Customer>('admin/customers', body);
  }

  update(id: string, body: CustomerRequest): Observable<Customer> {
    return this.api.put<Customer>(`admin/customers/${encodeURIComponent(id)}`, body);
  }

  requirements(customerId: string): Observable<CustomerRequirement[]> {
    return this.api.get<CustomerRequirement[]>(`admin/customers/${encodeURIComponent(customerId)}/requirements`);
  }

  addRequirement(customerId: string, body: RequirementRequest): Observable<CustomerRequirement> {
    return this.api.post<CustomerRequirement>(
      `admin/customers/${encodeURIComponent(customerId)}/requirements`,
      body,
    );
  }

  updateRequirement(id: string, body: RequirementRequest & { active?: boolean }): Observable<CustomerRequirement> {
    return this.api.put<CustomerRequirement>(`admin/requirements/${encodeURIComponent(id)}`, body);
  }

  listRequirements(filters: RequirementFilters): Observable<Page<CustomerRequirement>> {
    return this.api.get<Page<CustomerRequirement>>('admin/requirements', filters);
  }

  representatives(): Observable<EntityRef[]> {
    return this.api.get<EntityRef[]>('admin/users/representatives');
  }
}

@Injectable({ providedIn: 'root' })
export class EnquiryService {
  private readonly api = inject(ApiService);

  submit(body: EnquiryRequest): Observable<void> {
    return this.api.post<void>('public/enquiries', body);
  }

  list(params: { status?: EnquiryStatus | ''; q?: string; page?: number; size?: number }): Observable<Page<Enquiry>> {
    return this.api.get<Page<Enquiry>>('admin/enquiries', params);
  }

  updateStatus(id: string, status: EnquiryStatus): Observable<Enquiry> {
    return this.api.patch<Enquiry>(`admin/enquiries/${encodeURIComponent(id)}/status`, { status });
  }

  /** Creates (or links to an existing) customer from an enquiry without duplicating by mobile number. */
  convert(id: string): Observable<Customer> {
    return this.api.post<Customer>(`admin/enquiries/${encodeURIComponent(id)}/convert`);
  }
}
