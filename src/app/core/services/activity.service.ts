import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  FollowUp,
  FollowUpFilters,
  FollowUpRequest,
  SiteVisit,
  SiteVisitRequest,
  VisitFilters,
  VisitStatus,
} from '../models/crm.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class SiteVisitService {
  private readonly api = inject(ApiService);

  list(filters: VisitFilters): Observable<Page<SiteVisit>> {
    return this.api.get<Page<SiteVisit>>('admin/site-visits', filters);
  }

  forCustomer(customerId: string): Observable<SiteVisit[]> {
    return this.api.get<SiteVisit[]>(`admin/customers/${encodeURIComponent(customerId)}/site-visits`);
  }

  create(body: SiteVisitRequest): Observable<SiteVisit> {
    return this.api.post<SiteVisit>('admin/site-visits', body);
  }

  update(id: string, body: SiteVisitRequest): Observable<SiteVisit> {
    return this.api.put<SiteVisit>(`admin/site-visits/${encodeURIComponent(id)}`, body);
  }

  updateStatus(id: string, status: VisitStatus): Observable<SiteVisit> {
    return this.api.patch<SiteVisit>(`admin/site-visits/${encodeURIComponent(id)}/status`, { status });
  }
}

@Injectable({ providedIn: 'root' })
export class FollowUpService {
  private readonly api = inject(ApiService);

  list(filters: FollowUpFilters): Observable<Page<FollowUp>> {
    return this.api.get<Page<FollowUp>>('admin/follow-ups', filters);
  }

  history(customerId: string): Observable<FollowUp[]> {
    return this.api.get<FollowUp[]>(`admin/customers/${encodeURIComponent(customerId)}/follow-ups`);
  }

  create(body: FollowUpRequest): Observable<FollowUp> {
    return this.api.post<FollowUp>('admin/follow-ups', body);
  }
}
