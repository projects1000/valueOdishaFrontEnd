import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CATEGORY_OPTIONS } from '../../../core/models/constants';
import { PropertyCategory } from '../../../core/models/property.model';
import { EnquiryService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { MATERIAL } from '../../../shared/material';
import { mobileValidator, normalizeMobile } from '../../../shared/utils/validators';

@Component({
  selector: 'app-enquiry-form',
  imports: [ReactiveFormsModule, ...MATERIAL],
  template: `
    @if (done()) {
      <div class="success" role="status">
        <mat-icon>check_circle</mat-icon>
        <h3>Thank you!</h3>
        <p>We have received your enquiry and will contact you shortly.</p>
      </div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="enquiry-form">
        <mat-form-field>
          <mat-label>Your name</mat-label>
          <input matInput formControlName="name" autocomplete="name" required />
          @if (form.controls.name.hasError('required')) {
            <mat-error>Please enter your name</mat-error>
          } @else if (form.controls.name.hasError('minlength')) {
            <mat-error>Name must be at least 2 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field>
          <mat-label>Mobile number</mat-label>
          <input matInput formControlName="mobile" type="tel" inputmode="tel" autocomplete="tel" required />
          @if (form.controls.mobile.hasError('required')) {
            <mat-error>Please enter your mobile number</mat-error>
          } @else if (form.controls.mobile.hasError('mobile')) {
            <mat-error>Enter a valid 10-digit Indian mobile number</mat-error>
          }
        </mat-form-field>

        @if (!compact()) {
          <mat-form-field>
            <mat-label>Looking for (optional)</mat-label>
            <mat-select formControlName="preferredCategory">
              <mat-option value="">Not sure yet</mat-option>
              @for (c of categories; track c.value) {
                <mat-option [value]="c.value">{{ c.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }

        <mat-form-field>
          <mat-label>Your requirements (optional)</mat-label>
          <textarea matInput formControlName="requirements" rows="3" placeholder="Budget, preferred location, size…"></textarea>
          @if (form.controls.requirements.hasError('maxlength')) {
            <mat-error>Please keep this under 1000 characters</mat-error>
          }
        </mat-form-field>

        <mat-checkbox formControlName="whatsappConsent">
          Yes, send me matching property alerts on WhatsApp. I can opt out at any time.
        </mat-checkbox>

        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button mat-flat-button type="submit" [disabled]="busy()">{{ busy() ? 'Sending…' : 'Send enquiry' }}</button>
      </form>
    }
  `,
  styles: `
    .enquiry-form { display: grid; gap: 4px; }
    .success { text-align: center; padding: 20px 10px; }
    .success mat-icon { width: 48px; height: 48px; font-size: 48px; color: var(--green-700); }
  `,
})
export class EnquiryFormComponent {
  readonly propertyId = input<string | null>(null);
  readonly compact = input(false);
  readonly submitted = output<void>();

  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(EnquiryService);

  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    mobile: ['', [Validators.required, mobileValidator]],
    preferredCategory: ['' as PropertyCategory | ''],
    requirements: ['', Validators.maxLength(1000)],
    whatsappConsent: [false],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    this.service
      .submit({
        name: v.name.trim(),
        mobile: normalizeMobile(v.mobile),
        propertyId: this.propertyId(),
        preferredCategory: v.preferredCategory || null,
        requirements: v.requirements.trim() || null,
        whatsappConsent: v.whatsappConsent,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.done.set(true);
          this.submitted.emit();
        },
        error: (e: unknown) => {
          this.busy.set(false);
          this.error.set(extractError(e, 'We could not send your enquiry. Please try again.'));
        },
      });
  }
}
