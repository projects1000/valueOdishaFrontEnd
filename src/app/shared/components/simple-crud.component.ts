import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { Page } from '../../core/models/common.model';
import { ApiService } from '../../core/services/api.service';
import { extractError } from '../../core/services/error.util';
import { NotifyService } from '../../core/services/notify.service';
import { MATERIAL } from '../material';
import { ConfirmService } from './confirm-dialog.component';
import { PageHeaderComponent } from './page-header.component';
import { StateViewComponent } from './state-view.component';

export interface CrudField {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'tel';
  required?: boolean;
  maxLength?: number;
}

export type CrudRow = { id: string } & Record<string, unknown>;

/** Reusable list + create/edit/delete screen for simple reference data (builders, locations). */
@Component({
  selector: 'app-simple-crud',
  imports: [ReactiveFormsModule, PageHeaderComponent, StateViewComponent, ...MATERIAL],
  template: `
    <app-page-header [title]="title()" [subtitle]="subtitle()">
      <button mat-flat-button type="button" (click)="startCreate()"><mat-icon>add</mat-icon> Add {{ singular() }}</button>
    </app-page-header>

    @if (editing()) {
      <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2>{{ editingId() ? 'Edit' : 'New' }} {{ singular() }}</h2>
        <div class="form-grid">
          @for (f of fields(); track f.key) {
            <mat-form-field>
              <mat-label>{{ f.label }}</mat-label>
              <input matInput [type]="f.type ?? 'text'" [formControlName]="f.key" [required]="!!f.required" />
              @if (form.get(f.key)?.hasError('required')) {
                <mat-error>{{ f.label }} is required</mat-error>
              }
              @if (form.get(f.key)?.hasError('email')) {
                <mat-error>Enter a valid email address</mat-error>
              }
            </mat-form-field>
          }
        </div>
        <div class="form-actions">
          <button mat-button type="button" (click)="editing.set(false)">Cancel</button>
          <button mat-flat-button type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
        </div>
      </form>
    }

    <div class="filters">
      <mat-form-field>
        <mat-label>Search</mat-label>
        <input matInput [formControl]="search" (keyup.enter)="load(0)" />
      </mat-form-field>
      <button mat-stroked-button type="button" (click)="load(0)">Search</button>
    </div>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      [emptyTitle]="'No ' + title().toLowerCase() + ' yet'" emptyMessage="Use the add button to create the first record.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{{ title() }}</caption>
          <thead>
            <tr>
              @for (f of fields(); track f.key) {
                <th scope="col">{{ f.label }}</th>
              }
              <th scope="col"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.id) {
              <tr>
                @for (f of fields(); track f.key) {
                  <td>{{ row[f.key] ?? '—' }}</td>
                }
                <td class="actions">
                  <button mat-icon-button type="button" [attr.aria-label]="'Edit ' + singular()" (click)="startEdit(row)"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button type="button" [attr.aria-label]="'Delete ' + singular()" (click)="remove(row)"><mat-icon>delete</mat-icon></button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
    </app-state-view>
  `,
})
export class SimpleCrudComponent implements OnInit {
  readonly title = input.required<string>();
  readonly singular = input.required<string>();
  readonly subtitle = input('');
  readonly endpoint = input.required<string>();
  readonly fields = input.required<CrudField[]>();

  private readonly api = inject(ApiService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  protected readonly rows = signal<CrudRow[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected size = 10;
  protected readonly search = new FormControl('', { nonNullable: true });
  protected form = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly hasRows = computed(() => this.rows().length > 0);

  ngOnInit(): void {
    this.form = this.buildForm();
    this.load(0);
  }

  private buildForm(row?: CrudRow): FormGroup<Record<string, FormControl<string>>> {
    const controls: Record<string, FormControl<string>> = {};
    for (const f of this.fields()) {
      const validators = [Validators.maxLength(f.maxLength ?? 200)];
      if (f.required) validators.push(Validators.required);
      if (f.type === 'email') validators.push(Validators.email);
      controls[f.key] = new FormControl(String(row?.[f.key] ?? ''), { nonNullable: true, validators });
    }
    return new FormGroup(controls);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .get<Page<CrudRow>>(this.endpoint(), { q: this.search.value, page, size: this.size })
      .subscribe({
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

  protected startCreate(): void {
    this.form = this.buildForm();
    this.editingId.set(null);
    this.editing.set(true);
  }

  protected startEdit(row: CrudRow): void {
    this.form = this.buildForm(row);
    this.editingId.set(row.id);
    this.editing.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = this.editingId();
    this.saving.set(true);
    const body = this.form.getRawValue();
    const request = id ? this.api.put(`${this.endpoint()}/${encodeURIComponent(id)}`, body) : this.api.post(this.endpoint(), body);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
        this.notify.success(`${this.singular()} saved.`);
        this.load(this.pageIndex());
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.notify.error(e);
      },
    });
  }

  protected remove(row: CrudRow): void {
    this.confirm
      .confirm({
        title: `Delete ${this.singular()}?`,
        message: 'This cannot be undone. Records in use may be rejected by the server.',
        confirmText: 'Delete',
        destructive: true,
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.api.delete(`${this.endpoint()}/${encodeURIComponent(row.id)}`).subscribe({
          next: () => {
            this.notify.success(`${this.singular()} deleted.`);
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }
}
