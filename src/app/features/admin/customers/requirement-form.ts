import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { AreaUnit, PropertyCategory } from '../../../core/models/property.model';
import { CustomerRequirement, Purpose, RequirementRequest } from '../../../core/models/crm.model';
import { joinList, splitList } from '../../../shared/utils/format';
import { rangeValidator } from '../../../shared/utils/validators';

export function buildRequirementGroup(fb: NonNullableFormBuilder) {
  return fb.group(
    {
      category: ['PLOT' as PropertyCategory, Validators.required],
      budgetMin: [null as number | null, Validators.min(0)],
      budgetMax: [null as number | null, Validators.min(0)],
      districts: [''],
      cities: [''],
      localities: [''],
      areaMin: [null as number | null, Validators.min(0)],
      areaMax: [null as number | null, Validators.min(0)],
      areaUnit: ['SQ_FT' as AreaUnit],
      bhk: [null as number | null, [Validators.min(1), Validators.max(20)]],
      purpose: ['OWN_USE' as Purpose],
      notes: ['', Validators.maxLength(1000)],
    },
    { validators: [rangeValidator('budgetMin', 'budgetMax'), rangeValidator('areaMin', 'areaMax')] },
  );
}

export type RequirementFormGroup = ReturnType<typeof buildRequirementGroup>;

export function toRequirementRequest(group: RequirementFormGroup): RequirementRequest {
  const v = group.getRawValue();
  const hasArea = v.areaMin !== null || v.areaMax !== null;
  return {
    category: v.category,
    budgetMin: v.budgetMin,
    budgetMax: v.budgetMax,
    districts: splitList(v.districts),
    cities: splitList(v.cities),
    localities: splitList(v.localities),
    areaMin: v.areaMin,
    areaMax: v.areaMax,
    areaUnit: hasArea ? v.areaUnit : null,
    bhk: v.category === 'PLOT' ? null : v.bhk,
    purpose: v.purpose,
    notes: v.notes.trim() || null,
  };
}

export function patchRequirement(group: RequirementFormGroup, r: CustomerRequirement): void {
  group.patchValue({
    category: r.category,
    budgetMin: r.budgetMin ?? null,
    budgetMax: r.budgetMax ?? null,
    districts: joinList(r.districts),
    cities: joinList(r.cities),
    localities: joinList(r.localities),
    areaMin: r.areaMin ?? null,
    areaMax: r.areaMax ?? null,
    areaUnit: r.areaUnit ?? 'SQ_FT',
    bhk: r.bhk ?? null,
    purpose: r.purpose,
    notes: r.notes ?? '',
  });
}
