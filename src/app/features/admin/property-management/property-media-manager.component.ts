import { Component, computed, inject, input, model, signal } from '@angular/core';
import { MediaAsset, MediaKind, PropertyCategory, PropertyImage } from '../../../core/models/property.model';
import { extractError } from '../../../core/services/error.util';
import { MediaService, validateUpload } from '../../../core/services/media.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { MATERIAL } from '../../../shared/material';

interface UploadItem {
  key: number;
  name: string;
  progress: number;
  error: string | null;
}

@Component({
  selector: 'app-property-media-manager',
  imports: [...MATERIAL],
  template: `
    <h3>Images</h3>
    <p class="muted">JPEG, PNG or WebP, up to 10 MB each. The cover image is shown first on listings.</p>
    <input #imgInput type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" multiple (change)="pickImages(imgInput)" aria-label="Upload property images" />
    <button mat-stroked-button type="button" (click)="imgInput.click()"><mat-icon>upload</mat-icon> Upload images</button>

    @if (uploads().length) {
      <ul class="uploads" aria-live="polite">
        @for (u of uploads(); track u.key) {
          <li>
            <span>{{ u.name }}</span>
            @if (u.error) {
              <span class="form-error">{{ u.error }}</span>
              <button mat-icon-button type="button" aria-label="Dismiss" (click)="dismiss(u.key)"><mat-icon>close</mat-icon></button>
            } @else {
              <mat-progress-bar mode="determinate" [value]="u.progress" />
            }
          </li>
        }
      </ul>
    }

    @if (images().length) {
      <ul class="image-grid">
        @for (img of images(); track img.id; let i = $index; let first = $first; let last = $last) {
          <li class="card" [class.is-cover]="img.cover">
            <img [src]="img.url" [alt]="img.fileName || 'Property image ' + (i + 1)" />
            <div class="image-actions">
              <button mat-icon-button type="button" [attr.aria-label]="img.cover ? 'Cover image' : 'Set as cover image'" [matTooltip]="img.cover ? 'Cover image' : 'Set as cover'" (click)="setCover(img.id)">
                <mat-icon>{{ img.cover ? 'star' : 'star_border' }}</mat-icon>
              </button>
              <button mat-icon-button type="button" aria-label="Move earlier" [disabled]="first" (click)="move(i, -1)"><mat-icon>arrow_back</mat-icon></button>
              <button mat-icon-button type="button" aria-label="Move later" [disabled]="last" (click)="move(i, 1)"><mat-icon>arrow_forward</mat-icon></button>
              <button mat-icon-button type="button" aria-label="Remove image" (click)="remove(img)"><mat-icon>delete</mat-icon></button>
            </div>
          </li>
        }
      </ul>
    } @else {
      <p class="muted">No images yet. At least one image with a cover is needed to publish.</p>
    }

    @if (showBrochure() || showFloorPlan()) {
      <h3>Documents</h3>
      <div class="docs">
        @if (showBrochure()) {
          <div class="doc">
            <strong>Brochure</strong>
            @if (brochure(); as b) {
              <a [href]="b.url" target="_blank" rel="noopener noreferrer">{{ b.fileName }}</a>
              <button mat-button type="button" (click)="brochure.set(null)">Remove</button>
            } @else {
              <input #brochureInput type="file" class="sr-only" accept="application/pdf,image/jpeg,image/png,image/webp" (change)="pickSingle(brochureInput, 'BROCHURE')" aria-label="Upload brochure" />
              <button mat-stroked-button type="button" (click)="brochureInput.click()"><mat-icon>upload_file</mat-icon> Upload brochure</button>
            }
          </div>
        }
        @if (showFloorPlan()) {
          <div class="doc">
            <strong>Floor plan</strong>
            @if (floorPlan(); as f) {
              <a [href]="f.url" target="_blank" rel="noopener noreferrer">{{ f.fileName }}</a>
              <button mat-button type="button" (click)="floorPlan.set(null)">Remove</button>
            } @else {
              <input #planInput type="file" class="sr-only" accept="application/pdf,image/jpeg,image/png,image/webp" (change)="pickSingle(planInput, 'FLOOR_PLAN')" aria-label="Upload floor plan" />
              <button mat-stroked-button type="button" (click)="planInput.click()"><mat-icon>upload_file</mat-icon> Upload floor plan</button>
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    h3 { margin: 18px 0 4px; }
    .uploads { list-style: none; padding: 0; margin: 12px 0; display: grid; gap: 8px; }
    .uploads li { display: grid; gap: 4px; }
    .image-grid { list-style: none; padding: 0; margin: 16px 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
    .image-grid li { overflow: hidden; }
    .image-grid li.is-cover { outline: 3px solid var(--green-700); }
    .image-grid img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
    .image-actions { display: flex; justify-content: space-between; padding: 2px 4px; }
    .docs { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
    .doc { display: grid; gap: 6px; justify-items: start; padding: 14px; border: 1px solid var(--line); border-radius: 10px; }
  `,
})
export class PropertyMediaManagerComponent {
  readonly category = input.required<PropertyCategory>();
  readonly propertyId = input<string | null>(null);
  readonly images = model<PropertyImage[]>([]);
  readonly brochure = model<MediaAsset | null>(null);
  readonly floorPlan = model<MediaAsset | null>(null);

