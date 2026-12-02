import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon.component';
import { HomeContentService } from '../home-content.service';
import { FeaturedResult } from '../home.models';
import { CompactPropertyCardComponent } from './compact-property-card.component';

@Component({
  selector: 'app-featured-properties',
  imports: [RouterLink, IconComponent, CompactPropertyCardComponent],
  template: `
    <section class="featured" aria-labelledby="featured-title">
      <div class="container">
        <header class="head">
          <div class="head__text">
            <p class="eyebrow">Featured Properties</p>
            <h2 id="featured-title">Handpicked Properties for You</h2>
            <p class="sub">Explore our latest and most popular listings.</p>
          </div>
          <a class="all" routerLink="/properties">View All Properties <app-icon name="arrow-right" [size]="16" /></a>
        </header>

        @if (result(); as r) {
          <ul class="grid">
            @for (p of r.items; track p.id) {
              <li><app-compact-property-card [property]="p" /></li>
            }
          </ul>
          @if (r.isSample) {
            <p class="note" role="note">Illustrative sample listings shown for display only. They are not actual availability and have not been verified.</p>
          }
        } @else {
          <ul class="grid" aria-busy="true" aria-label="Loading properties">
            @for (n of skeleton; track n) { <li class="skeleton"></li> }
          </ul>
        }
      </div>
    </section>
  `,
  styles: `
    .featured { padding-block: 44px 52px; background: var(--canvas); }
    .head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: end; gap: var(--space-4); margin-bottom: var(--space-5); }
    .head__text { grid-column: 2; text-align: center; }
    .eyebrow { margin: 0 0 6px; color: #b5892f; font-size: .72rem; letter-spacing: .2em; font-weight: 700; text-transform: uppercase; }
    h2 { margin: 0; font: 800 clamp(1.5rem, 3vw, 1.9rem) 'Manrope', sans-serif; color: var(--green-950); }
    .sub { margin: 6px 0 0; font-size: .9rem; color: var(--muted); }
    .all { grid-column: 3; justify-self: end; display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 1.5px solid #1d6b4f; border-radius: var(--radius-pill); color: #1d6b4f; font-size: .84rem; font-weight: 700; white-space: nowrap; transition: background .15s, color .15s; }
    .all:hover { background: #1d6b4f; color: #fff; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
    .skeleton { min-height: 330px; border-radius: var(--radius-md); background: linear-gradient(90deg, #e9efe9, #f4f7f4, #e9efe9); background-size: 200% 100%; animation: shimmer 1.4s linear infinite; }
    .note { margin: var(--space-4) 0 0; text-align: center; font-size: .78rem; color: var(--muted); }
    @keyframes shimmer { to { background-position: -200% 0; } }
    @media (max-width: 1100px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 760px) {
      .head { grid-template-columns: 1fr; justify-items: center; }
      .head__text, .all { grid-column: 1; justify-self: center; }
    }
    @media (max-width: 560px) { .grid { grid-template-columns: 1fr; } .featured { padding-block: 32px 40px; } }
  `,
})
export class FeaturedPropertiesComponent {
  protected readonly result = signal<FeaturedResult | null>(null);
  protected readonly skeleton = [1, 2, 3, 4];

  constructor() {
    inject(HomeContentService)
      .featured()
      .subscribe((r) => this.result.set(r));
  }
}
