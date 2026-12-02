import { Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { DocumentationStatus, Property } from '../../core/models/property.model';
import { AreaPipe, InrPipe, LabelPipe } from '../pipes/format.pipes';
import { StatusChipComponent } from './status-chip.component';

const DOC_MESSAGES: Record<DocumentationStatus, string> = {
  VERIFIED: 'Documentation has been marked as verified by Value Odisha.',
  PENDING: 'Documentation verification is pending. Please confirm details with us before deciding.',
  NOT_VERIFIED: 'Documents have not been verified. Please verify independently before proceeding.',
};

/** Presentational property view shared by the public details page and the admin preview. */
@Component({
  selector: 'app-property-detail-view',
  imports: [InrPipe, AreaPipe, LabelPipe, DatePipe, StatusChipComponent, MatIconModule],
  template: `
    @let p = property();
    <article class="detail">
      <div class="gallery">
        @if (images().length) {
          <img class="gallery__main" [src]="images()[index()].url" [alt]="p.title + ' – photo ' + (index() + 1)" />
          @if (images().length > 1) {
            <div class="gallery__thumbs" role="list" aria-label="Photo gallery">
              @for (img of images(); track img.id; let i = $index) {
                <button type="button" role="listitem" [class.active]="i === index()" [attr.aria-label]="'Show photo ' + (i + 1)" (click)="index.set(i)">
                  <img [src]="img.url" alt="" loading="lazy" />
                </button>
              }
            </div>
          }
        } @else {
          <div class="gallery__main placeholder"><mat-icon>image</mat-icon><span>No photos added yet</span></div>
        }
      </div>

      <header class="detail__head">
        <div class="badges">
          <span class="status">{{ p.category | label }}</span>
          @if (p.subtype) {
            <span class="status">{{ p.subtype | label }}</span>
          }
          @if (p.featured) {
            <span class="status" data-status="FEATURED">Featured</span>
          }
          <app-status-chip [value]="p.documentationStatus" [text]="docLabel()" />
        </div>
        <h1>{{ p.title }}</h1>
        <p class="muted">Property ID: <strong>{{ p.id || 'Assigned on save' }}</strong></p>
        <p class="price">
          {{ p.price | inr }}
          @if (p.negotiable) {
            <small>Negotiable</small>
          }
        </p>
        <p class="muted">
          {{ p.area | area: p.areaUnit }}
          @if (p.pricePerSqFt) {
            · {{ p.pricePerSqFt | inr: false }} per sq ft
          }
        </p>
      </header>

      @if (p.description) {
        <section><h2>About this property</h2><p class="prewrap">{{ p.description }}</p></section>
      }

      @if (facts().length) {
        <section>
          <h2>Key details</h2>
          <dl class="facts">
            @for (f of facts(); track f[0]) {
              <div><dt>{{ f[0] }}</dt><dd>{{ f[1] }}</dd></div>
            }
          </dl>
        </section>
      }

      @if (p.amenities.length) {
        <section>
          <h2>Amenities</h2>
          <ul class="chips">
            @for (a of p.amenities; track a) {
              <li>{{ a }}</li>
            }
          </ul>
        </section>
      }

      <section>
        <h2>Location</h2>
        <p>
          {{ locationText() }}
        </p>
        @if (p.landmark) {
          <p><strong>Landmarks:</strong> {{ p.landmark }}</p>
        }
        @if (safeMapUrl(); as url) {
          <a class="button button--light button--small" [href]="url" target="_blank" rel="noopener noreferrer">
            <mat-icon>map</mat-icon> Open in maps
          </a>
        }
      </section>

      <section>
        <h2>Documentation</h2>
        <p>{{ docMessage() }}</p>
        @if (p.documentationNotes) {
          <p class="muted">{{ p.documentationNotes }}</p>
        }
        @if (p.brochure; as b) {
          <a class="button button--light button--small" [href]="b.url" target="_blank" rel="noopener noreferrer">
            <mat-icon>description</mat-icon> Brochure
          </a>
        }
        @if (p.floorPlan; as f) {
          <a class="button button--light button--small" [href]="f.url" target="_blank" rel="noopener noreferrer">
            <mat-icon>architecture</mat-icon> Floor plan
          </a>
        }
      </section>
      @if (p.publishedAt) {
        <p class="muted">Listed on {{ p.publishedAt | date: 'mediumDate' }}</p>
      }
    </article>
  `,
  styles: `
    .gallery__main { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 12px; background: #e8f2ec; }
    .placeholder { display: grid; place-items: center; align-content: center; gap: 6px; color: var(--muted); }
    .gallery__thumbs { display: flex; gap: 8px; margin-top: 8px; overflow-x: auto; padding-bottom: 4px; }
    .gallery__thumbs button { flex: none; width: 84px; height: 60px; padding: 0; border: 2px solid transparent; border-radius: 8px; overflow: hidden; cursor: pointer; background: none; }
    .gallery__thumbs button.active { border-color: var(--green-800); }
    .gallery__thumbs img { width: 100%; height: 100%; object-fit: cover; }
    .detail__head h1 { margin: 10px 0 4px; }
    .price { margin: 6px 0; font: 800 1.8rem 'Manrope', sans-serif; color: var(--green-900); }
    .price small { margin-left: 8px; font-size: .8rem; color: var(--muted); font-weight: 600; }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; }
    .detail section { margin-top: 26px; }
    .detail h2 { font-size: 1.15rem; margin: 0 0 10px; }
    .facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; margin: 0; }
    .facts div { padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: #fff; }
    .facts dt { color: var(--muted); font-size: .78rem; }
    .facts dd { margin: 2px 0 0; font-weight: 700; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; margin: 0; list-style: none; }
    .chips li { padding: 6px 12px; border-radius: 99px; background: var(--green-100); color: var(--green-900); font-size: .88rem; }
    .prewrap { white-space: pre-line; line-height: 1.7; }
    .detail a.button { margin: 4px 8px 4px 0; }
  `,
})
export class PropertyDetailViewComponent {
  readonly property = input.required<Property>();
  protected readonly index = signal(0);

  protected readonly images = computed(() =>
    [...(this.property().images ?? [])].sort((a, b) => Number(b.cover) - Number(a.cover) || a.sortOrder - b.sortOrder),
  );

  protected readonly docLabel = computed(() => {
    const s = this.property().documentationStatus;
    return s === 'VERIFIED' ? 'Documents verified' : s === 'PENDING' ? 'Verification pending' : 'Not verified';
  });

  protected readonly docMessage = computed(() => DOC_MESSAGES[this.property().documentationStatus]);

  protected readonly locationText = computed(() => {
    const p = this.property();
    return [p.address, p.locality, p.city, p.district, p.state].filter(Boolean).join(', ') || 'Location not provided';
  });

  protected readonly safeMapUrl = computed(() => {
    const url = this.property().mapUrl?.trim();
    return url && /^https:\/\//i.test(url) ? url : null;
  });

  protected readonly facts = computed<[string, string][]>(() => {
    const p = this.property();
    const rows: [string, string | number | boolean | null | undefined][] = [];
    if (p.plot) {
      rows.push(['Road width', p.plot.roadWidthFt ? `${p.plot.roadWidthFt} ft` : null]);
      rows.push(['Dimensions', p.plot.dimensions]);
      rows.push(['Electricity', yesNo(p.plot.electricity)]);
      rows.push(['Water', yesNo(p.plot.water)]);
      rows.push(['Drainage', yesNo(p.plot.drainage)]);
    }
    if (p.apartment) {
      const a = p.apartment;
      rows.push(['Configuration', a.bhk ? `${a.bhk} BHK` : null]);
      rows.push(['Bathrooms', a.bathrooms]);
      rows.push(['Floor', a.floor !== null && a.floor !== undefined ? `${a.floor} of ${a.totalFloors ?? '—'}` : null]);
      rows.push(['Parking spaces', a.parkingSpaces]);
      rows.push(['Lift', yesNo(a.lift)]);
      rows.push(['Construction', a.constructionStatus ? categoryLabelOf(a.constructionStatus) : null]);
    }
    if (p.duplex) {
      const d = p.duplex;
      rows.push(['Bedrooms', d.bedrooms]);
      rows.push(['Bathrooms', d.bathrooms]);
      rows.push(['Floors', d.floors]);
      rows.push(['Parking spaces', d.parkingSpaces]);
      rows.push(['Plot area', d.plotArea ? `${d.plotArea} ${unitText(p)}` : null]);
      rows.push(['Built-up area', d.builtUpArea ? `${d.builtUpArea} ${unitText(p)}` : null]);
    }
    if (p.farmhouse) {
      const f = p.farmhouse;
      rows.push(['Land area', f.landArea ? `${f.landArea} ${unitText(p)}` : null]);
      rows.push(['Built-up area', f.builtUpArea ? `${f.builtUpArea} ${unitText(p)}` : null]);
      rows.push(['Water available', yesNo(f.waterAvailable)]);
      rows.push(['Road access', f.roadAccess]);
    }
    return rows
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)] as [string, string]);
  });
}

function yesNo(v: boolean | undefined): string | null {
  return v === undefined ? null : v ? 'Available' : 'Not available';
}

function unitText(p: Property): string {
  return p.areaUnit.toLowerCase().replace('_', ' ');
}

function categoryLabelOf(v: string): string {
  return v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ');
}
