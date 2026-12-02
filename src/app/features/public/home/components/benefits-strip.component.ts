import { Component, inject } from '@angular/core';
import { IconComponent } from '../../../../shared/components/icon.component';
import { HomeContentService } from '../home-content.service';

@Component({
  selector: 'app-benefits-strip',
  imports: [IconComponent],
  template: `
    <section class="strip" aria-label="Why choose Value Odisha">
      <ul class="container list">
        @for (b of benefits; track b.title) {
          <li>
            <span class="icon"><app-icon [name]="b.icon" [size]="34" [stroke]="1.5" /></span>
            <h3>{{ b.title }}</h3>
            <p>{{ b.text }}</p>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .strip { background: #fff; border-block: 1px solid var(--line); }
    .list { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0 auto; padding: 0; list-style: none; }
    li { display: grid; justify-items: center; align-content: start; gap: 4px; padding: 22px 18px; text-align: center; }
    li + li { border-left: 1px solid var(--line); }
    .icon { color: var(--green-800); margin-bottom: 4px; }
    h3 { margin: 0; font: 700 .95rem 'Manrope', sans-serif; color: var(--green-900); }
    p { margin: 0; max-width: 220px; font-size: .8rem; line-height: 1.45; color: var(--muted); }
    @media (max-width: 900px) { .list { grid-template-columns: 1fr 1fr; } li + li { border-left: 0; } li:nth-child(even) { border-left: 1px solid var(--line); } li:nth-child(n + 3) { border-top: 1px solid var(--line); } }
    @media (max-width: 480px) { .list { grid-template-columns: 1fr; } li:nth-child(even) { border-left: 0; } li + li { border-top: 1px solid var(--line); } }
  `,
})
export class BenefitsStripComponent {
  protected readonly benefits = inject(HomeContentService).benefits;
}
