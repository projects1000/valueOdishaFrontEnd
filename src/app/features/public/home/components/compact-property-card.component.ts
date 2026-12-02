import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SiteConfigService } from '../../../../core/services/site-config.service';
import { IconComponent } from '../../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image.component';
import { FeaturedProperty } from '../home.models';

@Component({
  selector: 'app-compact-property-card',
  imports: [RouterLink, IconComponent, SmartImageComponent],
  template: `
    @let p = property();
    <article class="card">
      <a class="media" [routerLink]="p.link" [queryParams]="p.linkQueryParams" [attr.aria-label]="'View ' + p.title">
        <app-smart-image [src]="p.image.src" [alt]="p.image.alt" />
        <span class="badge">{{ p.badge }}</span>
        @if (p.isSample) {
          <span class="sample" title="Illustrative sample – not an actual listing">Sample</span>
        }
      </a>
      <div class="body">
        <h3><a [routerLink]="p.link" [queryParams]="p.linkQueryParams">{{ p.title }}</a></h3>
        <p class="loc"><app-icon name="map-pin" [size]="14" /> {{ p.location }}</p>
        <p class="area">{{ p.areaLabel }}</p>
        <p class="price">{{ p.priceLabel }}</p>
        <div class="actions">
          @if (tel(); as href) {
            <a class="btn btn--call" [href]="href"><app-icon name="phone" [size]="16" /> Call</a>
          } @else {
            <button type="button" class="btn btn--call" disabled title="Phone number not configured"><app-icon name="phone" [size]="16" /> Call</button>
          }
          @if (whatsapp(); as href) {
            <a class="btn btn--wa" [href]="href" target="_blank" rel="noopener noreferrer"><app-icon name="whatsapp" [size]="16" /> WhatsApp</a>
          } @else {
            <button type="button" class="btn btn--wa" disabled title="WhatsApp number not configured"><app-icon name="whatsapp" [size]="16" /> WhatsApp</button>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .card { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); transition: box-shadow .15s, transform .15s; }
    .card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    .media { position: relative; display: block; aspect-ratio: 16 / 10.5; background: var(--green-100); }
    .badge { position: absolute; top: 10px; left: 10px; padding: 3px 10px; border-radius: var(--radius-pill); background: var(--green-900); color: #fff; font-size: .7rem; font-weight: 700; }
    .sample { position: absolute; top: 10px; right: 10px; padding: 2px 8px; border-radius: var(--radius-pill); background: rgba(255, 255, 255, .92); color: #6b5a1f; font-size: .64rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
    .body { display: flex; flex-direction: column; flex: 1; padding: 12px 14px 14px; }
    h3 { margin: 0 0 6px; font: 700 .95rem/1.3 'Manrope', sans-serif; color: var(--green-950); }
    h3 a:hover { color: var(--green-700); }
    p { margin: 0; }
    .loc { display: flex; align-items: center; gap: 4px; font-size: .78rem; color: var(--muted); }
    .area { margin-top: 4px; font-size: .78rem; color: #4a5c53; }
    .price { margin: 6px 0 12px; font: 800 1.05rem 'Manrope', sans-serif; color: var(--green-900); }
    .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: auto; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 38px; padding: 0 8px; border: 1px solid #1d6b4f; border-radius: var(--radius-sm); font: 700 .78rem 'DM Sans', sans-serif; cursor: pointer; transition: background .15s, color .15s; }
    .btn--call { background: #fff; color: #1d6b4f; }
    .btn--call:hover:not(:disabled) { background: var(--green-100); }
    .btn--wa { background: #1d6b4f; color: #fff; }
    .btn--wa:hover:not(:disabled) { background: var(--green-900); }
    .btn:disabled { opacity: .5; cursor: not-allowed; }
  `,
})
export class CompactPropertyCardComponent {
  readonly property = input.required<FeaturedProperty>();

  private readonly site = inject(SiteConfigService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  protected readonly tel = computed(() => this.site.telHref());

  protected readonly whatsapp = computed(() => {
    const p = this.property();
    const tree = this.router.createUrlTree(p.link, { queryParams: p.linkQueryParams });
    const url = `${this.document.location.origin}${this.router.serializeUrl(tree)}`;
    const text = p.isSample
      ? `Hello Value Odisha, I would like to know about available properties similar to "${p.title}". ${url}`
      : `Hello Value Odisha, I am interested in "${p.title}" (ID: ${p.id}). ${url}`;
    return this.site.whatsappHref(text);
  });
}
