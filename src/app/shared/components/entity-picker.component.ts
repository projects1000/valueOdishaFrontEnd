import { Component, forwardRef, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Observable, Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

export interface PickerOption {
  id: string;
  label: string;
}

/** Remote-search autocomplete whose form value is the selected `PickerOption` (or null). */
@Component({
  selector: 'app-entity-picker',
  imports: [ReactiveFormsModule, MatAutocompleteModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EntityPickerComponent), multi: true }],
  template: `
    <mat-form-field class="full">
      <mat-label>{{ label() }}</mat-label>
      <input
        matInput
        [formControl]="search"
        [matAutocomplete]="auto"
        [required]="required()"
        autocomplete="off"
        (focus)="query$.next(textValue())"
        (blur)="onTouched()"
      />
      @if (selected) {
        <button matSuffix mat-icon-button type="button" aria-label="Clear selection" (click)="clear()">
          <mat-icon>close</mat-icon>
        </button>
      }
      <mat-autocomplete #auto="matAutocomplete" [displayWith]="display" (optionSelected)="select($event.option.value)">
        @for (o of options(); track o.id) {
          <mat-option [value]="o">{{ o.label }}</mat-option>
        } @empty {
          <mat-option disabled>No matches</mat-option>
        }
      </mat-autocomplete>
      <mat-hint>Type to search, then choose from the list</mat-hint>
    </mat-form-field>
  `,
})
export class EntityPickerComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly required = input(false);
  readonly fetch = input.required<(query: string) => Observable<PickerOption[]>>();

  protected readonly search = new FormControl<string | PickerOption>('', { nonNullable: true });
  protected readonly options = signal<PickerOption[]>([]);
  protected readonly query$ = new Subject<string>();
  protected selected: PickerOption | null = null;

  private onChange: (v: PickerOption | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    this.search.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => {
      if (typeof v !== 'string') return;
      if (this.selected) {
        this.selected = null;
        this.onChange(null);
      }
      this.query$.next(v);
    });
    this.query$
      .pipe(
        debounceTime(200),
        switchMap((q) => this.fetch()(q).pipe(catchError(() => of([] as PickerOption[])))),
        takeUntilDestroyed(),
      )
      .subscribe((o) => this.options.set(o));
  }

  protected display = (o: PickerOption | string | null): string => (typeof o === 'string' ? o : (o?.label ?? ''));

  protected textValue(): string {
    const v = this.search.value;
    return typeof v === 'string' ? v : '';
  }

  protected select(option: PickerOption): void {
    this.selected = option;
    this.onChange(option);
  }

  protected clear(): void {
    this.selected = null;
    this.search.setValue('');
    this.onChange(null);
  }

  writeValue(value: PickerOption | null): void {
    this.selected = value;
    this.search.setValue(value ?? '', { emitEvent: false });
  }

  registerOnChange(fn: (v: PickerOption | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    if (disabled) this.search.disable({ emitEvent: false });
    else this.search.enable({ emitEvent: false });
  }
}
