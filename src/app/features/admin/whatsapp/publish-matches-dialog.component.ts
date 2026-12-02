import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { CustomerMatch, NotificationLog, NotificationMode } from '../../../core/models/crm.model';
import { extractError } from '../../../core/services/error.util';
import { MatchingService, SettingsService, WhatsappService } from '../../../core/services/matching.service';
import { NotifyService } from '../../../core/services/notify.service';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';

/**
 * Shown after a property is published. Lists matching customers from the backend,
 * respects opt-in/opt-out, and either reports automatic sending or lets staff approve manually.
 */
@Component({
  selector: 'app-publish-matches-dialog',
  imports: [RouterLink, StateViewComponent, StatusChipComponent, ...MATERIAL],
  template: `
    <h2 mat-dialog-title>Matching customers</h2>
    <mat-dialog-content>
      <p class="muted">{{ data.title }} ({{ data.propertyId }})</p>
      <p>
        @if (mode() === 'AUTOMATIC') {
          <strong>Automatic sending is on.</strong> Eligible customers are notified by the server; statuses are shown below.
        } @else {
          <strong>Manual approval is on.</strong> Select the customers to notify, then send.
        }
      </p>
      <app-state-view [loading]="loading()" [error]="error()" [empty]="!matches().length" (retry)="load()"
        emptyTitle="No matching customers" emptyMessage="No customer requirements match this property yet.">
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">Matching customers</caption>
            <thead><tr>
              @if (mode() === 'MANUAL') { <th scope="col"><span class="sr-only">Select</span></th> }
              <th scope="col">Customer</th><th scope="col">Score</th><th scope="col">WhatsApp</th><th scope="col">Notes</th>
            </tr></thead>
            <tbody>
              @for (m of matches(); track m.customer.id) {
                <tr>
                  @if (mode() === 'MANUAL') {
                    <td><mat-checkbox [disabled]="!m.eligible" [checked]="selected().has(m.customer.id)" (change)="toggle(m.customer.id)" [attr.aria-label]="'Select ' + m.customer.name" /></td>
                  }
                  <td><a class="link" [routerLink]="['/admin/customers', m.customer.id]" (click)="close()">{{ m.customer.name }}</a></td>
                  <td>{{ m.score }}%</td>
                  <td><app-status-chip [value]="m.customer.whatsappConsent" /></td>
                  <td>
                    @if (m.notificationStatus) { <app-status-chip [value]="m.notificationStatus" /> }
                    @else if (!m.eligible) { <span class="muted">{{ m.ineligibleReason || 'Not eligible' }}</span> }
                    @else if (m.mismatches.length) { <span class="muted">{{ m.mismatches.join('; ') }}</span> }
                    @else { <span class="muted">Eligible</span> }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </app-state-view>
      @if (result().length) {
        <h3>Send results</h3>
        <ul>
          @for (r of result(); track r.id) {
            <li>{{ r.customer.name }} — <app-status-chip [value]="r.status" />@if (r.errorMessage) { <span class="form-error"> {{ r.errorMessage }}</span> }</li>
          }
        </ul>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Close</button>
      <a mat-button routerLink="/admin/whatsapp" (click)="close()">Notification history</a>
      @if (mode() === 'MANUAL') {
        <button mat-flat-button type="button" [disabled]="!selected().size || sending()" (click)="send()">
          {{ sending() ? 'Sending…' : 'Send to ' + selected().size + ' customer(s)' }}
        </button>
      }
    </mat-dialog-actions>
  `,
})
export class PublishMatchesDialogComponent implements OnInit {
  protected readonly data = inject<{ propertyId: string; title: string }>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PublishMatchesDialogComponent>);
  private readonly matching = inject(MatchingService);
  private readonly whatsapp = inject(WhatsappService);
  private readonly settings = inject(SettingsService);
  private readonly notify = inject(NotifyService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly matches = signal<CustomerMatch[]>([]);
  protected readonly selected = signal<Set<string>>(new Set());
  protected readonly result = signal<NotificationLog[]>([]);
  protected readonly sending = signal(false);
  protected readonly mode = signal<NotificationMode>('MANUAL');
  protected readonly hasEligible = computed(() => this.matches().some((m) => m.eligible));

  ngOnInit(): void {
    this.settings.get().subscribe({ next: (s) => this.mode.set(s.notificationMode), error: () => undefined });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.matching.forProperty(this.data.propertyId).subscribe({
      next: (m) => {
        this.matches.set(m);
        this.selected.set(new Set(m.filter((x) => x.eligible && !x.notificationStatus).map((x) => x.customer.id)));
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(extractError(e, 'Could not load matching customers.'));
        this.loading.set(false);
      },
    });
  }

  protected toggle(id: string): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected send(): void {
    this.sending.set(true);
    this.whatsapp.dispatch(this.data.propertyId, [...this.selected()]).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.result.set(r);
        this.notify.success('Notifications queued. The server skips opted-out customers and duplicates.');
        this.load();
      },
      error: (e: unknown) => {
        this.sending.set(false);
        this.notify.error(e);
      },
    });
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
