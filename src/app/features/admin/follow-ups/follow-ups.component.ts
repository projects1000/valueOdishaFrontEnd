import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { Customer, CustomerStatus, FollowUp, FollowUpView } from '../../../core/models/crm.model';
import { FollowUpService } from '../../../core/services/activity.service';
import { CustomerService } from '../../../core/services/customer.service';
import { extractError } from '../../../core/services/error.util';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StateViewComponent } from '../../../shared/components/state-view.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { MATERIAL } from '../../../shared/material';
import { LabelPipe } from '../../../shared/pipes/format.pipes';
import { dueState } from '../../../shared/utils/date';
import { FollowUpDialogComponent } from './follow-up-dialog.component';

interface Tab {
  label: string;
  view?: FollowUpView;
  status?: CustomerStatus;
}

const TABS: Tab[] = [
  { label: 'Pending', view: 'PENDING' },
  { label: 'Due today', view: 'DUE_TODAY' },
  { label: 'Overdue', view: 'OVERDUE' },
  { label: 'Upcoming', view: 'UPCOMING' },
  { label: 'All history', view: 'ALL' },
  { label: 'Visited – undecided', status: 'VISITED_UNDECIDED' },
  { label: 'Converted', status: 'CONVERTED' },
];

@Component({
  selector: 'app-follow-ups',
  imports: [RouterLink, DatePipe, PageHeaderComponent, StateViewComponent, StatusChipComponent, LabelPipe, ...MATERIAL],
  template: `
    <app-page-header title="Follow-ups" subtitle="Calls, messages and visits with their outcomes and next steps.">
      <button mat-flat-button type="button" (click)="log()"><mat-icon>add</mat-icon> Log follow-up</button>
    </app-page-header>

    <mat-tab-group [selectedIndex]="tab()" (selectedIndexChange)="select($event)" animationDuration="0ms" aria-label="Follow-up views">
      @for (t of tabs; track t.label) { <mat-tab [label]="t.label" /> }
    </mat-tab-group>

    <div style="margin-top: 16px">
      <app-state-view [loading]="loading()" [error]="error()" [empty]="isCustomerTab() ? !customers().length : !followUps().length"
        (retry)="load(pageIndex())" emptyTitle="Nothing here" emptyMessage="No records for this view.">
        <div class="table-wrap">
          @if (isCustomerTab()) {
            <table class="data-table">
              <caption class="sr-only">{{ tabs[tab()].label }} customers</caption>
              <thead><tr><th scope="col">Customer</th><th scope="col">Mobile</th><th scope="col">Status</th><th scope="col">Representative</th></tr></thead>
              <tbody>
                @for (c of customers(); track c.id) {
                  <tr>
                    <td><a class="link" [routerLink]="['/admin/customers', c.id]">{{ c.name }}</a></td>
                    <td>{{ c.mobile }}</td>
                    <td><app-status-chip [value]="c.status" /></td>
                    <td>{{ c.assignedTo?.name || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <table class="data-table">
              <caption class="sr-only">Follow-ups</caption>
              <thead><tr><th scope="col">Customer</th><th scope="col">Type</th><th scope="col">Outcome</th><th scope="col">Next follow-up</th><th scope="col">Notes</th><th scope="col">Logged</th></tr></thead>
              <tbody>
                @for (f of followUps(); track f.id) {
                  <tr>
                    <td><a class="link" [routerLink]="['/admin/customers', f.customer.id]">{{ f.customer.name }}</a></td>
                    <td>{{ f.type | label }}</td>
                    <td>{{ f.outcome | label }}</td>
                    <td>
                      {{ f.nextFollowUpDate ? (f.nextFollowUpDate | date: 'mediumDate') : '—' }}
                      @if (due(f); as d) { <app-status-chip [value]="d" [text]="d === 'overdue' ? 'Overdue' : 'Due today'" /> }
                    </td>
                    <td>{{ f.notes || '—' }}</td>
                    <td>{{ f.createdAt | date: 'short' }}@if (f.createdBy) { <br /><small class="muted">{{ f.createdBy }}</small> }</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
        <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="size" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
      </app-state-view>
    </div>
  `,
})
export class FollowUpsComponent implements OnInit {
  private readonly followUpService = inject(FollowUpService);
  private readonly customerService = inject(CustomerService);
  private readonly dialog = inject(MatDialog);

  protected readonly tabs = TABS;
  protected readonly tab = signal(0);
  protected readonly isCustomerTab = computed(() => !!TABS[this.tab()].status);
  protected readonly followUps = signal<FollowUp[]>([]);
  protected readonly customers = signal<Customer[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected size = 10;

  ngOnInit(): void {
    this.load(0);
  }

  protected select(index: number): void {
    this.tab.set(index);
    this.load(0);
  }

  protected due(f: FollowUp) {
    const d = dueState(f.nextFollowUpDate);
    return d === 'overdue' || d === 'today' ? d : null;
  }

  protected load(page: number): void {
    const tab = TABS[this.tab()];
    this.loading.set(true);
    this.error.set(null);
    const done = (total: number, index: number) => {
      this.total.set(total);
      this.pageIndex.set(index);
      this.loading.set(false);
    };
    const fail = (e: unknown) => {
      this.error.set(extractError(e));
      this.loading.set(false);
    };
    if (tab.status) {
      this.customerService.list({ status: tab.status, page, size: this.size, sort: 'updatedAt,desc' }).subscribe({
        next: (p) => {
          this.customers.set(p.content);
          done(p.totalElements, p.number);
        },
        error: fail,
      });
    } else {
      this.followUpService.list({ view: tab.view, page, size: this.size }).subscribe({
        next: (p) => {
          this.followUps.set(p.content);
          done(p.totalElements, p.number);
        },
        error: fail,
      });
    }
  }

  protected onPage(e: PageEvent): void {
    this.size = e.pageSize;
    this.load(e.pageIndex);
  }

  protected log(): void {
    this.dialog
      .open(FollowUpDialogComponent, { data: null, width: '560px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe((saved) => saved && this.load(this.pageIndex()));
  }
}
