import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { EnquiryFormComponent } from './enquiry-form.component';

describe('EnquiryFormComponent', () => {
  let http: HttpTestingController;

  const setup = (propertyId: string | null = null) => {
    TestBed.configureTestingModule({
      imports: [EnquiryFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EnquiryFormComponent);
    fixture.componentRef.setInput('propertyId', propertyId);
    fixture.detectChanges();
    return fixture;
  };

  const fill = (root: HTMLElement, name: string, mobile: string) => {
    const set = (selector: string, value: string) => {
      const el = root.querySelector<HTMLInputElement>(selector)!;
      el.value = value;
      el.dispatchEvent(new Event('input'));
    };
    set('input[formControlName="name"]', name);
    set('input[formControlName="mobile"]', mobile);
  };

  it('does not submit when name and mobile are missing or invalid', () => {
    const fixture = setup();
    const el = fixture.nativeElement as HTMLElement;
    fill(el, '', '12345');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    http.expectNone(`${environment.apiUrl}/public/enquiries`);
    expect(el.textContent).toContain('Please enter your name');
  });

  it('submits only the minimum fields by default, with consent off', () => {
    const fixture = setup('P-100');
    const el = fixture.nativeElement as HTMLElement;
    fill(el, 'Ravi Kumar', '+91 98765 43210');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    const req = http.expectOne(`${environment.apiUrl}/public/enquiries`);
    expect(req.request.body).toEqual({
      name: 'Ravi Kumar',
      mobile: '9876543210',
      propertyId: 'P-100',
      preferredCategory: null,
      requirements: null,
      whatsappConsent: false,
    });
    req.flush(null);
    fixture.detectChanges();
    expect(el.textContent).toContain('Thank you');
  });

  it('shows an error message when the API fails', () => {
    const fixture = setup();
    const el = fixture.nativeElement as HTMLElement;
    fill(el, 'Ravi Kumar', '9876543210');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne(`${environment.apiUrl}/public/enquiries`).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('server');
  });
});
