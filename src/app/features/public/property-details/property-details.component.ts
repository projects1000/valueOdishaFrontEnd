import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Subject, catchError, forkJoin, map, merge, of, switchMap, tap } from 'rxjs';
import { Property, PropertySummary } from '../../../core/models/property.model';
import { extractError } from '../../../core/services/error.util';
import { PropertyService } from '../../../core/services/property.service';
import { SiteConfigService } from '../../../core/services/site-config.service';
import { PropertyDetailViewComponent } from '../../../shared/components/property-detail-view.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { MATERIAL } from '../../../shared/material';
import { EnquiryFormComponent } from '../enquiry/enquiry-form.component';
import { PropertyCardComponent } from '../properties/property-card.component';

@Component({
  selector: 'app-property-details',
  imports: [RouterLink, StateViewComponent, PropertyDetailViewComponent, EnquiryFormComponent, PropertyCardComponent, ...MATERIAL],
  template: `
    <div class="container page">
      <a routerLink="/properties" class="back"><mat-icon>arrow_back</mat-icon> Back to properties</a>
      <app-state-view [loading]="loading()" [error]="error()" [empty]="!property()" emptyTitle="Property not found"
        emptyMessage="This property may no longer be available." loadingText="Loading property…" (retry)="retry()">
        @if (property(); as p) {
          <div class="layout">
            <app-property-detail-view [property]="p" />
            <aside class="card side" aria-label="Contact and enquiry">
              <h2>Interested in this property?</h2>
              <div class="side__buttons">
                @if (site.telHref(); as tel) {
                  <a mat-flat-button [href]="tel"><mat-icon>call</mat-icon> Call now</a>
                }
                @if (whatsapp(); as wa) {
                  <a mat-stroked-button [href]="wa" target="_blank" rel="noopener noreferrer"><mat-icon>chat</mat-icon> WhatsApp enquiry</a>
                }
              </div>
              <h3>Send an enquiry</h3>
              <app-enquiry-form [propertyId]="p.id" [compact]="true" />
            </aside>
          </div>

          @if (similar().length) {
            <section class="similar">
              <h2>Similar properties</h2>
              <div class="grid-cards">
                @for (s of similar(); track s.id) {
                  <app-property-card [property]="s" />
                }
              </div>
            </section>
          }
        }
      </app-state-view>
    </div>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 4px; margin-bottom: 14px; color: var(--green-800); font-weight: 600; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 32px; align-items: start; }
    .side { position: sticky; top: 84px; padding: 20px; }
    .side h2 { margin: 0 0 12px; font-size: 1.15rem; }
    .side h3 { margin: 20px 0 8px; font-size: 1rem; }
    .side__buttons { display: grid; gap: 8px; }
    .similar { margin-top: 48px; }
    .grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } .side { position: static; } }
  `,
})
export class PropertyDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(PropertyService);
  private readonly title = inject(Title);
  protected readonly site = inject(SiteConfigService);

  protected readonly property = signal<Property | null>(null);
  protected readonly similar = signal<PropertySummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly reload$ = new Subject<void>();

  protected readonly whatsapp = computed(() => {
    const p = this.property();
    return p ? this.site.whatsappHref(`Hello Value Odisha, I am interested in "${p.title}" (ID: ${p.id}).`) : null;
  });

  constructor() {
    merge(this.route.paramMap, this.reload$.pipe(map(() => this.route.snapshot.paramMap)))
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
          this.property.set(null);
          this.similar.set([]);
        }),
        switchMap((pm) => {
          const id = pm.get('id') ?? '';
          return forkJoin({
            property: this.service.getPublic(id),
            similar: this.service.similar(id).pipe(catchError(() => of([] as PropertySummary[]))),
          }).pipe(
            map((r) => ({ ...r, error: null as string | null })),
            catchError((e: unknown) =>
              of({ property: null, similar: [] as PropertySummary[], error: extractError(e, 'We could not load this property.') }),
            ),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.loading.set(false);
        this.error.set(r.error);
        this.property.set(r.property);
        this.similar.set(r.similar);
        if (r.property) this.title.setTitle(`${r.property.title} | Value Odisha`);
      });
  }

  protected retry(): void {
    this.reload$.next();
  }
}
