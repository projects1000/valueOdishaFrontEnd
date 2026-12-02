import { TestBed } from '@angular/core/testing';
import { Property } from '../../core/models/property.model';
import { PropertyDetailViewComponent } from './property-detail-view.component';

const base: Property = {
  id: 'VO-1',
  title: 'Green Valley Plot',
  category: 'PLOT',
  subtype: 'RESIDENTIAL_PLOT',
  district: 'Khordha',
  city: 'Bhubaneswar',
  locality: 'Patia',
  price: 2_500_000,
  area: 1200,
  areaUnit: 'SQ_FT',
  featured: false,
  documentationStatus: 'NOT_VERIFIED',
  publishStatus: 'PUBLISHED',
  amenities: ['Park'],
  images: [],
  plot: { roadWidthFt: 30, electricity: true },
  mapUrl: 'javascript:alert(1)',
};

function render(overrides: Partial<Property>): HTMLElement {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [PropertyDetailViewComponent] });
  const fixture = TestBed.createComponent(PropertyDetailViewComponent);
  fixture.componentRef.setInput('property', { ...base, ...overrides });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('PropertyDetailViewComponent', () => {
  it('does not claim documents are verified unless the data says so', () => {
    const text = render({ documentationStatus: 'NOT_VERIFIED' }).textContent ?? '';
    expect(text).toContain('Not verified');
    expect(text).not.toContain('has been marked as verified');
  });

  it('shows the verified message only for VERIFIED properties', () => {
    expect(render({ documentationStatus: 'VERIFIED' }).textContent).toContain('has been marked as verified');
  });

  it('shows category facts and the unique property ID', () => {
    const text = render({}).textContent ?? '';
    expect(text).toContain('VO-1');
    expect(text).toContain('30 ft');
    expect(text).toContain('Park');
  });

  it('never renders non-https map links', () => {
    expect(render({}).querySelector('a[href*="javascript"]')).toBeNull();
    expect(render({ mapUrl: 'https://maps.example.com/x' }).querySelector('a[href^="https://maps.example.com"]')).not.toBeNull();
  });
});
