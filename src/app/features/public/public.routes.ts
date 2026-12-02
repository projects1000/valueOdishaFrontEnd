import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', title: 'Value Odisha | Your Property. Your Value.', loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent) },
      { path: 'plots', title: 'Plots | Value Odisha', loadComponent: () => import('./plots/plots.component').then((m) => m.PlotsComponent) },
      { path: 'properties', title: 'Properties | Value Odisha', loadComponent: () => import('./properties/properties.component').then((m) => m.PropertiesComponent) },
      { path: 'properties/:id', title: 'Property details | Value Odisha', loadComponent: () => import('./property-details/property-details.component').then((m) => m.PropertyDetailsComponent) },
      { path: 'enquiry', title: 'Enquiry | Value Odisha', loadComponent: () => import('./enquiry/enquiry.component').then((m) => m.EnquiryComponent) },
      { path: 'about', title: 'About us | Value Odisha', data: { page: 'about' }, loadComponent: () => import('./information/information.component').then((m) => m.InformationComponent) },
      { path: 'contact', title: 'Contact us | Value Odisha', data: { page: 'contact' }, loadComponent: () => import('./information/information.component').then((m) => m.InformationComponent) },
      { path: 'privacy', title: 'Privacy policy | Value Odisha', data: { page: 'privacy' }, loadComponent: () => import('./information/information.component').then((m) => m.InformationComponent) },
      { path: 'terms', title: 'Terms and conditions | Value Odisha', data: { page: 'terms' }, loadComponent: () => import('./information/information.component').then((m) => m.InformationComponent) },
    ],
  },
];
