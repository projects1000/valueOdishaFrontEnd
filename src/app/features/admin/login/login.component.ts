import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { extractError } from '../../../core/services/error.util';
import { MATERIAL } from '../../../shared/material';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, ...MATERIAL],
  template: `
    <main class="login">
      <form class="card login__card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <p class="eyebrow">Value Odisha</p>
        <h1>Staff sign in</h1>
        @if (expired()) {
          <p class="alert" role="alert">Your session has expired. Please sign in again.</p>
        }
        <mat-form-field>
          <mat-label>Username</mat-label>
          <input matInput formControlName="username" autocomplete="username" required />
          @if (form.controls.username.hasError('required')) { <mat-error>Username is required</mat-error> }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Password</mat-label>
          <input matInput [type]="show() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" required />
          <button matSuffix mat-icon-button type="button" [attr.aria-label]="show() ? 'Hide password' : 'Show password'" (click)="show.set(!show())">
            <mat-icon>{{ show() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          @if (form.controls.password.hasError('required')) { <mat-error>Password is required</mat-error> }
        </mat-form-field>
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button mat-flat-button type="submit" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </main>
  `,
  styles: `
    .login { display: grid; place-items: center; min-height: 100vh; padding: 20px; background: var(--canvas); }
    .login__card { display: grid; gap: 4px; width: min(420px, 100%); padding: 28px; }
    .login__card h1 { margin: 0 0 12px; }
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly expired = signal(this.route.snapshot.queryParamMap.get('reason') === 'expired');

  protected readonly form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  constructor() {
    if (this.auth.isAuthenticated()) void this.router.navigateByUrl('/admin/dashboard');
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const raw = this.route.snapshot.queryParamMap.get('returnUrl');
        // Only follow in-app admin URLs to avoid open redirects.
        const target = raw && raw.startsWith('/admin') && !raw.startsWith('//') ? raw : '/admin/dashboard';
        void this.router.navigateByUrl(target);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        const status = (e as { status?: number }).status;
        this.error.set(status === 401 || status === 403 ? 'Incorrect username or password.' : extractError(e, 'Sign in failed.'));
      },
    });
  }
}
