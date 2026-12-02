import { Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/admin.guard';

const customers = (category: string) => ({
  data: { category },
  loadComponent: () => import('./customers/customers-list.component').then((m) => m.CustomersListComponent),
});

export const ADMIN_ROUTES: Routes = [
  { path: 'login', title: 'Staff sign in | Value Odisha', loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent) },
  {
    path: '',
    canActivate: [adminGuard],
    loadComponent: () => import('./shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard | Admin', loadComponent: () => import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
      { path: 'properties', title: 'Manage properties | Admin', loadComponent: () => import('./property-management/admin-properties.component').then((m) => m.AdminPropertiesComponent) },
      { path: 'properties/new', title: 'Add property | Admin', loadComponent: () => import('./property-management/property-form.component').then((m) => m.PropertyFormComponent) },
      { path: 'properties/:id/edit', title: 'Edit property | Admin', loadComponent: () => import('./property-management/property-form.component').then((m) => m.PropertyFormComponent) },
      { path: 'enquiries', title: 'Enquiries | Admin', loadComponent: () => import('./enquiries/admin-enquiries.component').then((m) => m.AdminEnquiriesComponent) },
      { path: 'customers', title: 'Customer CRM | Admin', ...customers('') },
      { path: 'customers/new', title: 'Add customer | Admin', loadComponent: () => import('./customers/customer-form.component').then((m) => m.CustomerFormComponent) },
      { path: 'customers/:id', title: 'Customer | Admin', loadComponent: () => import('./customers/customer-detail.component').then((m) => m.CustomerDetailComponent) },
      { path: 'customers/:id/edit', title: 'Edit customer | Admin', loadComponent: () => import('./customers/customer-form.component').then((m) => m.CustomerFormComponent) },
      { path: 'plot-customers', title: 'Plot customers | Admin', ...customers('PLOT') },
      { path: 'apartment-customers', title: 'Apartment customers | Admin', ...customers('APARTMENT') },
      { path: 'duplex-customers', title: 'Duplex customers | Admin', ...customers('DUPLEX') },
      { path: 'farmhouse-customers', title: 'Farmhouse customers | Admin', ...customers('FARMHOUSE') },
      { path: 'requirements', title: 'Customer requirements | Admin', loadComponent: () => import('./customers/requirements-list.component').then((m) => m.RequirementsListComponent) },
      { path: 'site-visits', title: 'Site visits | Admin', loadComponent: () => import('./site-visits/site-visits.component').then((m) => m.SiteVisitsComponent) },
      { path: 'follow-ups', title: 'Follow-ups | Admin', loadComponent: () => import('./follow-ups/follow-ups.component').then((m) => m.FollowUpsComponent) },
      { path: 'matching', title: 'Property matching | Admin', loadComponent: () => import('./property-matching/property-matching.component').then((m) => m.PropertyMatchingComponent) },
      { path: 'whatsapp', title: 'WhatsApp notifications | Admin', loadComponent: () => import('./whatsapp/whatsapp-notifications.component').then((m) => m.WhatsappNotificationsComponent) },
      { path: 'builders', title: 'Builders | Admin', loadComponent: () => import('./builders/builders.component').then((m) => m.BuildersComponent) },
      { path: 'locations', title: 'Locations | Admin', loadComponent: () => import('./locations/locations.component').then((m) => m.LocationsComponent) },
      { path: 'media', title: 'Images and documents | Admin', loadComponent: () => import('./media/media-management.component').then((m) => m.MediaManagementComponent) },
      { path: 'reports', title: 'Reports | Admin', loadComponent: () => import('./reports/reports.component').then((m) => m.ReportsComponent) },
      {
        path: 'settings',
        title: 'Settings | Admin',
        canActivate: [adminGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./settings/settings.component').then((m) => m.SettingsComponent),
      },
    ],
  },
];
