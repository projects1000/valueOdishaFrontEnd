import { Component, computed, input } from '@angular/core';

const ICONS: Record<string, string[]> = {
  'shield-check': ['M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3Z', 'm9 12 2 2 4-4'],
  'map-pin': ['M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z', 'M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'],
  'file-check': ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z', 'M14 3v5h5', 'm9 14 2 2 4-4'],
  headset: [
    'M4 14v-2a8 8 0 0 1 16 0v2',
    'M4 14h2.5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4Z',
    'M20 14h-2.5a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1H19a1 1 0 0 0 1-1v-4Z',
    'M20 18v1a3 3 0 0 1-3 3h-3',
  ],
  grid: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z'],
  whatsapp: [
    'M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.3A8.5 8.5 0 1 1 21 11.5Z',
    'M9.3 8.2c-.4.6-.4 1.6.5 3s2.2 2.5 3.6 3c.8.3 1.5.1 1.9-.5l.2-.6-1.8-.9-.8.6c-.8-.3-1.9-1.3-2.2-2.2l.6-.8-.9-1.8-.6.2Z',
  ],
  'arrow-right': ['M5 12h14', 'm13 6 6 6-6 6'],
  menu: ['M4 6h16M4 12h16M4 18h16'],
  pause: ['M8 5v14', 'M16 5v14'],
  play: ['M7 5l12 7-12 7z'],
  close: ['M6 6l12 12M18 6 6 18'],
  image: ['M4 5h16v14H4z', 'm4 16 4.5-4.5 3.5 3.5 3-3 5 5', 'M9 9.5a1 1 0 1 0 0 .01'],
};

/** Inline stroke icon set (no icon font needed). Decorative by default. */
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()" fill="none" stroke="currentColor"
      [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      @for (d of paths(); track d) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `:host { display: inline-flex; line-height: 0; flex: none; }`,
})
export class IconComponent {
  readonly name = input.required<keyof typeof ICONS | string>();
  readonly size = input(20);
  readonly stroke = input(1.7);
  protected readonly paths = computed(() => ICONS[this.name()] ?? []);
}
