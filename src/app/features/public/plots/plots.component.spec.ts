import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PlotsComponent } from './plots.component';

describe('PlotsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'plots', component: PlotsComponent },
          { path: 'properties', component: PlotsComponent },
        ]),
      ],
    });
  });

  it('shows the four plot type cards', async () => {
    const harness = await RouterTestingHarness.create('/plots');
    const titles = Array.from((harness.routeNativeElement as HTMLElement).querySelectorAll('.card strong')).map((e) => e.textContent?.trim());
    expect(titles).toEqual(['Investment Plots', 'Residential Plots', 'Sharing Plots', 'Farm House']);
  });

  it('links each card to the filtered listing', async () => {
    const harness = await RouterTestingHarness.create('/plots');
    const hrefs = Array.from((harness.routeNativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a.card')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/properties?category=PLOT&subtype=INVESTMENT_PLOT',
      '/properties?category=PLOT&subtype=RESIDENTIAL_PLOT',
      '/properties?category=PLOT&subtype=SHARING_PLOT',
      '/properties?category=FARMHOUSE',
    ]);
  });

  it('navigates to the filtered listing when a card is clicked', async () => {
    const harness = await RouterTestingHarness.create('/plots');
    (harness.routeNativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.card')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Location).path()).toBe('/properties?category=PLOT&subtype=INVESTMENT_PLOT');
    expect(TestBed.inject(Router).url).toContain('INVESTMENT_PLOT');
  });
});
