import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { IconComponent } from '../../../shared/components/icon.component';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, IconComponent],
  template: `
    <footer class="footer">
      <div class="container footer__top">
        <div class="footer__brand">
          <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
            <rect width="40" height="40" rx="10" fill="#164b3d" />
            <path d="M8 21 20 10l12 11" fill="none" stroke="#e8c36a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M13 21v9h14v-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" />
          </svg>
          <div><strong>Value Odisha</strong><small>Your Property. Your Value.</small></div>
        </div>
        <nav class="footer__links" aria-label="Footer">
          <a routerLink="/">Home</a>
          <a routerLink="/plots">Plots</a>
          <a routerLink="/properties" [queryParams]="{ category: 'APARTMENT' }">Apartments</a>
          <a routerLink="/properties" [queryParams]="{ category: 'DUPLEX' }">Duplexes</a>
          <a routerLink="/about">About</a>
          <a routerLink="/contact">Contact</a>
        </nav>
      </div>
      <div class="container footer__bottom">
        <p>© {{ year }} Value Odisha. All rights reserved.</p>
        <a class="site" [href]="siteUrl" target="_blank" rel="noopener noreferrer">{{ siteLabel }} <app-icon name="arrow-right" [size]="14" /></a>
        <nav class="legal" aria-label="Legal">
          <a routerLink="/privacy">Privacy Policy</a>
          <a routerLink="/terms">Terms and Conditions</a>
        </nav>
      </div>
    </footer>
  `,
  styles: `
    .footer { background: #fff; border-top: 1px solid var(--line); color: #3d5148; }
    .footer__top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-4) var(--space-6); padding-block: var(--space-5) var(--space-4); }
    .footer__brand { display: flex; align-items: center; gap: 10px; }
    .footer__brand div { display: grid; line-height: 1.15; }
    .footer__brand strong { font: 800 1.1rem 'Manrope', sans-serif; color: var(--green-900); }
    .footer__brand small { font-size: .7rem; color: var(--muted); }
    .footer__links { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); font-size: .9rem; font-weight: 600; }
    .footer a:hover { color: var(--green-700); text-decoration: underline; }
    .footer__bottom { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-5); padding-block: var(--space-4); border-top: 1px solid var(--line); font-size: .82rem; color: var(--muted); }
    .footer__bottom p { margin: 0; }
    .site { display: inline-flex; align-items: center; gap: 4px; color: var(--green-800); font-weight: 600; }
    .legal { display: flex; gap: var(--space-5); }
  `,
})
export class FooterComponent {
  protected readonly year = new Date().getFullYear();
  protected readonly siteUrl = environment.siteUrl;
  protected readonly siteLabel = environment.siteUrl.replace(/^https?:\/\//, '');
}
