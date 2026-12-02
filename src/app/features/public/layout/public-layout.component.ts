import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { FooterComponent } from './footer.component';
import { HeaderComponent } from './header.component';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main">Skip to main content</a>
    <app-header />
    <main id="main"><router-outlet /></main>
    <app-footer />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; }
  `,
})
export class PublicLayoutComponent {
  constructor() {
    inject(SiteConfigService).load();
  }
}
