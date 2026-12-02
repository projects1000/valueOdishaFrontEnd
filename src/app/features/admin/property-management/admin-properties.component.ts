import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CATEGORY_OPTIONS, PUBLISH_STATUSES } from '../../../core/models/constants';
import { PropertyCategory, PropertySummary, PublishStatus } from '../../../core/models/property.model';
import { extractError } from '../../../core/services/error.util';
import { NotifyService } from '../../../core/services/notify.service';
import { PropertyService } from '../../../core/services/property.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { AreaPipe, InrPipe, LabelPipe } from '../../../shared/pipes/format.pipes';
import { PublishMatchesDialogComponent } from '../whatsapp/publish-matches-dialog.component';

@Component({
  selector: 'app-admin-properties',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, StateViewComponent, StatusChipComponent, InrPipe, AreaPipe, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Manage properties" subtitle="Draft, publish, feature and archive listings.">
      <a mat-flat-button routerLink="/admin/properties/new"><mat-icon>add</mat-icon> Add property</a>
    </app-page-header>

    <form class="filters" [formGroup]="form" (ngSubmit)="load(0)">
      <mat-form-field><mat-label>Search by ID, title or location</mat-label><input matInput formControlName="q" /></mat-form-field>
      <mat-form-field>
        <mat-label>Category</mat-label>
        <mat-select formControlName="category">
          <mat-option value="">All</mat-option>
          @for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status">
          <mat-option value="">All</mat-option>
          @for (s of statuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <button mat-flat-button type="submit">Filter</button>
    </form>

    <app-state-view [loading]="loading()" [error]="error()" [empty]="!rows().length" (retry)="load(pageIndex())"
      emptyTitle="No properties found" emptyMessage="Add your first property or adjust the filters.">
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Properties</caption>
          <thead>
            <tr><th scope="col">Image</th><th scope="col">ID</th><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Location</th><th scope="col">Price</th><th scope="col">Area</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            @for (p of rows(); track p.id) {
              <tr>
                <td>@if (p.coverImageUrl) { <img class="thumb" [src]="p.coverImageUrl" alt="" /> } @else { <span class="thumb" style="display:block"></span> }</td>
                <td>{{ p.id }}</td>
                <td><a class="link" [routerLink]="['/admin/properties', p.id, 'edit']">{{ p.title }}</a>@if (p.featured) { <mat-icon inline aria-label="Featured">star</mat-icon> }</td>
                <td>{{ p.category | label }}</td>
                <td>{{ p.city }}, {{ p.district }}</td>
                <td>{{ p.price | inr }}</td>
                <td>{{ p.area | area: p.areaUnit }}</td>
                <td><app-status-chip [value]="p.publishStatus" /></td>
                <td class="actions">
                  <button mat-icon-button type="button" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for ' + p.title"><mat-icon>more_vert</mat-icon></button>
                  <mat-menu #menu="matMenu">
                    <a mat-menu-item [routerLink]="['/admin/properties', p.id, 'edit']"><mat-icon>edit</mat-icon> Edit</a>
                    @if (p.publishStatus !== 'PUBLISHED') {
                      <button mat-menu-item type="button" (click)="publish(p)"><mat-icon>public</mat-icon> Publish</button>
                    }
                    @if (p.publishStatus !== 'ARCHIVED') {
                      <button mat-menu-item type="button" (click)="archive(p)"><mat-icon>inventory_2</mat-icon> Archive</button>
                    }
                  </mat-menu>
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
export class AdminPropertiesComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(PropertyService);
  private readonly route = inject(ActivatedRoute);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);
  private readonly dialog = inject(MatDialog);

  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly statuses = PUBLISH_STATUSES;
  protected readonly rows = signal<PropertySummary[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;

  protected readonly form = this.fb.group({
    q: [''],
    category: ['' as PropertyCategory | ''],
    status: ['' as PublishStatus | ''],
  });

  ngOnInit(): void {
    const status = this.route.snapshot.queryParamMap.get('status') as PublishStatus | null;
    if (status) this.form.patchValue({ status });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.adminList({ ...this.form.getRawValue(), page, size: this.size, sort: 'updatedAt,desc' }).subscribe({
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

  protected publish(p: PropertySummary): void {
    this.confirm
      .confirm({ title: 'Publish property?', message: `“${p.title}” will become visible on the public website.`, confirmText: 'Publish' })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.publish(p.id).subscribe({
          next: () => {
            this.notify.success('Property published.');
            this.dialog.open(PublishMatchesDialogComponent, { data: { propertyId: p.id, title: p.title }, width: '760px', maxWidth: '96vw' });
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }

  protected archive(p: PropertySummary): void {
    this.confirm
      .confirm({ title: 'Archive property?', message: `“${p.title}” will be removed from the public website.`, confirmText: 'Archive', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.archive(p.id).subscribe({
          next: () => {
            this.notify.success('Property archived.');
            this.load(this.pageIndex());
          },
          error: (e: unknown) => this.notify.error(e),
        });
      });
  }
}
