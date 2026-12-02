import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Subject, catchError, map, merge, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AREA_UNITS, CATEGORIES, CATEGORY_OPTIONS, PAGE_SIZES, SORT_OPTIONS, categoryConfig } from '../../../core/models/constants';
import { AreaUnit, PropertyCategory, PropertyFilters, PropertySummary } from '../../../core/models/property.model';
import { extractError } from '../../../core/services/error.util';
import { PropertyService } from '../../../core/services/property.service';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';
import { PropertyCardComponent } from './property-card.component';

const num = (v: string | null): number | null => (v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);

@Component({
  selector: 'app-properties',
  imports: [ReactiveFormsModule, StateViewComponent, PropertyCardComponent, ...MATERIAL],
  template: `
    <div class="container page">
      <header class="page-header">
        <div>
          <p class="eyebrow">Properties</p>
          <h1>{{ heading() }}</h1>
          @if (!loading() && !error()) {
            <p class="muted" role="status">{{ total() }} {{ total() === 1 ? 'property' : 'properties' }} found</p>
          }
        </div>
      </header>

      <form class="card filters-bar" [formGroup]="form" (ngSubmit)="apply()" role="search" aria-label="Filter properties">
        <mat-form-field>
          <mat-label>Location or keyword</mat-label>
          <input matInput formControlName="q" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Category</mat-label>
          <mat-select formControlName="category" (selectionChange)="form.controls.subtype.setValue('')">
            <mat-option value="">All categories</mat-option>
            @for (c of categoryOptions; track c.value) {
              <mat-option [value]="c.value">{{ c.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        @if (subtypes().length) {
          <mat-form-field>
            <mat-label>Type</mat-label>
            <mat-select formControlName="subtype">
              <mat-option value="">All types</mat-option>
              @for (s of subtypes(); track s.value) {
                <mat-option [value]="s.value">{{ s.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
        <mat-form-field>
          <mat-label>Min price (₹)</mat-label>
          <input matInput type="number" min="0" formControlName="minPrice" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Max price (₹)</mat-label>
          <input matInput type="number" min="0" formControlName="maxPrice" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Min area</mat-label>
          <input matInput type="number" min="0" formControlName="minArea" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Max area</mat-label>
          <input matInput type="number" min="0" formControlName="maxArea" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Area unit</mat-label>
          <mat-select formControlName="areaUnit">
            @for (u of areaUnits; track u.value) {
              <mat-option [value]="u.value">{{ u.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Sort by</mat-label>
          <mat-select formControlName="sort">
            @for (s of sortOptions; track s.value) {
              <mat-option [value]="s.value">{{ s.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-checkbox formControlName="featured">Featured only</mat-checkbox>
        <div class="filters-bar__actions">
          <button mat-flat-button type="submit">Apply filters</button>
          <button mat-button type="button" (click)="reset()">Reset</button>
        </div>
      </form>

      <app-state-view [loading]="loading()" [error]="error()" [empty]="!items().length" loadingText="Loading properties…"
        emptyTitle="No properties match your search"
        emptyMessage="Try widening your price or area range, or share your requirements and we will find a match for you."
        (retry)="reload$.next()">
        <div class="grid-cards">
          @for (p of items(); track p.id) {
            <app-property-card [property]="p" />
          }
        </div>
        <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="pageSizes"
          (page)="onPage($event)" aria-label="Select page of properties" />
      </app-state-view>
    </div>
  `,
  styles: `
    .filters-bar { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 4px 12px; padding: 16px 16px 8px; margin-bottom: 24px; align-items: center; }
    .filters-bar__actions { display: flex; gap: 8px; padding-bottom: 12px; }
    .grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-bottom: 16px; }
  `,
})
export class PropertiesComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(PropertyService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categoryOptions = CATEGORY_OPTIONS;
  protected readonly areaUnits = AREA_UNITS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly reload$ = new Subject<void>();

  protected readonly items = signal<PropertySummary[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(environment.defaultPageSize);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    q: [''],
    category: ['' as PropertyCategory | ''],
    subtype: [''],
    minPrice: [null as number | null],
    maxPrice: [null as number | null],
    minArea: [null as number | null],
    maxArea: [null as number | null],
    areaUnit: ['SQ_FT' as AreaUnit],
    sort: ['publishedAt,desc'],
    featured: [false],
  });

  private readonly category = signal<PropertyCategory | ''>('');
  protected readonly subtypes = computed(() => categoryConfig(this.category())?.subtypes ?? []);
  protected readonly heading = computed(() => categoryConfig(this.category())?.plural ?? 'All properties');

  constructor() {
    this.form.controls.category.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((c) => this.category.set(c));

    merge(this.route.queryParamMap, this.reload$.pipe(map(() => this.route.snapshot.queryParamMap)))
      .pipe(
        tap((pm) => {
          this.patchForm(pm);
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((pm) =>
          this.service.listPublic(this.filtersFrom(pm)).pipe(
            map((page) => ({ page, error: null as string | null })),
            catchError((e: unknown) => of({ page: null, error: extractError(e, 'We could not load properties.') })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ page, error }) => {
        this.loading.set(false);
        this.error.set(error);
        this.items.set(page?.content ?? []);
        this.total.set(page?.totalElements ?? 0);
      });
  }

  private patchForm(pm: ParamMap): void {
    const category = CATEGORIES.some((c) => c.value === pm.get('category')) ? (pm.get('category') as PropertyCategory) : '';
    this.category.set(category);
    this.pageIndex.set(Math.max(0, num(pm.get('page')) ?? 0));
    this.pageSize.set(PAGE_SIZES.includes(num(pm.get('size')) ?? 0) ? (num(pm.get('size')) as number) : environment.defaultPageSize);
    this.form.patchValue(
      {
        q: pm.get('q') ?? '',
        category,
        subtype: pm.get('subtype') ?? '',
        minPrice: num(pm.get('minPrice')),
        maxPrice: num(pm.get('maxPrice')),
        minArea: num(pm.get('minArea')),
        maxArea: num(pm.get('maxArea')),
        areaUnit: (AREA_UNITS.find((u) => u.value === pm.get('areaUnit'))?.value ?? 'SQ_FT') as AreaUnit,
        sort: SORT_OPTIONS.some((s) => s.value === pm.get('sort')) ? (pm.get('sort') as string) : 'publishedAt,desc',
        featured: pm.get('featured') === 'true',
      },
      { emitEvent: false },
    );
  }

  private filtersFrom(pm: ParamMap): PropertyFilters {
    const v = this.form.getRawValue();
    return {
      q: v.q.trim(),
      category: v.category,
      subtype: v.subtype,
      minPrice: v.minPrice,
      maxPrice: v.maxPrice,
      minArea: v.minArea,
      maxArea: v.maxArea,
      areaUnit: v.minArea !== null || v.maxArea !== null ? v.areaUnit : '',
      featured: v.featured ? true : null,
      sort: v.sort,
      page: this.pageIndex(),
      size: this.pageSize(),
    };
  }

  protected apply(): void {
    this.navigate({ ...this.queryFromForm(), page: null });
  }

  protected reset(): void {
    void this.router.navigate([], { queryParams: {} });
  }

  protected onPage(e: PageEvent): void {
    this.navigate({ ...this.queryFromForm(), page: e.pageIndex || null, size: e.pageSize });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private queryFromForm(): Record<string, string | number | boolean | null> {
    const v = this.form.getRawValue();
    const hasArea = v.minArea !== null || v.maxArea !== null;
    return {
      q: v.q.trim() || null,
      category: v.category || null,
      subtype: v.subtype || null,
      minPrice: v.minPrice,
      maxPrice: v.maxPrice,
      minArea: v.minArea,
      maxArea: v.maxArea,
      areaUnit: hasArea ? v.areaUnit : null,
      sort: v.sort === 'publishedAt,desc' ? null : v.sort,
      featured: v.featured ? true : null,
      size: this.pageSize() === environment.defaultPageSize ? null : this.pageSize(),
    };
  }

  private navigate(queryParams: Record<string, string | number | boolean | null>): void {
    void this.router.navigate([], { queryParams });
  }
}
