import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image.component';
import { CategoryCard } from '../home.models';

@Component({
  selector: 'app-property-category-card',
  imports: [RouterLink, IconComponent, SmartImageComponent],
  template: `
    @let c = category();
    <article class="card">
      <a class="action" [routerLink]="c.link" [queryParams]="c.queryParams">{{ c.actionLabel }}</a>
      <div class="media"><app-smart-image [src]="c.image.src" [alt]="c.image.alt" /></div>
      <div class="body">
        <div class="head">
          <h2>{{ c.title }}</h2>
          <span class="go" aria-hidden="true"><app-icon name="arrow-right" [size]="16" [stroke]="2.2" /></span>
        </div>
        <p>{{ c.description }}</p>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .card { position: relative; display: flex; flex-direction: column; height: 100%; overflow: hidden; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); transition: box-shadow .15s, transform .15s; }
    .card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    .card:focus-within { outline: 3px solid #93c7a9; outline-offset: 2px; }
    .media { position: relative; aspect-ratio: 16 / 5; overflow: hidden; background: var(--green-100); }
    .media app-smart-image { position: absolute; inset: 0; }
    .body { flex: 1; padding: 8px 12px 10px; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h2 { margin: 0; font: 800 .98rem 'Manrope', sans-serif; color: var(--green-900); }
    .go { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 26px; height: 26px; border-radius: 50%; background: #1d6b4f; color: #fff; transition: background .15s, transform .15s; }
    .card:hover .go { background: var(--green-900); transform: translateX(2px); }
    p { margin: 3px 0 0; font-size: .76rem; line-height: 1.4; color: var(--muted); }
    /* Stretched link: the whole card is clickable while keeping a single link for keyboard and screen readers. */
    .action { display: block; padding: 7px 12px; text-align: center; background: var(--green-900); color: #fff; font-size: .8rem; font-weight: 700; transition: background .15s; }
    .action::after { content: ''; position: absolute; inset: 0; z-index: 2; }
    .card:hover .action { background: var(--green-800); }
    .action:focus-visible { outline: none; }
    @media (max-width: 700px) { .media { aspect-ratio: 16 / 5.5; } }
  `,
})
export class PropertyCategoryCardComponent {
  readonly category = input.required<CategoryCard>();
}
