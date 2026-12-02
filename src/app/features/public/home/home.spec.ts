import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { formatPriceLabel } from '../../../shared/utils/format';
import { HomeContentService } from './home-content.service';
import { HomeComponent } from './home.component';
import { FeaturedResult } from './home.models';

describe('formatPriceLabel', () => {
  it('matches the display format used on the homepage', () => {
    expect(formatPriceLabel(720000)).toBe('₹7.20 Lakh');
    expect(formatPriceLabel(6500000)).toBe('₹65 Lakh');
    expect(formatPriceLabel(12500000)).toBe('₹1.25 Crore');
    expect(formatPriceLabel(1440000)).toBe('₹14.40 Lakh');
    expect(formatPriceLabel(45000)).toBe('₹45,000');
  });
});

describe('HomeContentService', () => {
  let http: HttpTestingController;
  let service: HomeContentService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(HomeContentService);
  });

  afterEach(() => http.verify());

  const url = (r: { url: string }) => r.url === `${environment.apiUrl}/public/properties`;

  it('defines the three category cards with their destinations', () => {
    expect(service.categories.map((c) => c.title)).toEqual(['Plots', 'Apartments', 'Duplexes']);
    expect(service.categories[0].link).toEqual(['/plots']);
    expect(service.categories.slice(1).map((c) => c.queryParams['category'])).toEqual(['APARTMENT', 'DUPLEX']);
    expect(service.categories.slice(1).every((c) => c.link[0] === '/properties')).toBeTrue();
  });

  it('falls back to clearly flagged sample listings when the API is unavailable', () => {
    let result: FeaturedResult | undefined;
    service.featured().subscribe((r) => (result = r));
    http.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });
    expect(result?.isSample).toBeTrue();
    expect(result?.items.length).toBe(4);
    expect(result?.items.every((i) => i.isSample)).toBeTrue();
    expect(new Set(result?.items.map((i) => i.image.src)).size).toBe(4);
  });

  it('uses real featured listings from the API when present', () => {
    let result: FeaturedResult | undefined;
    service.featured().subscribe((r) => (result = r));
    http.expectOne(url).flush({
      content: [
        { id: 'VO-7', title: 'Corner Plot', category: 'PLOT', city: 'Cuttack', district: 'Cuttack', price: 1440000, area: 2400, areaUnit: 'SQ_FT', featured: true, documentationStatus: 'PENDING', publishStatus: 'PUBLISHED' },
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 4,
    });
    expect(result?.isSample).toBeFalse();
    expect(result?.items[0].priceLabel).toBe('₹14.40 Lakh');
    expect(result?.items[0].link).toEqual(['/properties', 'VO-7']);
    expect(result?.items[0].isSample).toBeFalse();
  });
});

describe('HomeComponent', () => {
  it('renders the hero copy, category cards and the sample-data disclaimer', () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === `${environment.apiUrl}/public/properties`).flush({ content: [] });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Your Property.');
    expect(text).toContain('Your Value.');
    expect(text).toContain('Explore Plots');
    expect(text).toContain('Explore Apartments');
    expect(text).toContain('Explore Duplexes');
    expect(text).toContain('Handpicked Properties for You');
    expect(text).toContain('not actual availability');
    expect(text).toContain('₹1.25 Crore');
  });
});
