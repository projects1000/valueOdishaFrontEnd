import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export function toHttpParams(params?: object): HttpParams {
  let result = new HttpParams();
  if (!params) return result;
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      value.forEach((v) => (result = result.append(key, String(v))));
    } else {
      result = result.append(key, String(value));
    }
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/+$/, '');

  url(path: string): string {
    return `${this.base}/${path.replace(/^\/+/, '')}`;
  }

  get<T>(path: string, params?: object) {
    return this.http.get<T>(this.url(path), { params: toHttpParams(params) });
  }

  post<T>(path: string, body?: unknown) {
    return this.http.post<T>(this.url(path), body ?? {});
  }

  put<T>(path: string, body: unknown) {
    return this.http.put<T>(this.url(path), body);
  }

  patch<T>(path: string, body: unknown) {
    return this.http.patch<T>(this.url(path), body);
  }

  delete<T = void>(path: string) {
    return this.http.delete<T>(this.url(path));
  }

  blob(path: string, params?: object) {
    return this.http.get(this.url(path), {
      params: toHttpParams(params),
      observe: 'response',
      responseType: 'blob',
    });
  }

  upload<T>(path: string, body: FormData) {
    return this.http.post<T>(this.url(path), body, { reportProgress: true, observe: 'events' });
  }
}
