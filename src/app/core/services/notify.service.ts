import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { extractError } from './error.util';

@Injectable({ providedIn: 'root' })
export class NotifyService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.snackBar.open(message, 'Dismiss', { duration: 4000, panelClass: 'snack-success' });
  }

  info(message: string): void {
    this.snackBar.open(message, 'Dismiss', { duration: 5000 });
  }

  error(err: unknown, fallback?: string): void {
    const message = typeof err === 'string' ? err : extractError(err, fallback);
    this.snackBar.open(message, 'Dismiss', { duration: 7000, panelClass: 'snack-error' });
  }
}
