import { Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { AREA_UNITS, CATEGORY_OPTIONS, PURPOSES } from '../../../core/models/constants';
import { MATERIAL } from '../../../shared/material';
import { RequirementFormGroup } from './requirement-form';

@Component({
  selector: 'app-requirement-fields',
  imports: [ReactiveFormsModule, ...MATERIAL],
  template: `
    <div class="form-grid" [formGroup]="group()">
      <mat-form-field>
        <mat-label>Preferred category</mat-label>
        <mat-select formControlName="category">
          @for (c of categories; track c.value) { <mat-option [value]="c.value">{{ c.label }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Purpose</mat-label>
        <mat-select formControlName="purpose">
          @for (p of purposes; track p.value) { <mat-option [value]="p.value">{{ p.label }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Minimum budget (₹)</mat-label>
        <input matInput type="number" min="0" formControlName="budgetMin" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Maximum budget (₹)</mat-label>
        <input matInput type="number" min="0" formControlName="budgetMax" />
      </mat-form-field>
      @if (group().hasError('budgetMinRange')) {
        <p class="form-error span-2" role="alert">Minimum budget cannot exceed maximum budget.</p>
      }
      <mat-form-field class="span-2">
        <mat-label>Preferred districts (comma separated)</mat-label>
        <input matInput formControlName="districts" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Preferred cities</mat-label>
        <input matInput formControlName="cities" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Preferred localities</mat-label>
        <input matInput formControlName="localities" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Minimum area</mat-label>
        <input matInput type="number" min="0" formControlName="areaMin" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Maximum area</mat-label>
        <input matInput type="number" min="0" formControlName="areaMax" />
      </mat-form-field>
      @if (group().hasError('areaMinRange')) {
        <p class="form-error span-2" role="alert">Minimum area cannot exceed maximum area.</p>
      }
      <mat-form-field>
        <mat-label>Area unit</mat-label>
        <mat-select formControlName="areaUnit">
          @for (u of units; track u.value) { <mat-option [value]="u.value">{{ u.label }}</mat-option> }
        </mat-select>
      </mat-form-field>
      @if (group().controls.category.value !== 'PLOT') {
        <mat-form-field>
          <mat-label>BHK / bedrooms</mat-label>
          <input matInput type="number" min="1" max="20" formControlName="bhk" />
          @if (group().controls.bhk.invalid) { <mat-error>Enter a number between 1 and 20</mat-error> }
        </mat-form-field>
      }
      <mat-form-field class="span-2">
        <mat-label>Other preferences</mat-label>
        <textarea matInput rows="2" formControlName="notes" maxlength="1000"></textarea>
      </mat-form-field>
    </div>
  `,
})
export class RequirementFieldsComponent {
  readonly group = input.required<RequirementFormGroup>();
  protected readonly categories = CATEGORY_OPTIONS;
  protected readonly purposes = PURPOSES;
  protected readonly units = AREA_UNITS;
}
