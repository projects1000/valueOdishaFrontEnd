import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Router, RouterLink } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';
import {
  AREA_UNITS,
  CATEGORY_OPTIONS,
  CONSTRUCTION_STATUSES,
  DOCUMENTATION_STATUSES,
  categoryConfig,
} from '../../../core/models/constants';
import { Page } from '../../../core/models/common.model';
import { Builder } from '../../../core/models/crm.model';
import {
  AreaUnit,
  ConstructionStatus,
  DocumentationStatus,
  MediaAsset,
  Property,
  PropertyCategory,
  PropertyImage,
  PropertyRequest,
  PublishStatus,
} from '../../../core/models/property.model';
import { ApiService } from '../../../core/services/api.service';
import { extractError } from '../../../core/services/error.util';
import { NotifyService } from '../../../core/services/notify.service';
import { PropertyService } from '../../../core/services/property.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { InrPipe } from '../../../shared/pipes/format.pipes';
import { joinList, pricePerSqFt, splitList } from '../../../shared/utils/format';
import { httpsUrlValidator } from '../../../shared/utils/validators';
import { PublishMatchesDialogComponent } from '../whatsapp/publish-matches-dialog.component';
import { PropertyMediaManagerComponent } from './property-media-manager.component';
import { PropertyPreviewDialogComponent } from './property-preview-dialog.component';

type SaveMode = 'draft' | 'update' | 'publish';
const DETAIL_GROUPS = ['plot', 'apartment', 'duplex', 'farmhouse'] as const;

