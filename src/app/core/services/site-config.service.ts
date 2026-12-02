import { Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SiteConfig } from '../models/crm.model';
import { SettingsService } from './matching.service';

@Injectable({ providedIn: 'root' })
export class SiteConfigService {
  private readonly settings = inject(SettingsService);
  private requested = false;
  readonly config = signal<SiteConfig>({});
  /** True in development builds, where missing contact details get a visible placeholder. */
  readonly isDev = !environment.production;

  // The API value wins; environment.contact is only a fallback. Nothing is hardcoded.
  readonly phone = computed(() => this.config().phone?.trim() || environment.contact.phone.trim() || null);
  readonly whatsapp = computed(
    () => (this.config().whatsappNumber || environment.contact.whatsappNumber).replace(/\D/g, '') || null,
  );

  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.settings.siteConfig().subscribe({
      next: (c) => this.config.set(c ?? {}),
      error: () => (this.requested = false),
    });
  }

  telHref(): string | null {
    const p = this.phone();
    return p ? `tel:${p.replace(/[^\d+]/g, '')}` : null;
  }

  whatsappHref(text: string): string | null {
    const n = this.whatsapp();
    return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
  }
}
