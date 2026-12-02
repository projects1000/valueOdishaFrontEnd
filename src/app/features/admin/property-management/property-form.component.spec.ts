import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { PropertyFormComponent } from './property-form.component';

/** Test-only view of the component's protected members. */
interface FormCmp {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any;
  save(mode: 'draft' | 'update' | 'publish'): void;
  ppsf(): number | null;
}

describe('PropertyFormComponent', () => {
  let http: HttpTestingController;

  const setup = () => {
    TestBed.configureTestingModule({
      imports: [PropertyFormComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PropertyFormComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === `${environment.apiUrl}/admin/builders`).flush({ content: [] });
    const cmp = fixture.componentInstance as unknown as FormCmp;
    return { fixture, cmp };
  };

  it('saves a draft with only a title', () => {
    const { cmp } = setup();
    cmp.form.controls.basic.controls.title.setValue('Draft plot');
    cmp.form.controls.basic.controls.subtype.setValue('RESIDENTIAL_PLOT');
    cmp.save('draft');
    const req = http.expectOne(`${environment.apiUrl}/admin/properties`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.title).toBe('Draft plot');
    expect(req.request.body.apartment).toBeNull();
    req.flush({ id: 'VO-9', title: 'Draft plot' });
  });

  it('blocks publishing until price, location and a cover image exist', () => {
    const { cmp } = setup();
    cmp.form.controls.basic.controls.title.setValue('Plot');
    cmp.form.controls.basic.controls.subtype.setValue('RESIDENTIAL_PLOT');
    cmp.save('publish');
    http.expectNone(`${environment.apiUrl}/admin/properties`);
    expect(cmp.form.controls.pricing.controls.price.hasError('required')).toBeTrue();
    expect(cmp.form.controls.location.controls.district.hasError('required')).toBeTrue();
  });

  it('calculates price per sq ft from price, area and unit', () => {
    const { cmp } = setup();
    cmp.form.controls.pricing.patchValue({ price: 2_000_000, area: 2000, areaUnit: 'SQ_FT' });
    expect(cmp.ppsf()).toBe(1000);
  });

  it('only submits the details group for the chosen category', () => {
    const { cmp } = setup();
    cmp.form.controls.basic.controls.title.setValue('Flat');
    cmp.form.controls.basic.controls.category.setValue('APARTMENT');
    cmp.form.controls.apartment.patchValue({ bhk: 3 });
    cmp.save('draft');
    const body = http.expectOne(`${environment.apiUrl}/admin/properties`).request.body;
    expect(body.apartment.bhk).toBe(3);
    expect(body.plot).toBeNull();
    expect(cmp.form.controls.plot.disabled).toBeTrue();
  });
});
