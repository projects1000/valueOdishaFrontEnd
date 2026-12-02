import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ContactService } from '../../../core/services/contact.service';
import { extractError } from '../../../core/services/error.util';
import { MATERIAL } from '../../../shared/material';
import { mobileValidator, normalizeMobile } from '../../../shared/utils/validators';

@Component({
  selector: 'app-contact-form',
  imports: [ReactiveFormsModule, ...MATERIAL],
  template: `
    @if (done()) {
      <div class="success" role="status">
        <mat-icon>check_circle</mat-icon>
        <h3>Message sent</h3>
        <p>Thank you for contacting us. Our team will get back to you shortly.</p>
      </div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="contact-form">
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

        <mat-form-field>
          <mat-label>Email (optional)</mat-label>
          <input matInput formControlName="email" type="email" autocomplete="email" />
          @if (form.controls.email.hasError('email')) {
            <mat-error>Enter a valid email address</mat-error>
          }
        </mat-form-field>

        <mat-form-field>
          <mat-label>Your message</mat-label>
          <textarea matInput formControlName="message" rows="5" required></textarea>
          @if (form.controls.message.hasError('required')) {
            <mat-error>Please enter a message</mat-error>
          } @else if (form.controls.message.hasError('minlength')) {
            <mat-error>Message must be at least 5 characters</mat-error>
          } @else if (form.controls.message.hasError('maxlength')) {
            <mat-error>Please keep your message under 2000 characters</mat-error>
          }
        </mat-form-field>

        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button mat-flat-button type="submit" [disabled]="busy()">
          {{ busy() ? 'Sending…' : 'Send message' }}
        </button>
      </form>
    }
  `,
  styles: `
    .contact-form { display: grid; gap: 4px; }
    .success { text-align: center; padding: 20px 10px; }
    .success mat-icon { width: 48px; height: 48px; font-size: 48px; color: var(--green-700); }
  `,
})
export class ContactFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(ContactService);

  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    mobile: ['', [Validators.required, mobileValidator]],
    email: ['', [Validators.email, Validators.maxLength(254)]],
    message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    this.service
      .submit({
        name: values.name.trim(),
        mobile: normalizeMobile(values.mobile),
        email: values.email.trim() || null,
        message: values.message.trim(),
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.done.set(true);
        },
        error: (e: unknown) => {
          this.busy.set(false);
          this.error.set(extractError(e, 'We could not send your message. Please try again.'));
        },
      });
  }
}
