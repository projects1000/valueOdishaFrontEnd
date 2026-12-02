import { Component } from '@angular/core';
import { HOME_IMAGES } from '../../../../core/config/home-images';
import { IconComponent } from '../../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image.component';
import { HeroSliderComponent } from './hero-slider.component';

@Component({
  selector: 'app-hero',
  imports: [IconComponent, SmartImageComponent, HeroSliderComponent],
  template: `
    <section class="hero" aria-labelledby="hero-title">
      <app-smart-image class="hero__bg" [src]="image.src" [priority]="true" />
      <div class="hero__shade" aria-hidden="true"></div>
      <div class="container hero__content">
        <div class="hero__text">
          <p class="eyebrow">Premium properties for a brighter tomorrow</p>
          <h1 id="hero-title">
            <span>Your Property.</span>
            <span class="gold">Your Value.</span>
          </h1>
          <p class="lead">Discover verified plots, apartments and duplexes at the best locations. Simple. Transparent. Reliable.</p>
          <ul class="trust">
            @for (t of trust; track t.label) {
              <li><app-icon [name]="t.icon" [size]="22" /><span>{{ t.label }}</span></li>
            }
          </ul>
        </div>
      </div>
      <app-hero-slider />
    </section>
  `,
  styles: `
    :host { display: block; }
    .hero { position: relative; isolation: isolate; min-height: 440px; display: flex; align-items: flex-start; width: min(1180px, calc(100% - 40px)); margin: 24px auto 0; border-radius: var(--radius-lg); box-shadow: var(--shadow-md); color: #fff; background: #103d32; overflow: hidden; }
    .hero__bg { position: absolute; inset: 0; z-index: -2; --img-position: 78% 38%; }
    .hero__shade { position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgba(9, 32, 26, .92) 0%, rgba(9, 32, 26, .78) 32%, rgba(9, 32, 26, .28) 58%, rgba(9, 32, 26, 0) 78%), linear-gradient(0deg, rgba(9, 32, 26, .45), rgba(9, 32, 26, 0) 40%); }
    .hero__content { width: 50%; max-width: 50%; box-sizing: border-box; margin: 0; padding: 46px 40px 56px; }
    .hero__text { width: 100%; }
    .eyebrow { margin: 0 0 14px; color: var(--gold-soft); font-size: .74rem; letter-spacing: .2em; font-weight: 700; text-transform: uppercase; }
    h1 { display: grid; margin: 0 0 14px; font: 800 clamp(2.4rem, 5.2vw, 3.7rem) / 1.04 'Manrope', sans-serif; letter-spacing: -.02em; }
    .gold { color: var(--gold); }
    .lead { max-width: 440px; margin: 0 0 24px; font-size: 1rem; line-height: 1.55; color: rgba(255, 255, 255, .9); }
    .trust { display: flex; flex-wrap: wrap; gap: 14px 28px; margin: 0; padding: 0; list-style: none; }
    .trust li { display: inline-flex; align-items: center; gap: 9px; font-size: .84rem; font-weight: 600; }
    .trust app-icon { color: var(--gold-soft); }
    @media (min-width: 901px) {
      .hero { min-height: 220px; }
      .hero__bg { --img-position: 78% 86%; }
      .hero__content { padding: 24px 40px 26px; }
      .eyebrow { margin-bottom: 8px; font-size: .68rem; }
      h1 { display: block; margin-bottom: 8px; font-size: clamp(1.7rem, 2.6vw, 2.1rem); line-height: 1.1; }
      .lead { margin-bottom: 12px; font-size: .88rem; line-height: 1.45; }
      .trust { gap: 8px 18px; }
      .trust li { gap: 6px; font-size: .78rem; }
    }
    @media (max-width: 900px) {
      .hero { min-height: 480px; flex-direction: column; align-items: stretch; }
      .hero__content { width: 100%; max-width: 100%; padding-bottom: 12px; }
      .hero__shade { background: linear-gradient(90deg, rgba(9, 32, 26, .9), rgba(9, 32, 26, .6) 70%, rgba(9, 32, 26, .35)); }
    }
    @media (max-width: 600px) {
      .hero { min-height: 0; width: calc(100% - 28px); margin-top: 16px; }
      .hero__content { padding: 28px 20px 12px; }
      .trust { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .lead { max-width: none; }
    }
  `,
})
export class HeroComponent {
  protected readonly image = HOME_IMAGES.hero;
  protected readonly trust = [
    { icon: 'shield-check', label: 'Verified Properties' },
    { icon: 'map-pin', label: 'Prime Locations' },
    { icon: 'file-check', label: 'Transparent Deals' },
    { icon: 'headset', label: 'Personal Assistance' },
  ];
}
