export const environment = {
  production: false,
  /** Base URL of the Spring Boot API (no trailing slash). */
  apiUrl: 'http://localhost:8080/api',
  defaultPageSize: 12,
  /** Public website address shown in the footer. */
  siteUrl: 'https://www.valueodisha.com',
  /**
   * Fallback contact details used when `GET /public/site-config` does not provide them.
   * Leave empty until the real numbers are confirmed – nothing is invented.
   * Phone: any format ("+91 98xxxxxxxx"). WhatsApp: digits with country code ("9198xxxxxxxx").
   */
  contact: {
    phone: '',
    whatsappNumber: '',
  },
};
