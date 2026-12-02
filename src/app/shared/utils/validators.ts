import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Indian mobile number, optionally prefixed with +91 / 91 / 0. */
export const MOBILE_PATTERN = /^(?:(?:\+?91|0)[\s-]?)?[6-9]\d{9}$/;

export const mobileValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '').replace(/[\s-]/g, '');
  if (!value) return null;
  return MOBILE_PATTERN.test(value) ? null : { mobile: true };
};

export const httpsUrlValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  try {
    return new URL(value).protocol === 'https:' ? null : { url: true };
  } catch {
    return { url: true };
  }
};

export function rangeValidator(minKey: string, maxKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    if (!(group instanceof FormGroup)) return null;
    const min = group.get(minKey)?.value as number | null;
    const max = group.get(maxKey)?.value as number | null;
    if (min !== null && max !== null && min !== undefined && max !== undefined && min > max) {
      return { [`${minKey}Range`]: true };
    }
    return null;
  };
}

/** Normalises a mobile number to digits-only, keeping the last 10 digits. */
export function normalizeMobile(value: string): string {
  return value.replace(/\D/g, '').slice(-10);
}
