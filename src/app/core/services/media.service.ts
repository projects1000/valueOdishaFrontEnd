import { HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map } from 'rxjs';
import { Page } from '../models/common.model';
import { MediaAsset, MediaKind } from '../models/property.model';
import { ApiService } from './api.service';

export interface UploadState {
  progress: number;
  asset?: MediaAsset;
}

@Injectable({ providedIn: 'root' })
export class MediaService {
  private readonly api = inject(ApiService);

  upload(file: File, kind: MediaKind, propertyId?: string | null): Observable<UploadState> {
    const form = new FormData();
    form.append('file', file);
    form.append('kind', kind);
    if (propertyId) form.append('propertyId', propertyId);
    return this.api.upload<MediaAsset>('admin/media/upload', form).pipe(
      filter((e) => e.type === HttpEventType.UploadProgress || e.type === HttpEventType.Response),
      map((e): UploadState => {
        if (e.type === HttpEventType.Response) return { progress: 100, asset: e.body as MediaAsset };
        const total = 'total' in e && e.total ? e.total : 0;
        return { progress: total ? Math.round((100 * e.loaded) / total) : 0 };
      }),
    );
  }

  list(params: { propertyId?: string; kind?: MediaKind | ''; page?: number; size?: number }) {
    return this.api.get<Page<MediaAsset>>('admin/media', params);
  }

  remove(id: string) {
    return this.api.delete(`admin/media/${encodeURIComponent(id)}`);
  }
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_TYPES = ['application/pdf', ...IMAGE_TYPES];

export function validateUpload(file: File, kind: MediaKind): string | null {
  const allowed = kind === 'IMAGE' ? IMAGE_TYPES : DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return `${file.name}: unsupported file type (${kind === 'IMAGE' ? 'JPEG, PNG or WebP' : 'PDF, JPEG, PNG or WebP'} only).`;
  }
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: file is larger than 10 MB.`;
  return null;
}
