import { PageQuery } from './common.model';

export type PropertyCategory = 'PLOT' | 'APARTMENT' | 'DUPLEX' | 'FARMHOUSE';
export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type DocumentationStatus = 'VERIFIED' | 'PENDING' | 'NOT_VERIFIED';
export type AreaUnit = 'SQ_FT' | 'SQ_M' | 'SQ_YD' | 'DECIMAL' | 'ACRE';
export type MediaKind = 'IMAGE' | 'BROCHURE' | 'FLOOR_PLAN' | 'DOCUMENT';
export type ConstructionStatus = 'UNDER_CONSTRUCTION' | 'READY_TO_MOVE' | 'NEW_LAUNCH';

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  url: string;
  fileName: string;
  contentType?: string;
  sizeBytes?: number;
  propertyId?: string | null;
  uploadedAt?: string;
}

export interface PropertyImage {
  id: string;
  url: string;
  fileName?: string;
  cover: boolean;
  sortOrder: number;
}

/** Card/list representation. `id` is the unique, backend-generated property ID. */
export interface PropertySummary {
  id: string;
  title: string;
  category: PropertyCategory;
  subtype?: string | null;
  state?: string;
  district: string;
  city: string;
  locality?: string | null;
  price: number;
  area: number;
  areaUnit: AreaUnit;
  pricePerSqFt?: number | null;
  negotiable?: boolean;
  featured: boolean;
  documentationStatus: DocumentationStatus;
  publishStatus: PublishStatus;
  coverImageUrl?: string | null;
  publishedAt?: string | null;
  bhk?: number | null;
}

export interface PlotDetails {
  roadWidthFt?: number | null;
  electricity?: boolean;
  water?: boolean;
  drainage?: boolean;
  dimensions?: string | null;
}

export interface ApartmentDetails {
  bhk?: number | null;
  bathrooms?: number | null;
  floor?: number | null;
  totalFloors?: number | null;
  parkingSpaces?: number | null;
  lift?: boolean;
  constructionStatus?: ConstructionStatus | null;
}

export interface DuplexDetails {
  bedrooms?: number | null;
  bathrooms?: number | null;
  floors?: number | null;
  parkingSpaces?: number | null;
  plotArea?: number | null;
  builtUpArea?: number | null;
}

export interface FarmhouseDetails {
  landArea?: number | null;
  builtUpArea?: number | null;
  waterAvailable?: boolean;
  roadAccess?: string | null;
}

export interface Property extends PropertySummary {
  description?: string | null;
  address?: string | null;
  landmark?: string | null;
  mapUrl?: string | null;
  amenities: string[];
  documentationNotes?: string | null;
  images: PropertyImage[];
  brochure?: MediaAsset | null;
  floorPlan?: MediaAsset | null;
  builder?: { id: string; name: string } | null;
  plot?: PlotDetails | null;
  apartment?: ApartmentDetails | null;
  duplex?: DuplexDetails | null;
  farmhouse?: FarmhouseDetails | null;
  createdAt?: string;
  updatedAt?: string;
}

/** Payload for create/update. Publishing and archiving use dedicated endpoints. */
export interface PropertyRequest {
  title: string;
  category: PropertyCategory;
  subtype?: string | null;
  description?: string | null;
  featured: boolean;
  documentationStatus: DocumentationStatus;
  documentationNotes?: string | null;
  builderId?: string | null;
  price?: number | null;
  area?: number | null;
  areaUnit?: AreaUnit | null;
  negotiable: boolean;
  state?: string | null;
  district?: string | null;
  city?: string | null;
  locality?: string | null;
  address?: string | null;
  landmark?: string | null;
  mapUrl?: string | null;
  amenities: string[];
  images: { id: string; cover: boolean; sortOrder: number }[];
  brochureId?: string | null;
  floorPlanId?: string | null;
  plot?: PlotDetails | null;
  apartment?: ApartmentDetails | null;
  duplex?: DuplexDetails | null;
  farmhouse?: FarmhouseDetails | null;
}

export interface PropertyFilters extends PageQuery {
  q?: string;
  category?: PropertyCategory | '';
  subtype?: string;
  status?: PublishStatus | '';
  minPrice?: number | null;
  maxPrice?: number | null;
  minArea?: number | null;
  maxArea?: number | null;
  areaUnit?: AreaUnit | '';
  featured?: boolean | null;
}
