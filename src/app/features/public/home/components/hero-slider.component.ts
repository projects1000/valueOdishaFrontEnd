import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image.component';
import { HomeContentService } from '../home-content.service';
import { FeaturedProperty } from '../home.models';

/** Handpicked properties sliding right to left. Pauses on hover/focus and via a button; static when reduced motion is requested. */
@Component({
  selector: 'app-hero-slider',
  imports: [RouterLink, IconComponent, SmartImageComponent],
  template: `
    @if (items(); as list) {
      <div #viewport class="viewport" role="region" aria-label="Handpicked properties"
        (pointerenter)="hover = true" (pointerleave)="hover = false" (focusin)="hover = true" (focusout)="hover = false"
        (touchstart)="touchHold()" (touchend)="touchRelease()">
        <div class="track">
          @for (copy of copies; track copy) {
            <ul class="set" [attr.aria-hidden]="copy === 1 ? 'true' : null">
              @for (p of list; track p.id) {
                <li>
                  <a class="slide" [routerLink]="p.link" [queryParams]="p.linkQueryParams" [attr.tabindex]="copy === 1 ? -1 : null"
                    [attr.aria-label]="p.title + ', ' + p.priceLabel">
                    <span class="img">
                      <app-smart-image [src]="p.image.src" [alt]="''" />
                      <span class="badge">{{ p.badge }}</span>
                      @if (p.isSample) {
                        <span class="sample">Sample</span>
                      }
                    </span>
                    <span class="body">
                      <strong>{{ p.title }}</strong>
                      <span class="loc">{{ p.location }}</span>
                      <span class="price">{{ p.priceLabel }}</span>
                    </span>
                  </a>
                </li>
              }
            </ul>
          }
        </div>
      </div>
      <button type="button" class="nav nav--prev" aria-label="Scroll left" (click)="scrollBy(-1)">&#8249;</button>
      <button type="button" class="nav nav--next" aria-label="Scroll right" (click)="scrollBy(1)">&#8250;</button>
      <button type="button" class="pause" [attr.aria-pressed]="paused()"
        [attr.aria-label]="paused() ? 'Play handpicked properties animation' : 'Pause handpicked properties animation'"
        (click)="paused.set(!paused())">
        <app-icon [name]="paused() ? 'play' : 'pause'" [size]="14" [stroke]="2.2" />
      </button>
    }
  `,
  styles: `
    :host { position: absolute; top: 0; bottom: 0; right: 12px; width: calc(50% - 28px); display: flex; align-items: center; }
    .viewport { flex: 1; min-width: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; padding-block: 6px; -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent); }
    .viewport::-webkit-scrollbar { display: none; }
    .track { display: flex; width: max-content; }
    .set { display: flex; gap: 12px; margin: 0; padding: 0 12px 0 0; list-style: none; }
    .slide { display: flex; flex-direction: column; width: 176px; overflow: hidden; border-radius: var(--radius-md); background: #fff; color: var(--ink); box-shadow: var(--shadow-md); transition: transform .15s; }
    .slide:hover { transform: translateY(-2px); }
    .img { position: relative; display: block; height: 82px; background: var(--green-100); }
    .badge { position: absolute; top: 6px; left: 6px; padding: 2px 8px; border-radius: var(--radius-pill); background: var(--green-900); color: #fff; font-size: .62rem; font-weight: 700; }
    .sample { position: absolute; top: 6px; right: 6px; padding: 1px 6px; border-radius: var(--radius-pill); background: rgba(255, 255, 255, .92); color: #6b5a1f; font-size: .56rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
    .body { display: grid; gap: 1px; padding: 7px 10px 9px; }
    .body strong { overflow: hidden; font: 700 .78rem 'Manrope', sans-serif; color: var(--green-950); text-overflow: ellipsis; white-space: nowrap; }
    .loc { overflow: hidden; font-size: .68rem; color: var(--muted); text-overflow: ellipsis; white-space: nowrap; }
    .price { font: 800 .88rem 'Manrope', sans-serif; color: var(--green-900); }
    .nav { position: absolute; top: 50%; z-index: 3; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; margin-top: -15px; border: 0; border-radius: 50%; background: rgba(9, 32, 26, .7); color: #fff; font-size: 1.3rem; line-height: 1; cursor: pointer; }
    .nav:hover { background: rgba(9, 32, 26, .95); }
    .nav--prev { left: 2px; }
    .nav--next { right: 2px; }
    .pause { position: absolute; right: 2px; bottom: 6px; z-index: 3; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: 0; border-radius: 50%; background: rgba(9, 32, 26, .65); color: #fff; cursor: pointer; }
    .pause:hover { background: rgba(9, 32, 26, .9); }
    @media (max-width: 900px) {
      :host { position: relative; top: auto; bottom: auto; right: auto; width: auto; height: 150px; margin: 0 0 18px; padding-left: 14px; }
      .slide { width: 160px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .viewport { -webkit-mask-image: none; mask-image: none; }
      .pause { display: none; }
    }
  `,
})
export class HeroSliderComponent {
  /** Two copies side by side give a seamless loop. */
  protected readonly copies = [0, 1];
  protected readonly paused = signal(false);
  protected readonly items = signal<FeaturedProperty[] | null>(null);

  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  protected hover = false;
  private touching = false;
  private touchTimer?: ReturnType<typeof setTimeout>;
  private pos = 1;
  private raf = 0;

  protected scrollBy(dir: number): void {
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    this.pos = el.scrollLeft + dir * 190;
    el.scrollLeft = this.pos;
  }

  protected touchHold(): void { this.touching = true; clearTimeout(this.touchTimer); }
  protected touchRelease(): void { this.touchTimer = setTimeout(() => (this.touching = false), 2500); }

  private tick = (): void => {
    const el = this.viewport()?.nativeElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el && el.scrollWidth > el.clientWidth) {
      const half = el.scrollWidth / 2;
      if (Math.abs(el.scrollLeft - this.pos) > 1.5) this.pos = el.scrollLeft;
      if (!this.paused() && !this.hover && !this.touching && !reduce) this.pos += 0.5;
      if (this.pos >= half) this.pos -= half;
      else if (this.pos <= 0) this.pos += half;
      el.scrollLeft = this.pos;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  constructor() {
    afterNextRender(() => (this.raf = requestAnimationFrame(this.tick)));
    inject(DestroyRef).onDestroy(() => { cancelAnimationFrame(this.raf); clearTimeout(this.touchTimer); });
    inject(HomeContentService)
      .featured()
      .subscribe((r) => this.items.set(r.items.length ? r.items : null));
  }
}
