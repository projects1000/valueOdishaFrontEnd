import { Component, input, signal } from '@angular/core';
import { IconComponent } from './icon.component';

/** Image that fills its container and degrades to a brand-coloured block if it fails to load. */
@Component({
  selector: 'app-smart-image',
  imports: [IconComponent],
  template: `
    @if (failed()) {
      <span class="fallback" role="img" [attr.aria-label]="alt() || null"><app-icon name="image" [size]="32" /></span>
    } @else {
      <img [src]="src()" [alt]="alt()" [attr.loading]="priority() ? 'eager' : 'lazy'" [attr.fetchpriority]="priority() ? 'high' : null"
        decoding="async" (error)="failed.set(true)" />
    }
  `,
  styles: `
    :host { display: block; position: relative; width: 100%; height: 100%; overflow: hidden; }
    img { width: 100%; height: 100%; object-fit: cover; object-position: var(--img-position, center); display: block; }
    .fallback { display: grid; place-items: center; width: 100%; height: 100%; background: linear-gradient(135deg, #1d5d4b, #103d32); color: rgba(255, 255, 255, .55); }
  `,
})
export class SmartImageComponent {
  readonly src = input.required<string>();
  readonly alt = input('');
  readonly priority = input(false);
  protected readonly failed = signal(false);
}
