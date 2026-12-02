import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { HOME_IMAGES } from '../../../core/config/home-images';
import { PropertyCategory, PropertySummary } from '../../../core/models/property.model';
import { PropertyService } from '../../../core/services/property.service';
import { areaUnitLabel, formatPriceLabel, humanize } from '../../../shared/utils/format';
import { Benefit, CategoryCard, FeaturedProperty, FeaturedResult } from './home.models';

const SAMPLE_FEATURED: FeaturedProperty[] = [
  {
    id: 'sample-1',
    title: 'Residential Plot near Bhubaneswar',
    badge: 'Plot',
    location: 'Bhubaneswar, Khordha',
    areaLabel: '1200 Sq. Ft.',
    priceLabel: '₹7.20 Lakh',
    image: HOME_IMAGES.properties.plot,
    link: ['/properties'],
    linkQueryParams: { category: 'PLOT' },
    isSample: true,
  },
  {
    id: 'sample-2',
    title: '2 BHK Apartment in Prime Location',
    badge: 'Apartment',
    location: 'Bhubaneswar, Khordha',
    areaLabel: '1100 Sq. Ft.',
    priceLabel: '₹65 Lakh',
    image: HOME_IMAGES.properties.apartment,
    link: ['/properties'],
    linkQueryParams: { category: 'APARTMENT' },
    isSample: true,
  },
  {
    id: 'sample-3',
    title: '3 BHK Duplex Villa',
    badge: 'Duplex',
    location: 'Bhubaneswar, Khordha',
    areaLabel: '1800 Sq. Ft.',
    priceLabel: '₹1.25 Crore',
    image: HOME_IMAGES.properties.duplex,
    link: ['/properties'],
    linkQueryParams: { category: 'DUPLEX' },
    isSample: true,
  },
  {
    id: 'sample-4',
    title: 'Investment Plot on Highway',
    badge: 'Plot',
    location: 'Near Cuttack, Odisha',
    areaLabel: '2400 Sq. Ft.',
    priceLabel: '₹14.40 Lakh',
    image: HOME_IMAGES.properties.highwayPlot,
    link: ['/properties'],
    linkQueryParams: { category: 'PLOT' },
    isSample: true,
  },
];

const FALLBACK_BY_CATEGORY: Record<PropertyCategory, FeaturedProperty['image']> = {
  PLOT: HOME_IMAGES.properties.plot,
  APARTMENT: HOME_IMAGES.properties.apartment,
  DUPLEX: HOME_IMAGES.properties.duplex,
  FARMHOUSE: HOME_IMAGES.properties.plot,
};

/**
 * Homepage content. Featured properties come from `GET /public/properties?featured=true`
 * (the Spring Boot API). Until that returns listings, illustrative sample records are shown
 * and clearly labelled – they are not real availability.
 */
@Injectable({ providedIn: 'root' })
export class HomeContentService {
  private readonly properties = inject(PropertyService);

  readonly categories: CategoryCard[] = [
    {
      key: 'PLOT',
      title: 'Plots',
      description: 'Find the right plot for your future. Residential and investment options at prime locations.',
      actionLabel: 'Explore Plots',
      image: HOME_IMAGES.categories.PLOT,
      link: ['/plots'],
      queryParams: {},
    },
    {
      key: 'APARTMENT',
      title: 'Apartments',
      description: 'Modern apartments with world-class amenities for a better lifestyle.',
      actionLabel: 'Explore Apartments',
      image: HOME_IMAGES.categories.APARTMENT,
      link: ['/properties'],
      queryParams: { category: 'APARTMENT' },
    },
    {
      key: 'DUPLEX',
      title: 'Duplexes',
      description: 'Spacious duplexes for modern families. More space. More comfort. More value.',
      actionLabel: 'Explore Duplexes',
      image: HOME_IMAGES.categories.DUPLEX,
      link: ['/properties'],
      queryParams: { category: 'DUPLEX' },
    },
  ];

  readonly benefits: Benefit[] = [
    { icon: 'map-pin', title: 'Prime Locations', text: 'Close to schools, hospitals, IT hubs and highways.' },
    { icon: 'grid', title: 'Wide Options', text: 'Plots, apartments, duplexes and more.' },
    { icon: 'file-check', title: 'Transparent Information', text: 'Clear details and genuine listings.' },
    { icon: 'headset', title: 'Personal Support', text: 'Call or WhatsApp for instant assistance.' },
  ];

  private featuredResult$?: Observable<FeaturedResult>;

  /** Shared so the hero slider and the featured section trigger a single request. */
  featured(): Observable<FeaturedResult> {
    this.featuredResult$ ??= this.loadFeatured().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.featuredResult$;
  }

  private loadFeatured(): Observable<FeaturedResult> {
    const sample: FeaturedResult = { items: SAMPLE_FEATURED, isSample: true };
    return this.properties.listPublic({ featured: true, size: 4, sort: 'publishedAt,desc' }).pipe(
      map((page) =>
        page.content.length ? { items: page.content.slice(0, 4).map((p) => this.toFeatured(p)), isSample: false } : sample,
      ),
      catchError(() => of(sample)),
    );
  }

  private toFeatured(p: PropertySummary): FeaturedProperty {
    const fallback = FALLBACK_BY_CATEGORY[p.category];
    const area = `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(p.area)} ${
      p.areaUnit === 'SQ_FT' ? 'Sq. Ft.' : areaUnitLabel(p.areaUnit)
    }`;
    return {
      id: p.id,
      title: p.title,
      badge: humanize(p.category),
      location: [p.city, p.district].filter(Boolean).join(', '),
      areaLabel: area,
      priceLabel: formatPriceLabel(p.price),
      image: p.coverImageUrl ? { src: p.coverImageUrl, alt: p.title } : fallback,
      link: ['/properties', p.id],
      isSample: false,
    };
  }
}
