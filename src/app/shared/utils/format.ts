import { AREA_UNITS } from '../../core/models/constants';
import { AreaUnit } from '../../core/models/property.model';

export function pricePerSqFt(
  price: number | null | undefined,
  area: number | null | undefined,
  unit: AreaUnit | null | undefined,
): number | null {
  if (!price || !area || !unit || price <= 0 || area <= 0) return null;
  const factor = AREA_UNITS.find((u) => u.value === unit)?.sqFt;
  if (!factor) return null;
  return price / (area * factor);
}

export function areaUnitLabel(unit: AreaUnit | null | undefined): string {
  return AREA_UNITS.find((u) => u.value === unit)?.label.toLowerCase() ?? '';
}

export function formatInr(value: number | null | undefined, compact = true): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (compact && Math.abs(value) >= 1e7) return `₹${trim(value / 1e7)} Cr`;
  if (compact && Math.abs(value) >= 1e5) return `₹${trim(value / 1e5)} Lakh`;
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)}`;
}

function trim(n: number): string {
  return n.toFixed(2).replace(/\.?0+$/, '');
}

/** "₹7.20 Lakh", "₹65 Lakh", "₹1.25 Crore": whole values drop decimals, others keep two. */
export function formatPriceLabel(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const unit = (n: number, name: string) => `₹${Number.isInteger(n) ? n : n.toFixed(2)} ${name}`;
  if (Math.abs(value) >= 1e7) return unit(value / 1e7, 'Crore');
  if (Math.abs(value) >= 1e5) return unit(value / 1e5, 'Lakh');
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)}`;
}

export function humanize(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function splitList(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function joinList(values: string[] | null | undefined): string {
  return (values ?? []).join(', ');
}
