import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { MEDIA_KINDS } from '../../../core/models/constants';
import { MediaAsset, MediaKind } from '../../../core/models/property.model';
import { extractError } from '../../../core/services/error.util';
import { MediaService, validateUpload } from '../../../core/services/media.service';
import { NotifyService } from '../../../core/services/notify.service';
import { PickerSources } from '../../../core/services/picker.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { EntityPickerComponent, PickerOption } from '../../../shared/components/entity-picker.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';
import { LabelPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'app-media-management',
  imports: [ReactiveFormsModule, DatePipe, EntityPickerComponent, PageHeaderComponent, StateViewComponent, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Images and documents" subtitle="Browse, upload and delete stored media. Link media to a property from the property form." />

    <section class="panel">
      <h2>Upload</h2>
      <div class="upload-row">
        <mat-form-field>
          <mat-label>Type</mat-label>
          <mat-select [value]="uploadKind()" (selectionChange)="uploadKind.set($event.value)">@for (k of kinds; track k.value) { <mat-option [value]="k.value">{{ k.label }}</mat-option> }</mat-select>
        </mat-form-field>
        <input #file type="file" class="sr-only" multiple (change)="upload(file)" aria-label="Choose files to upload" />
        <button mat-flat-button type="button" [disabled]="uploading()" (click)="file.click()"><mat-icon>upload</mat-icon> Choose files</button>
      </div>
      @if (uploading()) { <mat-progress-bar mode="determinate" [value]="progress()" aria-label="Upload progress" /> }
      @if (uploadError()) { <p class="form-error" role="alert">{{ uploadError() }}</p> }
    </section>

    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <app-entity-picker label="Filter by property" formControlName="property" [fetch]="sources.properties" />
      <mat-form-field>
        <mat-label>Type</mat-label>
        <mat-select formControlName="kind"><mat-option value="">All</mat-option>@for (k of kinds; track k.value) { <mat-option [value]="k.value">{{ k.label }}</mat-option> }</mat-select>
      </mat-form-field>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No media found" emptyMessage="Uploaded images and documents will appear here.">
      <div class="grid">
        @for (m of rows(); track m.id) {
          <article class="card item">
            @if (m.kind === 'IMAGE') { <img [src]="m.url" [alt]="m.fileName" loading="lazy" /> } @else { <div class="doc"><mat-icon>description</mat-icon></div> }
            <div class="meta">
              <a class="link" [href]="m.url" target="_blank" rel="noopener noreferrer">{{ m.fileName }}</a>
              <small class="muted">{{ m.kind | label }}@if (m.propertyId) { · {{ m.propertyId }} }@if (m.uploadedAt) { · {{ m.uploadedAt | date: 'mediumDate' }} }</small>
            </div>
            <button mat-icon-button type="button" [attr.aria-label]="'Delete ' + m.fileName" (click)="remove(m)"><mat-icon>delete</mat-icon></button>
          </article>
        }
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[12, 24, 48]" (page)="onPage($event)" />
    </app-state-view>
  `,
  styles: `
    .upload-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
    .upload-row mat-form-field { max-width: 220px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; margin-bottom: 14px; }
    .item { display: grid; grid-template-rows: auto 1fr auto; overflow: hidden; }
    .item img, .doc { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: var(--green-100); display: grid; place-items: center; }
    .meta { display: grid; padding: 8px 12px; word-break: break-all; }
    .item button { justify-self: end; }
  `,
})
export class MediaManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly media = inject(MediaService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  protected readonly sources = inject(PickerSources);

  protected readonly kinds = MEDIA_KINDS;
  protected readonly uploadKind = signal<MediaKind>('IMAGE');
  protected readonly uploading = signal(false);
  protected readonly progress = signal(0);
  protected readonly uploadError = signal<string | null>(null);
  protected readonly rows = signal<MediaAsset[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 12;

  protected readonly form = this.fb.group({
    property: [null as PickerOption | null],
    kind: ['' as MediaKind | ''],
  });

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    const v = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.media.list({ propertyId: v.property?.id, kind: v.kind, page, size: this.size }).subscribe({
      next: (p) => {
        this.rows.set(p.content);
        this.total.set(p.totalElements);
        this.pageIndex.set(p.number);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e));
        this.loading.set(false);
      },
    });
  }

  protected onPage(e: PageEvent): void {
    this.size = e.pageSize;
    this.load(e.pageIndex);
  }

  protected async upload(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    const kind = this.uploadKind();
    const problems = files.map((f) => validateUpload(f, kind)).filter((p): p is string => !!p);
    this.uploadError.set(problems.length ? problems.join(' ') : null);
    const valid = files.filter((f) => !validateUpload(f, kind));
    if (!valid.length) return;
    this.uploading.set(true);
    const propertyId = this.form.getRawValue().property?.id;
    let failed = 0;
    for (const [index, file] of valid.entries()) {
      try {
        await new Promise<void>((resolve, reject) =>
          this.media.upload(file, kind, propertyId).subscribe({
            next: (s) => this.progress.set(Math.round(((index + s.progress / 100) / valid.length) * 100)),
            error: reject,
            complete: resolve,
          }),
        );
      } catch (e) {
        failed++;
        this.uploadError.set(`${file.name}: ${extractError(e, 'Upload failed.')}`);
      }
    }
    this.uploading.set(false);
    this.progress.set(0);
    if (failed < valid.length) this.notify.success(`${valid.length - failed} file(s) uploaded.`);
    this.load(0);
  }

  protected remove(m: MediaAsset): void {
    this.confirm
      .confirm({ title: 'Delete file?', message: `“${m.fileName}” will be permanently deleted and removed from any property using it.`, confirmText: 'Delete', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.media.remove(m.id).subscribe({
          next: () => {
            this.notify.success('File deleted.');
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }
}
