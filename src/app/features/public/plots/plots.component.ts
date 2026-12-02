import { Component } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { HOME_IMAGES, ImageAsset } from '../../../core/config/home-images';
import { IconComponent } from '../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../shared/components/smart-image.component';

interface PlotType {
  title: string;
  description: string;
  image: ImageAsset;
  queryParams: Params;
}

/** The plot types shown on the Plots page. Subtype values must match the backend. */
export const PLOT_TYPES: PlotType[] = [
  {
    title: 'Investment Plots',
    description: 'Plots chosen for long-term growth potential.',
    image: HOME_IMAGES.plotTypes.investment,
    queryParams: { category: 'PLOT', subtype: 'INVESTMENT_PLOT' },
  },
  {
    title: 'Residential Plots',
    description: 'Build-ready plots for your future home.',
    image: HOME_IMAGES.plotTypes.residential,
    queryParams: { category: 'PLOT', subtype: 'RESIDENTIAL_PLOT' },
  },
  {
    title: 'Sharing Plots',
    description: 'Shared-ownership plot options.',
    image: HOME_IMAGES.plotTypes.sharing,
    queryParams: { category: 'PLOT', subtype: 'SHARING_PLOT' },
  },
  {
    title: 'Farm House',
    description: 'Farmhouses and farm land for a countryside retreat.',
    image: HOME_IMAGES.plotTypes.farmhouse,
    queryParams: { category: 'FARMHOUSE' },
  },
];

@Component({
  selector: 'app-plots',
  imports: [RouterLink, IconComponent, SmartImageComponent],
  template: `
    <section class="plots container" aria-labelledby="plots-title">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Plots</span>
      </nav>
      <header class="head">
        <p class="eyebrow">Plots</p>
        <h1 id="plots-title">Choose the Type of Plot</h1>
        <p class="sub">Pick a category to see the available listings.</p>
      </header>

      <ul class="grid">
        @for (t of types; track t.title) {
          <li>
            <a class="card" [routerLink]="['/properties']" [queryParams]="t.queryParams">
              <span class="media"><app-smart-image [src]="t.image.src" [alt]="t.image.alt" /></span>
              <span class="body">
                <span class="row">
                  <strong>{{ t.title }}</strong>
                  <span class="go" aria-hidden="true"><app-icon name="arrow-right" [size]="16" [stroke]="2.2" /></span>
                </span>
                <span class="desc">{{ t.description }}</span>
              </span>
            </a>
          </li>
        }
      </ul>

      <p class="all"><a routerLink="/properties" [queryParams]="{ category: 'PLOT' }">View all plots <app-icon name="arrow-right" [size]="16" /></a></p>
    </section>
  `,
  styles: `
    .plots { padding-block: 28px 56px; }
    .crumbs { display: flex; gap: 8px; margin-bottom: var(--space-5); font-size: .82rem; color: var(--muted); }
    .crumbs a { color: var(--green-800); font-weight: 600; }
    .crumbs a:hover { text-decoration: underline; }
    .head { margin-bottom: var(--space-5); text-align: center; }
    .eyebrow { margin: 0 0 6px; color: #b5892f; font-size: .72rem; letter-spacing: .2em; font-weight: 700; text-transform: uppercase; }
    h1 { margin: 0; font: 800 clamp(1.5rem, 3vw, 1.9rem) 'Manrope', sans-serif; color: var(--green-950); }
    .sub { margin: 8px 0 0; font-size: .92rem; color: var(--muted); }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
    .card { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); transition: box-shadow .15s, transform .15s; }
    .card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    .media { display: block; aspect-ratio: 16 / 10; background: var(--green-100); }
    .body { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px 14px; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    strong { font: 800 1rem 'Manrope', sans-serif; color: var(--green-900); }
    .go { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 30px; border-radius: 50%; background: #1d6b4f; color: #fff; transition: background .15s; }
    .card:hover .go { background: var(--green-900); }
    .desc { font-size: .8rem; line-height: 1.45; color: var(--muted); }
    .all { margin: var(--space-5) 0 0; text-align: center; }
    .all a { display: inline-flex; align-items: center; gap: 6px; color: #1d6b4f; font-weight: 700; font-size: .9rem; }
    .all a:hover { text-decoration: underline; }
    @media (max-width: 1000px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class PlotsComponent {
  protected readonly types = PLOT_TYPES;
}
