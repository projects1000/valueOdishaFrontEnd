import { FormControl, FormGroup } from '@angular/forms';
import { formatInr, humanize, joinList, pricePerSqFt, splitList } from './format';
import { dueState, fromLocalInput, toLocalInput, todayIso } from './date';
import { httpsUrlValidator, mobileValidator, normalizeMobile, rangeValidator } from './validators';

describe('format utils', () => {
  it('calculates price per sq ft across units', () => {
    expect(pricePerSqFt(1_000_000, 1000, 'SQ_FT')).toBe(1000);
    expect(pricePerSqFt(900_000, 100, 'SQ_YD')).toBe(1000);
    expect(pricePerSqFt(435_600, 1, 'DECIMAL')).toBe(1000);
  });

  it('returns null when price per sq ft cannot be computed', () => {
    expect(pricePerSqFt(null, 100, 'SQ_FT')).toBeNull();
    expect(pricePerSqFt(100, 0, 'SQ_FT')).toBeNull();
    expect(pricePerSqFt(100, 10, null)).toBeNull();
  });

  it('formats rupees compactly', () => {
    expect(formatInr(2_500_000)).toBe('₹25 Lakh');
    expect(formatInr(12_500_000)).toBe('₹1.25 Cr');
    expect(formatInr(45_000)).toBe('₹45,000');
    expect(formatInr(null)).toBe('—');
  });

  it('humanizes enum values and splits lists', () => {
    expect(humanize('RESIDENTIAL_PLOT')).toBe('Residential Plot');
    expect(splitList(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
    expect(joinList(['x', 'y'])).toBe('x, y');
  });
});

describe('date utils', () => {
  it('classifies due dates', () => {
    expect(dueState(null)).toBeNull();
    expect(dueState('2000-01-01')).toBe('overdue');
    expect(dueState(todayIso())).toBe('today');
    expect(dueState('2999-01-01')).toBe('upcoming');
  });

  it('round-trips local date-time input values', () => {
    const iso = fromLocalInput('2030-05-06T14:30');
    expect(toLocalInput(iso)).toBe('2030-05-06T14:30');
  });
});

describe('validators', () => {
  it('validates Indian mobile numbers', () => {
    const v = (value: string) => mobileValidator(new FormControl(value));
    expect(v('9876543210')).toBeNull();
    expect(v('+91 9876543210')).toBeNull();
    expect(v('')).toBeNull();
    expect(v('1234567890')).toEqual({ mobile: true });
    expect(v('98765')).toEqual({ mobile: true });
  });

  it('normalizes mobile numbers to ten digits', () => {
    expect(normalizeMobile('+91 98765-43210')).toBe('9876543210');
  });

  it('accepts only https map links', () => {
    const v = (value: string) => httpsUrlValidator(new FormControl(value));
    expect(v('https://maps.google.com/?q=1')).toBeNull();
    expect(v('http://example.com')).toEqual({ url: true });
    expect(v('javascript:alert(1)')).toEqual({ url: true });
    expect(v('not a url')).toEqual({ url: true });
  });

  it('flags inverted ranges', () => {
    const group = new FormGroup({ min: new FormControl(10), max: new FormControl(5) }, { validators: rangeValidator('min', 'max') });
    expect(group.hasError('minRange')).toBeTrue();
    group.controls.max.setValue(20);
    expect(group.hasError('minRange')).toBeFalse();
  });
});
