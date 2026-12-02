import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { PropertySummary } from '../../../core/models/property.model';
import { AreaPipe, InrPipe, LabelPipe } from '../../../shared/pipes/format.pipes';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { ExpressInterestDialogComponent } from '../enquiry/express-interest-dialog.component';

@Component({
  selector: 'app-property-card',
  imports: [RouterLink, InrPipe, AreaPipe, LabelPipe, StatusChipComponent, ...MATERIAL],
  template: `
    @let p = property();
    <article class="card property-card">
      <a class="property-card__media" [routerLink]="['/properties', p.id]" [attr.aria-label]="'View ' + p.title">
        @if (p.coverImageUrl) {
          <img [src]="p.coverImageUrl" [alt]="p.title" loading="lazy" />
        } @else {
          <span class="placeholder"><mat-icon>image</mat-icon></span>
        }
        @if (p.featured) {
          <span class="status flag" data-status="FEATURED">Featured</span>
        }
      </a>
      <div class="property-card__body">
        <div class="badges">
          <span class="status">{{ p.category | label }}</span>
          @if (p.subtype) {
            <span class="status">{{ p.subtype | label }}</span>
          }
          <app-status-chip [value]="p.documentationStatus" [text]="docLabel()" />
        </div>
        <h3><a [routerLink]="['/properties', p.id]">{{ p.title }}</a></h3>
        <p class="muted small">ID: {{ p.id }}</p>
        <p class="muted"><mat-icon inline>place</mat-icon> {{ location() }}</p>
        <p class="price">{{ p.price | inr }}@if (p.negotiable) {<small> · Negotiable</small>}</p>
        <p class="muted">
          {{ p.area | area: p.areaUnit }}
          @if (p.pricePerSqFt) {
            · {{ p.pricePerSqFt | inr: false }}/sq ft
          }
        </p>
        <div class="actions">
          <a mat-flat-button [routerLink]="['/properties', p.id]">View details</a>
          @if (tel(); as href) {
            <a mat-stroked-button [href]="href"><mat-icon>call</mat-icon> Call now</a>
          } @else {
            <button mat-stroked-button type="button" disabled matTooltip="Phone number not configured"><mat-icon>call</mat-icon> Call now</button>
          }
          @if (whatsapp(); as href) {
            <a mat-stroked-button [href]="href" target="_blank" rel="noopener noreferrer"><mat-icon>chat</mat-icon> WhatsApp enquiry</a>
          } @else {
            <button mat-stroked-button type="button" disabled matTooltip="WhatsApp number not configured"><mat-icon>chat</mat-icon> WhatsApp enquiry</button>
          }
          <button mat-button type="button" (click)="interest()"><mat-icon>favorite_border</mat-icon> Express interest</button>
        </div>
      </div>
    </article>
  `,
  styles: `
    .property-card { overflow: hidden; display: flex; flex-direction: column; height: 100%; padding: 0; }
    .property-card__media { position: relative; display: block; aspect-ratio: 16 / 10; background: var(--green-100); }
    .property-card__media img { width: 100%; height: 100%; object-fit: cover; }
    .placeholder { display: grid; place-items: center; height: 100%; color: var(--muted); }
    .flag { position: absolute; top: 10px; left: 10px; }
    .property-card__body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
    .property-card h3 { margin: 6px 0 0; font-size: 1.05rem; }
    .property-card p { margin: 0; }
    .small { font-size: .78rem; }
    .price { font: 800 1.25rem 'Manrope', sans-serif; color: var(--green-900); }
    .price small { color: var(--muted); font-size: .78rem; font-weight: 600; }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 12px; }
  `,
})
export class PropertyCardComponent {
  readonly property = input.required<PropertySummary>();

  private readonly dialog = inject(MatDialog);
  private readonly site = inject(SiteConfigService);

  protected readonly location = computed(() =>
    [this.property().locality, this.property().city, this.property().district].filter(Boolean).join(', '),
  );

  protected readonly docLabel = computed(() => {
    const s = this.property().documentationStatus;
    return s === 'VERIFIED' ? 'Documents verified' : s === 'PENDING' ? 'Verification pending' : 'Not verified';
  });

  protected readonly tel = computed(() => (this.site.phone() ? this.site.telHref() : null));

  protected readonly whatsapp = computed(() => {
    const p = this.property();
    return this.site.whatsappHref(`Hello Value Odisha, I am interested in "${p.title}" (ID: ${p.id}).`);
  });

  protected interest(): void {
    const p = this.property();
    this.dialog.open(ExpressInterestDialogComponent, {
      data: { id: p.id, title: p.title },
      width: '460px',
      maxWidth: '94vw',
    });
  }
}
