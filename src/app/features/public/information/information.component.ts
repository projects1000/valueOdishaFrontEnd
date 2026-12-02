import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { MATERIAL } from '../../../shared/material';
import { ContactFormComponent } from './contact-form.component';
import { INFO_PAGES, InfoPage } from './information.content';

@Component({
  selector: 'app-information',
  imports: [ContactFormComponent, ...MATERIAL],
  template: `
    @if (page(); as p) {
      <div class="container page narrow">
        <p class="eyebrow">Value Odisha</p>
        <h1>{{ p.title }}</h1>
        <p class="muted lead">{{ p.lead }}</p>
        @for (s of p.sections; track s.heading) {
          <section>
            <h2>{{ s.heading }}</h2>
            <p>{{ s.body }}</p>
          </section>
        }
        @if (p.showContact) {
          <div class="contact-grid">
            <div class="card box">
              <h2>Get in touch</h2>
              @if (site.config().phone) { <p><mat-icon inline>call</mat-icon> <a [href]="site.telHref()">{{ site.config().phone }}</a></p> }
              @if (site.config().email) { <p><mat-icon inline>mail</mat-icon> <a [href]="'mailto:' + site.config().email">{{ site.config().email }}</a></p> }
              @if (site.config().address) { <p><mat-icon inline>place</mat-icon> {{ site.config().address }}</p> }
              @if (site.whatsappHref('Hello Value Odisha'); as wa) {
                <a mat-stroked-button [href]="wa" target="_blank" rel="noopener noreferrer"><mat-icon>chat</mat-icon> WhatsApp</a>
              }
              @if (!site.config().phone && !site.config().email && !site.config().address) {
                <p class="muted">Contact details will appear here once configured. Please use the enquiry form.</p>
              }
            </div>
            <div class="card box"><h2>Send a message</h2><app-contact-form /></div>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .lead { font-size: 1.1rem; }
    section { margin-top: 24px; }
    section h2 { margin-bottom: 6px; }
    .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin-top: 24px; }
    .box { padding: 22px; }
    .box h2 { margin-top: 0; }
  `,
})
export class InformationComponent {
  protected readonly site = inject(SiteConfigService);
  protected readonly page = toSignal<InfoPage | undefined>(
    inject(ActivatedRoute).data.pipe(map((d) => INFO_PAGES[d['page'] as string])),
  );
}
