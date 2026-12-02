import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  AppSettings,
  CustomerMatch,
  DashboardSummary,
  MatchResult,
  NotificationFilters,
  NotificationLog,
  SiteConfig,
} from '../models/crm.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class MatchingService {
  private readonly api = inject(ApiService);

  forCustomer(customerId: string, requirementId?: string | null): Observable<MatchResult[]> {
    return this.api.get<MatchResult[]>(`admin/matching/customers/${encodeURIComponent(customerId)}`, {
      requirementId,
    });
  }

  /** Customers who match a property, including opt-in and duplicate-notification checks. */
  forProperty(propertyId: string): Observable<CustomerMatch[]> {
    return this.api.get<CustomerMatch[]>(`admin/matching/properties/${encodeURIComponent(propertyId)}/customers`);
  }
}

@Injectable({ providedIn: 'root' })
export class WhatsappService {
  private readonly api = inject(ApiService);

  /** Sends via the backend only. No WhatsApp credentials exist in this app. */
  share(customerId: string, propertyIds: string[]): Observable<NotificationLog[]> {
    return this.api.post<NotificationLog[]>('admin/whatsapp/share', { customerId, propertyIds });
  }

  dispatch(propertyId: string, customerIds: string[]): Observable<NotificationLog[]> {
    return this.api.post<NotificationLog[]>('admin/whatsapp/notifications/dispatch', { propertyId, customerIds });
  }

  approve(ids: string[]): Observable<NotificationLog[]> {
    return this.api.post<NotificationLog[]>('admin/whatsapp/notifications/approve', { ids });
  }

  cancel(ids: string[]): Observable<void> {
    return this.api.post<void>('admin/whatsapp/notifications/cancel', { ids });
  }

  retry(id: string): Observable<NotificationLog> {
    return this.api.post<NotificationLog>(`admin/whatsapp/notifications/${encodeURIComponent(id)}/retry`);
  }

  list(filters: NotificationFilters): Observable<Page<NotificationLog>> {
    return this.api.get<Page<NotificationLog>>('admin/whatsapp/notifications', filters);
  }
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly api = inject(ApiService);

  get(): Observable<AppSettings> {
    return this.api.get<AppSettings>('admin/settings');
  }

  update(body: AppSettings): Observable<AppSettings> {
    return this.api.put<AppSettings>('admin/settings', body);
  }

  dashboard(): Observable<DashboardSummary> {
    return this.api.get<DashboardSummary>('admin/dashboard/summary');
  }

  siteConfig(): Observable<SiteConfig> {
    return this.api.get<SiteConfig>('public/site-config');
  }
}
