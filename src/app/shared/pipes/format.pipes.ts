import { Pipe, PipeTransform } from '@angular/core';
import { AreaUnit } from '../../core/models/property.model';
import { areaUnitLabel, formatInr, humanize } from '../utils/format';

@Pipe({ name: 'inr' })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined, compact = true): string {
    return formatInr(value, compact);
  }
}

@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return humanize(value);
  }
}

@Pipe({ name: 'area' })
export class AreaPipe implements PipeTransform {
  transform(value: number | null | undefined, unit?: AreaUnit | null): string {
    if (value === null || value === undefined) return '—';
    return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)} ${areaUnitLabel(unit)}`.trim();
  }
}
