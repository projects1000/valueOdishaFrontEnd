import { Component, input } from '@angular/core';
import { LabelPipe } from '../pipes/format.pipes';

@Component({
  selector: 'app-status-chip',
  imports: [LabelPipe],
  template: `<span class="status" [attr.data-status]="value()">{{ text() || (value() | label) }}</span>`,
})
export class StatusChipComponent {
  readonly value = input.required<string>();
  readonly text = input('');
}
