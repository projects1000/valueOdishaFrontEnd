import { Params } from '@angular/router';
import { ImageAsset } from '../../../core/config/home-images';
import { PropertyCategory } from '../../../core/models/property.model';

export interface CategoryCard {
  key: PropertyCategory;
  title: string;
  description: string;
  actionLabel: string;
  image: ImageAsset;
  /** Router commands for the card's destination. */
  link: string[];
  queryParams: Params;
}

export interface FeaturedProperty {
  id: string;
  title: string;
  /** Category badge text, e.g. "Plot". */
  badge: string;
  location: string;
  areaLabel: string;
  priceLabel: string;
  image: ImageAsset;
  /** Router commands for "view details". */
  link: unknown[];
  linkQueryParams?: Params;
  /** True for illustrative placeholder records (never real availability). */
  isSample: boolean;
}

export interface FeaturedResult {
  items: FeaturedProperty[];
  isSample: boolean;
}

export interface Benefit {
  icon: string;
  title: string;
  text: string;
}
