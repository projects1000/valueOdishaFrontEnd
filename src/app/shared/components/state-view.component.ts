import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-state-view',
  imports: [MatProgressSpinnerModule, MatButtonModule],
  template: `
    @if (loading()) {
      <div class="state" role="status" aria-live="polite">
        <mat-spinner diameter="36" />
        <p>{{ loadingText() }}</p>
      </div>
    } @else if (error()) {
      <div class="alert state" role="alert">
        <p>{{ error() }}</p>
        <button mat-stroked-button type="button" (click)="retry.emit()">Try again</button>
      </div>
    } @else if (empty()) {
      <div class="empty-state">
        <h3>{{ emptyTitle() }}</h3>
        <p>{{ emptyMessage() }}</p>
        <ng-content select="[empty-actions]" />
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .state { display: grid; justify-items: center; gap: 10px; padding: 36px 16px; text-align: center; }
    .state p { margin: 0; }
  `,
})
export class StateViewComponent {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly empty = input(false);
  readonly loadingText = input('Loading…');
  readonly emptyTitle = input('Nothing to show yet');
  readonly emptyMessage = input('Try changing your filters or check back later.');
  readonly retry = output<void>();
}
