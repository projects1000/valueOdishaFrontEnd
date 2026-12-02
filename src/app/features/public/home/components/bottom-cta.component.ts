import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HOME_IMAGES } from '../../../../core/config/home-images';
import { SiteConfigService } from '../../../../core/services/site-config.service';
import { IconComponent } from '../../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image.component';

@Component({
  selector: 'app-bottom-cta',
  imports: [RouterLink, IconComponent, SmartImageComponent],
  template: `
    <section class="cta" aria-labelledby="cta-title">
      <div class="cta__art" aria-hidden="true"><app-smart-image [src]="temple.src" /></div>
      <div class="container cta__inner">
        <div class="cta__text">
          <p class="eyebrow">Let’s find your perfect property</p>
          <h2 id="cta-title">Ready to Explore?</h2>
          <p>Get in touch with us for the best property options in prime locations.</p>
        </div>
        <div class="cta__actions">
          @if (tel(); as href) {
            <a class="btn btn--call" [href]="href"><app-icon name="phone" [size]="18" /> Call Now</a>
          } @else if (site.isDev) {
            <button type="button" class="btn btn--call" disabled><app-icon name="phone" [size]="18" /> Call Now</button>
          }
          @if (whatsapp(); as href) {
            <a class="btn btn--wa" [href]="href" target="_blank" rel="noopener noreferrer"><app-icon name="whatsapp" [size]="18" /> WhatsApp Us</a>
          } @else if (site.isDev) {
            <button type="button" class="btn btn--wa" disabled><app-icon name="whatsapp" [size]="18" /> WhatsApp Us</button>
          }
          @if (!tel() && !whatsapp() && !site.isDev) {
            <a class="btn btn--call" routerLink="/contact">Contact Us</a>
          }
          @if (site.isDev && (!tel() || !whatsapp())) {
            <p class="hint" role="note">Development placeholder: set <code>contact.phone</code> and <code>contact.whatsappNumber</code> in <code>src/environments/environment.ts</code> (or via <code>/public/site-config</code>).</p>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .cta { position: relative; isolation: isolate; overflow: hidden; background: #123f33; color: #fff; }
    .cta__art { position: absolute; inset: 0 auto 0 0; z-index: -1; width: 52%; opacity: .6; --img-position: left center; -webkit-mask-image: linear-gradient(90deg, #000 35%, transparent); mask-image: linear-gradient(90deg, #000 35%, transparent); }
    .cta__inner { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr) auto; align-items: center; gap: var(--space-5); padding-block: 38px; }
    .cta__text { grid-column: 2; }
    .eyebrow { margin: 0 0 6px; color: var(--gold-soft); font-size: .72rem; letter-spacing: .2em; font-weight: 700; text-transform: uppercase; }
    h2 { margin: 0 0 6px; font: 800 clamp(1.6rem, 3vw, 2rem) 'Manrope', sans-serif; }
    .cta__text p:last-child { margin: 0; max-width: 460px; font-size: .92rem; color: rgba(255, 255, 255, .85); }
    .cta__actions { grid-column: 3; display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); max-width: 420px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 24px; border-radius: var(--radius-pill); font: 700 .92rem 'DM Sans', sans-serif; cursor: pointer; border: 1.5px solid transparent; transition: background .15s, color .15s; }
    .btn--call { background: #fff; color: var(--green-900); }
    .btn--call:hover:not(:disabled) { background: var(--green-100); }
    .btn--wa { background: #1d8a5f; color: #fff; border-color: rgba(255, 255, 255, .55); }
    .btn--wa:hover:not(:disabled) { background: #22a06f; }
    .btn:disabled { opacity: .55; cursor: not-allowed; }
    .hint { flex-basis: 100%; margin: 4px 0 0; font-size: .72rem; color: rgba(255, 255, 255, .75); }
    .hint code { padding: 1px 4px; border-radius: 4px; background: rgba(255, 255, 255, .12); }
    @media (max-width: 900px) {
      .cta__art { width: 100%; opacity: .35; -webkit-mask-image: linear-gradient(180deg, #000 20%, transparent 90%); mask-image: linear-gradient(180deg, #000 20%, transparent 90%); }
      .cta__inner { grid-template-columns: 1fr; padding-block: 32px; }
      .cta__text, .cta__actions { grid-column: 1; max-width: none; }
    }
    @media (max-width: 420px) { .btn { flex: 1 1 100%; } }
  `,
})
export class BottomCtaComponent {
  protected readonly site = inject(SiteConfigService);
  protected readonly temple = HOME_IMAGES.ctaTemple;
  protected readonly tel = computed(() => this.site.telHref());
  protected readonly whatsapp = computed(() => this.site.whatsappHref('Hello Value Odisha, I would like help finding a property.'));
}
