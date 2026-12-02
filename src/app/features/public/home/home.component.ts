import { Component, inject } from '@angular/core';
import { BenefitsStripComponent } from './components/benefits-strip.component';
import { BottomCtaComponent } from './components/bottom-cta.component';
import { FeaturedPropertiesComponent } from './components/featured-properties.component';
import { HeroComponent } from './components/hero.component';
import { PropertyCategoryCardComponent } from './components/property-category-card.component';
import { HomeContentService } from './home-content.service';

@Component({
  selector: 'app-home',
  imports: [HeroComponent, PropertyCategoryCardComponent, BenefitsStripComponent, FeaturedPropertiesComponent, BottomCtaComponent],
  template: `
    <app-hero />
    <section class="categories" aria-labelledby="categories-title">
      <div class="container">
        <header class="categories__head">
          <p class="eyebrow">Explore Properties</p>
          <h2 id="categories-title">Find Your Perfect Property</h2>
          <p class="sub">Explore plots, apartments and duplexes to find the right property for your needs.</p>
        </header>
        <ul class="grid">
          @for (c of categories; track c.key) {
            <li><app-property-category-card [category]="c" /></li>
          }
        </ul>
      </div>
    </section>
    <app-benefits-strip />
    <app-featured-properties />
    <app-bottom-cta />
  `,
  styles: `
    .categories { padding-block: 24px 26px; }
    .categories__head { margin-bottom: var(--space-3); text-align: center; }
    .eyebrow { margin: 0 0 4px; color: #b5892f; font-size: .68rem; letter-spacing: .2em; font-weight: 700; text-transform: uppercase; }
    h2 { margin: 0; font: 800 clamp(1.3rem, 2.4vw, 1.6rem) 'Manrope', sans-serif; color: var(--green-950); }
    .sub { max-width: 560px; margin: 4px auto 0; font-size: .85rem; line-height: 1.4; color: var(--muted); }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); max-width: 1000px; margin: 0 auto; padding: 0; list-style: none; }
    @media (max-width: 1000px) { .grid { gap: var(--space-3); } }
    @media (max-width: 700px) { .categories { padding-block: 20px 22px; } .grid { grid-template-columns: 1fr; gap: var(--space-3); } }
  `,
})
export class HomeComponent {
  protected readonly categories = inject(HomeContentService).categories;
}
