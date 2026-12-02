import { Component } from '@angular/core';
import { EnquiryFormComponent } from './enquiry-form.component';

@Component({
  selector: 'app-enquiry-page',
  imports: [EnquiryFormComponent],
  template: `
    <div class="container page narrow">
      <p class="eyebrow">Your requirements</p>
      <h1>Tell us what you are looking for</h1>
      <p class="muted">Only your name and mobile number are required. Add more detail if you would like better matches.</p>
      <div class="card" style="padding: 24px">
        <app-enquiry-form />
      </div>
    </div>
  `,
})
export class EnquiryComponent {}