@Component({
  selector: 'app-property-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, StateViewComponent, StatusChipComponent, PropertyMediaManagerComponent, InrPipe, ...MATERIAL],
  template: `
    <app-page-header [title]="isEdit() ? 'Edit property' : 'Add property'"
      subtitle="Drafts are never shown publicly. Publishing requires price, area, location, a description and a cover image.">
      <a mat-stroked-button routerLink="/admin/properties"><mat-icon>arrow_back</mat-icon> All properties</a>
    </app-page-header>

    <app-state-view [loading]="loading()" [error]="error()" (retry)="load()">
      <form [formGroup]="form" novalidate (ngSubmit)="save(status() === 'PUBLISHED' ? 'update' : 'draft')">
        <section class="panel" formGroupName="basic">
          <h2>1. Basic details</h2>
          <p class="muted">
            @if (isEdit()) {
              Property ID: <strong>{{ id() }}</strong> · <app-status-chip [value]="status()" />
            } @else {
              A unique property ID is generated automatically when you save.
            }
          </p>
          <div class="form-grid">
            <mat-form-field class="span-2">
              <mat-label>Title</mat-label>
              <input matInput formControlName="title" maxlength="150" />
              <mat-error>{{ errorOf(f.basic.controls.title) }}</mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Category</mat-label>
              <mat-select formControlName="category">
                @for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
            @if (subtypes().length) {
              <mat-form-field>
                <mat-label>Type</mat-label>
                <mat-select formControlName="subtype">
                  @for (s of subtypes(); track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }
                </mat-select>
                <mat-error>{{ errorOf(f.basic.controls.subtype) }}</mat-error>
              </mat-form-field>
            }
            <mat-form-field>
              <mat-label>Builder (optional)</mat-label>
              <mat-select formControlName="builderId">
                <mat-option value="">None</mat-option>
                @for (b of builders(); track b.id) { <mat-option [value]="b.id">{{ b.name }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field class="span-2">
              <mat-label>Description</mat-label>
              <textarea matInput rows="5" formControlName="description" maxlength="5000"></textarea>
              <mat-error>{{ errorOf(f.basic.controls.description) }}</mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Documentation status</mat-label>
              <mat-select formControlName="documentationStatus">
                @for (d of docStatuses; track d.value) { <mat-option [value]="d.value">{{ d.label }}</mat-option> }
              </mat-select>
              <mat-hint>Choose “Verified” only after the documents are actually checked.</mat-hint>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Documentation notes</mat-label>
              <input matInput formControlName="documentationNotes" maxlength="1000" />
            </mat-form-field>
            <mat-form-field class="span-2">
              <mat-label>Amenities (comma separated)</mat-label>
              <input matInput [formControl]="f.amenities" placeholder="Gated community, Park, 24x7 water" />
            </mat-form-field>
          </div>
          <mat-slide-toggle formControlName="featured">Featured property</mat-slide-toggle>
        </section>

        <section class="panel" formGroupName="pricing">
          <h2>2. Pricing and area</h2>
          <div class="form-grid">
            <mat-form-field>
              <mat-label>Total price (₹)</mat-label>
              <input matInput type="number" min="0" formControlName="price" />
              <mat-error>{{ errorOf(f.pricing.controls.price) }}</mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Area</mat-label>
              <input matInput type="number" min="0" formControlName="area" />
              <mat-error>{{ errorOf(f.pricing.controls.area) }}</mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Area unit</mat-label>
              <mat-select formControlName="areaUnit">
                @for (u of areaUnits; track u.value) { <mat-option [value]="u.value">{{ u.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <div class="ppsf" aria-live="polite">
              <span class="muted">Price per sq ft</span>
              <strong>{{ ppsf() ? (ppsf() | inr: false) : 'Enter price and area' }}</strong>
            </div>
          </div>
          <mat-slide-toggle formControlName="negotiable">Price is negotiable</mat-slide-toggle>
        </section>

        <section class="panel" formGroupName="location">
          <h2>3. Location</h2>
          <div class="form-grid">
            <mat-form-field><mat-label>State</mat-label><input matInput formControlName="state" /></mat-form-field>
            <mat-form-field><mat-label>District</mat-label><input matInput formControlName="district" /><mat-error>{{ errorOf(f.location.controls.district) }}</mat-error></mat-form-field>
            <mat-form-field><mat-label>City</mat-label><input matInput formControlName="city" /><mat-error>{{ errorOf(f.location.controls.city) }}</mat-error></mat-form-field>
            <mat-form-field><mat-label>Locality</mat-label><input matInput formControlName="locality" /><mat-error>{{ errorOf(f.location.controls.locality) }}</mat-error></mat-form-field>
            <mat-form-field class="span-2"><mat-label>Address</mat-label><input matInput formControlName="address" /></mat-form-field>
            <mat-form-field><mat-label>Landmark</mat-label><input matInput formControlName="landmark" /></mat-form-field>
            <mat-form-field>
              <mat-label>Map URL</mat-label>
              <input matInput type="url" formControlName="mapUrl" placeholder="https://maps.google.com/…" />
              <mat-error>{{ errorOf(f.location.controls.mapUrl) }}</mat-error>
            </mat-form-field>
          </div>
        </section>

        <section class="panel">
          <h2>4. Images and documents</h2>
          <app-property-media-manager [category]="category()" [propertyId]="id() ?? null"
            [(images)]="images" [(brochure)]="brochure" [(floorPlan)]="floorPlan" />
        </section>

        <section class="panel">
          <h2>5. {{ categoryLabel() }} details</h2>
          @switch (category()) {
            @case ('PLOT') {
              <div class="form-grid" formGroupName="plot">
                <mat-form-field><mat-label>Road width (ft)</mat-label><input matInput type="number" min="0" formControlName="roadWidthFt" /><mat-error>{{ errorOf(f.plot.controls.roadWidthFt) }}</mat-error></mat-form-field>
                <mat-form-field><mat-label>Dimensions</mat-label><input matInput formControlName="dimensions" placeholder="e.g. 40 x 60 ft" /></mat-form-field>
              </div>
              <div class="toggles" formGroupName="plot">
                <mat-slide-toggle formControlName="electricity">Electricity</mat-slide-toggle>
                <mat-slide-toggle formControlName="water">Water</mat-slide-toggle>
                <mat-slide-toggle formControlName="drainage">Drainage</mat-slide-toggle>
              </div>
            }
            @case ('APARTMENT') {
              <div class="form-grid" formGroupName="apartment">
                @for (n of apartmentNumbers; track n.key) {
                  <mat-form-field><mat-label>{{ n.label }}</mat-label><input matInput type="number" min="0" [formControlName]="n.key" /></mat-form-field>
                }
                <mat-form-field>
                  <mat-label>Construction status</mat-label>
                  <mat-select formControlName="constructionStatus">
                    <mat-option value="">Not specified</mat-option>
                    @for (s of constructionStatuses; track s.value) { <mat-option [value]="s.value">{{ s.label }}</mat-option> }
                  </mat-select>
                </mat-form-field>
              </div>
              <div class="toggles" formGroupName="apartment"><mat-slide-toggle formControlName="lift">Lift available</mat-slide-toggle></div>
            }
            @case ('DUPLEX') {
              <div class="form-grid" formGroupName="duplex">
                @for (n of duplexNumbers; track n.key) {
                  <mat-form-field><mat-label>{{ n.label }}</mat-label><input matInput type="number" min="0" [formControlName]="n.key" /></mat-form-field>
                }
              </div>
              <p class="muted">Plot and built-up areas use the area unit selected above.</p>
            }
            @case ('FARMHOUSE') {
              <div class="form-grid" formGroupName="farmhouse">
                <mat-form-field><mat-label>Land area</mat-label><input matInput type="number" min="0" formControlName="landArea" /></mat-form-field>
                <mat-form-field><mat-label>Built-up area</mat-label><input matInput type="number" min="0" formControlName="builtUpArea" /></mat-form-field>
                <mat-form-field class="span-2"><mat-label>Road access</mat-label><input matInput formControlName="roadAccess" placeholder="e.g. 20 ft paved road" /></mat-form-field>
              </div>
              <div class="toggles" formGroupName="farmhouse"><mat-slide-toggle formControlName="waterAvailable">Water available</mat-slide-toggle></div>
            }
          }
        </section>

        <div class="action-bar">
          @if (status() !== 'PUBLISHED') {
            <button mat-stroked-button type="button" [disabled]="busy()" (click)="save('draft')">Save draft</button>
          }
          <button mat-stroked-button type="button" (click)="preview()"><mat-icon>visibility</mat-icon> Preview</button>
          @if (isEdit() && status() !== 'ARCHIVED') {
            <button mat-stroked-button type="button" class="danger" [disabled]="busy()" (click)="archive()"><mat-icon>inventory_2</mat-icon> Archive</button>
          }
          @if (status() === 'PUBLISHED') {
            <button mat-flat-button type="button" [disabled]="busy()" (click)="save('update')">{{ busy() ? 'Saving…' : 'Update' }}</button>
          } @else {
            <button mat-flat-button type="button" [disabled]="busy()" (click)="save('publish')">{{ busy() ? 'Saving…' : 'Publish' }}</button>
          }
        </div>
      </form>
    </app-state-view>
  `,
  styles: `
    .toggles { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 8px; }
    .ppsf { display: grid; align-content: center; padding-bottom: 18px; }
    .action-bar { position: sticky; bottom: 0; z-index: 5; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding: 12px 16px; margin-top: 8px; border: 1px solid var(--line); border-radius: 12px; background: rgba(255, 255, 255, .96); backdrop-filter: blur(6px); }
  `,
})
export class PropertyFormComponent implements OnInit {
  /** Bound from the `:id` route parameter. */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(PropertyService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);

  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly areaUnits = AREA_UNITS;
  protected readonly docStatuses = DOCUMENTATION_STATUSES;
  protected readonly constructionStatuses = CONSTRUCTION_STATUSES;
  protected readonly apartmentNumbers = [
    { key: 'bhk', label: 'BHK' },
    { key: 'bathrooms', label: 'Bathrooms' },
    { key: 'floor', label: 'Floor' },
    { key: 'totalFloors', label: 'Total floors' },
    { key: 'parkingSpaces', label: 'Parking spaces' },
  ] as const;
  protected readonly duplexNumbers = [
    { key: 'bedrooms', label: 'Bedrooms' },
    { key: 'bathrooms', label: 'Bathrooms' },
    { key: 'floors', label: 'Floors' },
    { key: 'parkingSpaces', label: 'Parking spaces' },
    { key: 'plotArea', label: 'Plot area' },
    { key: 'builtUpArea', label: 'Built-up area' },
  ] as const;

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly status = signal<PublishStatus>('DRAFT');
  protected readonly category = signal<PropertyCategory>('PLOT');
  protected readonly images = signal<PropertyImage[]>([]);
  protected readonly brochure = signal<MediaAsset | null>(null);
  protected readonly floorPlan = signal<MediaAsset | null>(null);
  protected readonly builders = signal<Builder[]>([]);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly subtypes = computed(() => categoryConfig(this.category())?.subtypes ?? []);
  protected readonly categoryLabel = computed(() => categoryConfig(this.category())?.label ?? '');

