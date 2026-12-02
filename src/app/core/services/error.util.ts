import { HttpErrorResponse } from '@angular/common/http';

export function extractError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check your connection and try again.';
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
    if (body?.fieldErrors) {
      const first = Object.values(body.fieldErrors)[0];
      if (first) return first;
    }
    if (body && typeof body === 'object' && body.message) return body.message;
    switch (err.status) {
      case 400:
      case 422:
        return 'Some details are invalid. Please review the form.';
      case 401:
        return 'Your session has expired. Please sign in again.';
      case 403:
        return 'You do not have permission to do that.';
      case 404:
        return 'The requested item was not found.';
      case 409:
        return 'This conflicts with an existing record.';
      case 501:
        return 'This feature is not available on the server yet.';
      default:
        if (err.status >= 500) return 'The server had a problem. Please try again shortly.';
    }
  }
  return fallback;
}