  private readonly media = inject(MediaService);
  private readonly confirm = inject(ConfirmService);
  protected readonly uploads = signal<UploadItem[]>([]);
  private counter = 0;

  protected readonly showBrochure = computed(() => this.category() === 'APARTMENT' || this.category() === 'DUPLEX');
  protected readonly showFloorPlan = computed(() => this.category() !== 'PLOT');

  protected pickImages(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = '';
    for (const file of files) this.uploadImage(file);
  }

  private track(file: File): { key: number; fail: (m: string) => void; progress: (p: number) => void; done: () => void } {
    const key = ++this.counter;
    this.uploads.update((l) => [...l, { key, name: file.name, progress: 0, error: null }]);
    const patch = (p: Partial<UploadItem>) => this.uploads.update((l) => l.map((u) => (u.key === key ? { ...u, ...p } : u)));
    return {
      key,
      fail: (m) => patch({ error: m }),
      progress: (p) => patch({ progress: p }),
      done: () => this.dismiss(key),
    };
  }

  private uploadImage(file: File): void {
    const t = this.track(file);
    const problem = validateUpload(file, 'IMAGE');
    if (problem) return t.fail(problem);
    this.media.upload(file, 'IMAGE', this.propertyId()).subscribe({
      next: (s) => {
        t.progress(s.progress);
        if (!s.asset) return;
        const asset = s.asset;
        this.images.update((list) => [
          ...list,
          { id: asset.id, url: asset.url, fileName: asset.fileName, cover: list.length === 0, sortOrder: list.length },
        ]);
        t.done();
      },
      error: (e: unknown) => t.fail(`${file.name}: ${extractError(e, 'Upload failed.')}`),
    });
  }

  protected pickSingle(input: HTMLInputElement, kind: MediaKind): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const t = this.track(file);
    const problem = validateUpload(file, kind);
    if (problem) return t.fail(problem);
    this.media.upload(file, kind, this.propertyId()).subscribe({
      next: (s) => {
        t.progress(s.progress);
        if (!s.asset) return;
        (kind === 'BROCHURE' ? this.brochure : this.floorPlan).set(s.asset);
        t.done();
      },
      error: (e: unknown) => t.fail(`${file.name}: ${extractError(e, 'Upload failed.')}`),
    });
  }

  protected dismiss(key: number): void {
    this.uploads.update((l) => l.filter((u) => u.key !== key));
  }

  protected setCover(id: string): void {
    this.images.update((l) => l.map((i) => ({ ...i, cover: i.id === id })));
  }

  protected move(index: number, delta: number): void {
    this.images.update((l) => {
      const next = [...l];
      const target = index + delta;
      if (target < 0 || target >= next.length) return l;
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((i, n) => ({ ...i, sortOrder: n }));
    });
  }

  protected remove(img: PropertyImage): void {
    this.confirm
      .confirm({ title: 'Remove image?', message: 'The image will be removed from this property when you save.', confirmText: 'Remove', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.images.update((l) => {
          const rest = l.filter((i) => i.id !== img.id).map((i, n) => ({ ...i, sortOrder: n }));
          if (img.cover && rest.length) rest[0] = { ...rest[0], cover: true };
          return rest;
        });
      });
  }
}
