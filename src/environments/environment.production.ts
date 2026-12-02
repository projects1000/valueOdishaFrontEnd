export const environment = {
  production: true,
  /** Same-origin reverse proxy by default; override per deployment. */
  apiUrl: '/api',
  defaultPageSize: 12,
  siteUrl: 'https://www.valueodisha.com',
  /** Fallback contact details; the API (`/public/site-config`) takes precedence. */
  contact: {
    phone: '',
    whatsappNumber: '',
  },
};