  private readonly num = (min = 0): [number | null, ValidatorFn] => [null, Validators.min(min)];

  protected readonly form = this.fb.group({
    basic: this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(150)]],
      category: ['PLOT' as PropertyCategory, Validators.required],
      subtype: [''],
      description: ['', Validators.maxLength(5000)],
      featured: [false],
      documentationStatus: ['NOT_VERIFIED' as DocumentationStatus],
      documentationNotes: ['', Validators.maxLength(1000)],
      builderId: [''],
    }),
    pricing: this.fb.group({
      price: [null as number | null, Validators.min(0.01)],
      area: [null as number | null, Validators.min(0.01)],
      areaUnit: ['SQ_FT' as AreaUnit],
      negotiable: [false],
    }),
    location: this.fb.group({
      state: ['Odisha'],
      district: [''],
      city: [''],
      locality: [''],
      address: [''],
      landmark: [''],
      mapUrl: ['', httpsUrlValidator],
    }),
    amenities: [''],
    plot: this.fb.group({
      roadWidthFt: this.num(),
      electricity: [false],
      water: [false],
      drainage: [false],
      dimensions: [''],
    }),
    apartment: this.fb.group({
      bhk: this.num(1),
      bathrooms: this.num(),
      floor: this.num(),
      totalFloors: this.num(),
      parkingSpaces: this.num(),
      lift: [false],
      constructionStatus: ['' as ConstructionStatus | ''],
    }),
    duplex: this.fb.group({
      bedrooms: this.num(),
      bathrooms: this.num(),
      floors: this.num(),
      parkingSpaces: this.num(),
      plotArea: this.num(),
      builtUpArea: this.num(),
    }),
    farmhouse: this.fb.group({
      landArea: this.num(),
      builtUpArea: this.num(),
      waterAvailable: [false],
      roadAccess: [''],
    }),
  });

  protected readonly f = this.form.controls;

  private readonly pricing = toSignal(this.form.controls.pricing.valueChanges, {
    initialValue: this.form.controls.pricing.getRawValue(),
  });
  protected readonly ppsf = computed(() => pricePerSqFt(this.pricing().price, this.pricing().area, this.pricing().areaUnit));

  constructor() {
    this.syncCategory('PLOT', false);
    this.form.controls.basic.controls.category.valueChanges.subscribe((c) => {
      this.category.set(c);
      this.syncCategory(c, true);
    });
  }

  ngOnInit(): void {
    this.api.get<Page<Builder>>('admin/builders', { size: 200 }).subscribe({
      next: (p) => this.builders.set(p.content),
      error: () => undefined,
    });
    if (this.id()) this.load();
  }

  protected load(): void {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    this.error.set(null);
    this.service.adminGet(id).subscribe({
      next: (p) => {
        this.applyProperty(p);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load this property.'));
        this.loading.set(false);
      },
    });
  }

  private syncCategory(cat: PropertyCategory, resetSubtype: boolean): void {
    const subtype = this.form.controls.basic.controls.subtype;
    if (resetSubtype) subtype.setValue('');
    subtype.setValidators(categoryConfig(cat)?.subtypes.length ? Validators.required : null);
    subtype.updateValueAndValidity({ emitEvent: false });
    for (const key of DETAIL_GROUPS) {
      const group = this.form.controls[key];
      if (key.toUpperCase() === cat) group.enable({ emitEvent: false });
      else group.disable({ emitEvent: false });
    }
  }

  private applyProperty(p: Property): void {
    const c = this.form.controls;
    c.basic.patchValue(
      {
        title: p.title,
        category: p.category,
        subtype: p.subtype ?? '',
        description: p.description ?? '',
        featured: p.featured,
        documentationStatus: p.documentationStatus,
        documentationNotes: p.documentationNotes ?? '',
        builderId: p.builder?.id ?? '',
      },
      { emitEvent: false },
    );
    c.pricing.patchValue({ price: p.price, area: p.area, areaUnit: p.areaUnit, negotiable: !!p.negotiable });
    c.location.patchValue({
      state: p.state ?? '',
      district: p.district ?? '',
      city: p.city ?? '',
      locality: p.locality ?? '',
      address: p.address ?? '',
      landmark: p.landmark ?? '',
      mapUrl: p.mapUrl ?? '',
    });
    c.amenities.setValue(joinList(p.amenities));
    c.plot.patchValue({
      roadWidthFt: p.plot?.roadWidthFt ?? null,
      electricity: !!p.plot?.electricity,
      water: !!p.plot?.water,
      drainage: !!p.plot?.drainage,
      dimensions: p.plot?.dimensions ?? '',
    });
    c.apartment.patchValue({
      bhk: p.apartment?.bhk ?? null,
      bathrooms: p.apartment?.bathrooms ?? null,
      floor: p.apartment?.floor ?? null,
      totalFloors: p.apartment?.totalFloors ?? null,
      parkingSpaces: p.apartment?.parkingSpaces ?? null,
      lift: !!p.apartment?.lift,
      constructionStatus: p.apartment?.constructionStatus ?? '',
    });
    c.duplex.patchValue({
      bedrooms: p.duplex?.bedrooms ?? null,
      bathrooms: p.duplex?.bathrooms ?? null,
      floors: p.duplex?.floors ?? null,
      parkingSpaces: p.duplex?.parkingSpaces ?? null,
      plotArea: p.duplex?.plotArea ?? null,
      builtUpArea: p.duplex?.builtUpArea ?? null,
    });
    c.farmhouse.patchValue({
      landArea: p.farmhouse?.landArea ?? null,
      builtUpArea: p.farmhouse?.builtUpArea ?? null,
      waterAvailable: !!p.farmhouse?.waterAvailable,
      roadAccess: p.farmhouse?.roadAccess ?? '',
    });
    this.category.set(p.category);
    this.syncCategory(p.category, false);
    this.status.set(p.publishStatus);
    this.images.set([...(p.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder));
    this.brochure.set(p.brochure ?? null);
    this.floorPlan.set(p.floorPlan ?? null);
    this.form.markAsPristine();
  }

  protected errorOf(control: AbstractControl | null): string {
    const e = control?.errors;
    if (!e) return '';
    if (e['required']) return 'This field is required';
    if (e['min']) return `Must be at least ${(e['min'] as { min: number }).min}`;
    if (e['maxlength']) return `Maximum ${(e['maxlength'] as { requiredLength: number }).requiredLength} characters`;
    if (e['url']) return 'Enter a valid https:// link';
    return 'Invalid value';
  }

  private setPublishRules(strict: boolean): void {
    const c = this.form.controls;
    const required = [c.pricing.controls.price, c.pricing.controls.area, c.location.controls.district, c.location.controls.city, c.location.controls.locality, c.basic.controls.description];
    for (const control of required) {
      if (strict) control.addValidators(Validators.required);
      else control.removeValidators(Validators.required);
      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  private buildRequest(): PropertyRequest {
    const v = this.form.getRawValue();
    const cat = v.basic.category;
    const t = (s: string) => s.trim() || null;
    return {
      title: v.basic.title.trim(),
      category: cat,
      subtype: v.basic.subtype || null,
      description: t(v.basic.description),
      featured: v.basic.featured,
      documentationStatus: v.basic.documentationStatus,
      documentationNotes: t(v.basic.documentationNotes),
      builderId: v.basic.builderId || null,
      price: v.pricing.price,
      area: v.pricing.area,
      areaUnit: v.pricing.areaUnit,
      negotiable: v.pricing.negotiable,
      state: t(v.location.state),
      district: t(v.location.district),
      city: t(v.location.city),
      locality: t(v.location.locality),
      address: t(v.location.address),
      landmark: t(v.location.landmark),
      mapUrl: t(v.location.mapUrl),
      amenities: splitList(v.amenities),
      images: this.images().map((i, n) => ({ id: i.id, cover: i.cover, sortOrder: n })),
      brochureId: this.brochure()?.id ?? null,
      floorPlanId: this.floorPlan()?.id ?? null,
      plot: cat === 'PLOT' ? { ...v.plot, dimensions: t(v.plot.dimensions) } : null,
      apartment: cat === 'APARTMENT' ? { ...v.apartment, constructionStatus: v.apartment.constructionStatus || null } : null,
      duplex: cat === 'DUPLEX' ? v.duplex : null,
      farmhouse: cat === 'FARMHOUSE' ? { ...v.farmhouse, roadAccess: t(v.farmhouse.roadAccess) } : null,
    };
  }

  protected preview(): void {
    const r = this.buildRequest();
    const cover = this.images().find((i) => i.cover) ?? this.images()[0];
    const property: Property = {
      id: this.id() ?? '',
      title: r.title || 'Untitled property',
      category: r.category,
      subtype: r.subtype,
      state: r.state ?? undefined,
      district: r.district ?? '',
      city: r.city ?? '',
      locality: r.locality,
      price: r.price ?? 0,
      area: r.area ?? 0,
      areaUnit: r.areaUnit ?? 'SQ_FT',
      pricePerSqFt: this.ppsf(),
      negotiable: r.negotiable,
      featured: r.featured,
      documentationStatus: r.documentationStatus,
      publishStatus: this.status(),
      coverImageUrl: cover?.url,
      description: r.description,
      address: r.address,
      landmark: r.landmark,
      mapUrl: r.mapUrl,
      amenities: r.amenities,
      documentationNotes: r.documentationNotes,
      images: this.images(),
      brochure: this.brochure(),
      floorPlan: this.floorPlan(),
      plot: r.plot,
      apartment: r.apartment,
      duplex: r.duplex,
      farmhouse: r.farmhouse,
    };
    this.dialog.open(PropertyPreviewDialogComponent, { data: property, width: '980px', maxWidth: '96vw' });
  }

  protected save(mode: SaveMode): void {
    const publish = mode === 'publish';
    const strict = publish || this.status() === 'PUBLISHED';
    this.setPublishRules(strict);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.notify.error('Please correct the highlighted fields.');
      return;
    }
    if (strict && !(this.images().length && this.images().some((i) => i.cover))) {
      this.notify.error('Add at least one image and choose a cover image before publishing.');
      return;
    }
    this.busy.set(true);
    const id = this.id();
    const body = this.buildRequest();
    const persisted: Observable<Property> = id ? this.service.update(id, body) : this.service.create(body);
    persisted.pipe(switchMap((p) => (publish ? this.service.publish(p.id) : of(p)))).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.notify.success(publish ? 'Property published.' : mode === 'update' ? 'Property updated.' : 'Draft saved.');
        if (publish) {
          this.dialog.open(PublishMatchesDialogComponent, { data: { propertyId: p.id, title: p.title }, width: '760px', maxWidth: '96vw' });
        }
        if (id) this.applyProperty(p);
        else void this.router.navigate(['/admin/properties', p.id, 'edit'], { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.notify.error(e);
      },
    });
  }

  protected archive(): void {
    const id = this.id();
    if (!id) return;
    this.confirm
      .confirm({ title: 'Archive property?', message: 'Archived properties are removed from the public website.', confirmText: 'Archive', destructive: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.busy.set(true);
        this.service.archive(id).subscribe({
          next: (p) => {
            this.busy.set(false);
            this.notify.success('Property archived.');
            this.applyProperty(p);
          },
          error: (e: unknown) => {
            this.busy.set(false);
            this.notify.error(e);
          },
        });
      });
  }
}
