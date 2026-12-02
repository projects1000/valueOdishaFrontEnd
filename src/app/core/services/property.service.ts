import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import { Property, PropertyFilters, PropertyRequest, PropertySummary } from '../models/property.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PropertyService {
  private readonly api = inject(ApiService);

  // Public endpoints only ever return PUBLISHED properties.
  listPublic(filters: PropertyFilters): Observable<Page<PropertySummary>> {
    return this.api.get<Page<PropertySummary>>('public/properties', filters);
  }

  getPublic(id: string): Observable<Property> {
    return this.api.get<Property>(`public/properties/${encodeURIComponent(id)}`);
  }

  similar(id: string): Observable<PropertySummary[]> {
    return this.api.get<PropertySummary[]>(`public/properties/${encodeURIComponent(id)}/similar`);
  }

  adminList(filters: PropertyFilters): Observable<Page<PropertySummary>> {
    return this.api.get<Page<PropertySummary>>('admin/properties', filters);
  }

  adminGet(id: string): Observable<Property> {
    return this.api.get<Property>(`admin/properties/${encodeURIComponent(id)}`);
  }

  create(body: PropertyRequest): Observable<Property> {
    return this.api.post<Property>('admin/properties', body);
  }

  update(id: string, body: PropertyRequest): Observable<Property> {
    return this.api.put<Property>(`admin/properties/${encodeURIComponent(id)}`, body);
  }

  publish(id: string): Observable<Property> {
    return this.api.post<Property>(`admin/properties/${encodeURIComponent(id)}/publish`);
  }

  archive(id: string): Observable<Property> {
    return this.api.post<Property>(`admin/properties/${encodeURIComponent(id)}/archive`);
  }
}
