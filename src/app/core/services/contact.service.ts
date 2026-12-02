import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ContactSubmissionRequest {
  name: string;
  mobile: string;
  email: string | null;
  message: string;
}

export interface ContactSubmissionResponse {
  id: number;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly api = inject(ApiService);

  submit(body: ContactSubmissionRequest): Observable<ContactSubmissionResponse> {
    return this.api.post<ContactSubmissionResponse>('public/contact', body);
  }
}
