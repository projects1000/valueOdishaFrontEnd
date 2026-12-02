/**
 * Central image map for the public homepage.
 *
 * Images live in `public/images/home/` (served from `/images/home/…`). They are
 * original illustrations so the project ships without licensing concerns.
 * To use real photographs, drop `.jpg`/`.webp` files into that folder and change
 * the `src` values below – no component changes needed. Keep landscape ratios
 * (hero ≈ 2.5:1, category ≈ 16:9, property ≈ 4:3, CTA ≈ 2.5:1).
 */
export interface ImageAsset {
  src: string;
  alt: string;
}

const base = 'images/home';

export const HOME_IMAGES = {
  hero: { src: `${base}/hero-villa.svg`, alt: 'Modern luxury villa at sunset' },
  categories: {
    PLOT: { src: `${base}/category-plots.svg`, alt: 'Aerial view of residential plots' },
    APARTMENT: { src: `${base}/category-apartments.svg`, alt: 'Modern apartment buildings' },
    DUPLEX: { src: `${base}/category-duplexes.svg`, alt: 'Contemporary duplex villa' },
  },
  properties: {
    plot: { src: `${base}/property-plot.svg`, alt: 'Fenced residential plot' },
    apartment: { src: `${base}/property-apartment.svg`, alt: 'Apartment building' },
    duplex: { src: `${base}/property-duplex.svg`, alt: 'Duplex villa' },
    highwayPlot: { src: `${base}/property-highway-plot.svg`, alt: 'Plot beside a highway' },
  },
  ctaTemple: { src: `${base}/cta-temple.svg`, alt: 'Silhouette of an Odisha temple' },
  plotTypes: {
    investment: { src: `${base}/property-highway-plot.svg`, alt: 'Investment plot beside a highway' },
    residential: { src: `${base}/property-plot.svg`, alt: 'Fenced residential plot' },
    sharing: { src: `${base}/category-plots.svg`, alt: 'Aerial view of a plotted layout' },
    farmhouse: { src: `${base}/plot-type-farmhouse.svg`, alt: 'Farmhouse with fields' },
  },
} satisfies Record<string, unknown>;
