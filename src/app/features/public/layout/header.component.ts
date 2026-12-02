import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { IconComponent } from '../../../shared/components/icon.component';

const EXACT = { paths: 'exact', queryParams: 'exact', fragment: 'ignored', matrixParams: 'ignored' } as const;
const SUBSET = { paths: 'subset', queryParams: 'subset', fragment: 'ignored', matrixParams: 'ignored' } as const;

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    <header class="site-header">
      <div class="container bar">
        <a routerLink="/" class="brand" aria-label="Value Odisha – home" (click)="open.set(false)">
          <svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="10" fill="#164b3d" />
            <path d="M8 21 20 10l12 11" fill="none" stroke="#e8c36a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M13 21v9h14v-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" />
            <path d="m16.5 25.5 2.4 2.4 4.8-5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="brand__text"><strong>Value Odisha</strong><small>Your Property. Your Value.</small></span>
        </a>

        <nav id="primary-nav" class="nav" [class.open]="open()" aria-label="Main">
          @for (item of items; track item.label) {
            <a [routerLink]="item.link" [queryParams]="item.query" routerLinkActive="active"
              [routerLinkActiveOptions]="item.match" #rla="routerLinkActive" [attr.aria-current]="rla.isActive ? 'page' : null"
              (click)="open.set(false)">{{ item.label }}</a>
          }
        </nav>

        @if (whatsapp(); as href) {
          <a class="wa" [href]="href" target="_blank" rel="noopener noreferrer"><app-icon name="whatsapp" [size]="18" /><span>WhatsApp Us</span></a>
        } @else {
          <a class="wa" routerLink="/contact"><app-icon name="whatsapp" [size]="18" /><span>WhatsApp Us</span></a>
        }

        <button type="button" class="toggle" [attr.aria-expanded]="open()" aria-controls="primary-nav"
          [attr.aria-label]="open() ? 'Close menu' : 'Open menu'" (click)="open.set(!open())">
          <app-icon [name]="open() ? 'close' : 'menu'" [size]="24" />
        </button>
      </div>
    </header>
  `,
  styles: `
    .site-header { position: sticky; top: 0; z-index: 50; background: #fff; border-bottom: 1px solid var(--line); box-shadow: var(--shadow-sm); }
    .bar { display: flex; align-items: center; gap: var(--space-5); height: var(--header-height); }
    .brand { display: flex; align-items: center; gap: 10px; flex: none; }
    .brand__mark { width: 38px; height: 38px; }
    .brand__text { display: grid; line-height: 1.1; }
    .brand strong { font: 800 1.2rem 'Manrope', sans-serif; color: var(--green-900); letter-spacing: -.01em; }
    .brand small { margin-top: 2px; font-size: .66rem; color: var(--muted); letter-spacing: .02em; }
    .nav { display: flex; align-items: stretch; justify-content: center; gap: var(--space-5); flex: 1; height: 100%; }
    .nav a { position: relative; display: inline-flex; align-items: center; padding: 0 4px; font-size: .92rem; font-weight: 600; color: #33463e; }
    .nav a:hover { color: var(--green-800); }
    .nav a.active { color: var(--green-900); }
    .nav a.active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; border-radius: 3px 3px 0 0; background: var(--green-800); }
    .wa { display: inline-flex; align-items: center; gap: 8px; flex: none; min-height: 40px; padding: 0 18px; border-radius: var(--radius-pill); background: #1d6b4f; color: #fff; font-size: .88rem; font-weight: 700; transition: background .15s; }
    .wa:hover { background: var(--green-900); }
    .toggle { display: none; align-items: center; justify-content: center; width: 44px; height: 44px; margin-right: -8px; border: 0; background: none; color: var(--green-900); cursor: pointer; }
    @media (max-width: 900px) {
      .bar { gap: var(--space-3); }
      .brand { margin-right: auto; }
      .toggle { display: inline-flex; }
      .nav { display: none; position: absolute; top: var(--header-height); left: 0; right: 0; flex-direction: column; gap: 0; height: auto; padding: 8px 20px 16px; background: #fff; border-bottom: 1px solid var(--line); box-shadow: var(--shadow-md); }
      .nav.open { display: flex; }
      .nav a { min-height: 48px; border-bottom: 1px solid var(--line); }
      .nav a.active::after { left: 0; right: auto; width: 28px; bottom: 6px; height: 3px; border-radius: 3px; }
    }
    @media (max-width: 420px) { .wa span { display: none; } .wa { width: 44px; padding: 0; justify-content: center; } .brand small { display: none; } }
  `,
})
export class HeaderComponent {
  private readonly site = inject(SiteConfigService);
  protected readonly open = signal(false);

  protected readonly items = [
    { label: 'Home', link: '/', query: undefined, match: EXACT },
    { label: 'Plots', link: '/plots', query: undefined, match: SUBSET },
    { label: 'Apartments', link: '/properties', query: { category: 'APARTMENT' }, match: SUBSET },
    { label: 'Duplexes', link: '/properties', query: { category: 'DUPLEX' }, match: SUBSET },
    { label: 'About', link: '/about', query: undefined, match: SUBSET },
    { label: 'Contact', link: '/contact', query: undefined, match: SUBSET },
  ];

  protected readonly whatsapp = computed(() =>
    this.site.whatsappHref('Hello Value Odisha, I would like some help finding a property.'),
  );
}
