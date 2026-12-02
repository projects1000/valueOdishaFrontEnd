import { Option } from './common.model';
import {
  AreaUnit,
  ConstructionStatus,
  DocumentationStatus,
  MediaKind,
  PropertyCategory,
  PublishStatus,
} from './property.model';
import {
  ConsentStatus,
  CustomerStatus,
  EnquiryStatus,
  FollowUpOutcome,
  FollowUpType,
  LeadSource,
  NotificationStatus,
  Priority,
  Purpose,
  VisitStatus,
} from './crm.model';

export interface CategoryConfig {
  value: PropertyCategory;
  label: string;
  plural: string;
  icon: string;
  description: string;
  subtypes: Option[];
  /** Categories with `showOnHome: false` stay available in forms and filters only. */
  showOnHome: boolean;
}

/** Add a new category here (and in `PropertyCategory`) to extend the platform. */
export const CATEGORIES: readonly CategoryConfig[] = [
  {
    value: 'PLOT',
    label: 'Plot',
    plural: 'Plots',
    icon: 'landscape',
    description: 'Residential and investment plots in growing localities.',
    subtypes: [
      { value: 'RESIDENTIAL_PLOT', label: 'Residential Plots' },
      { value: 'INVESTMENT_PLOT', label: 'Investment Plots' },
      { value: 'SHARING_PLOT', label: 'Sharing Plots' },
    ],
    showOnHome: true,
  },
  {
    value: 'APARTMENT',
    label: 'Apartment',
    plural: 'Apartments',
    icon: 'apartment',
    description: 'Flats with clear configurations, amenities and construction status.',
    subtypes: [],
    showOnHome: true,
  },
  {
    value: 'DUPLEX',
    label: 'Duplex',
    plural: 'Duplexes',
    icon: 'home',
    description: 'Independent duplex homes with space for the whole family.',
    subtypes: [],
    showOnHome: true,
  },
  {
    value: 'FARMHOUSE',
    label: 'Farmhouse',
    plural: 'Farmhouses',
    icon: 'agriculture',
    description: 'Farmhouses and weekend homes on larger land parcels.',
    subtypes: [],
    showOnHome: false,
  },
];

export function categoryConfig(value: string | null | undefined): CategoryConfig | undefined {
  return CATEGORIES.find((c) => c.value === value);
}

export const CATEGORY_OPTIONS: Option<PropertyCategory>[] = CATEGORIES.map((c) => ({
  value: c.value,
  label: c.label,
}));

export const AREA_UNITS: (Option<AreaUnit> & { sqFt: number })[] = [
  { value: 'SQ_FT', label: 'Sq ft', sqFt: 1 },
  { value: 'SQ_M', label: 'Sq m', sqFt: 10.7639 },
  { value: 'SQ_YD', label: 'Sq yd', sqFt: 9 },
  { value: 'DECIMAL', label: 'Decimal', sqFt: 435.6 },
  { value: 'ACRE', label: 'Acre', sqFt: 43560 },
];

export const DOCUMENTATION_STATUSES: Option<DocumentationStatus>[] = [
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'NOT_VERIFIED', label: 'Not verified' },
];

export const PUBLISH_STATUSES: Option<PublishStatus>[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const CONSTRUCTION_STATUSES: Option<ConstructionStatus>[] = [
  { value: 'UNDER_CONSTRUCTION', label: 'Under construction' },
  { value: 'READY_TO_MOVE', label: 'Ready to move' },
  { value: 'NEW_LAUNCH', label: 'New launch' },
];

export const MEDIA_KINDS: Option<MediaKind>[] = [
  { value: 'IMAGE', label: 'Image' },
  { value: 'BROCHURE', label: 'Brochure' },
  { value: 'FLOOR_PLAN', label: 'Floor plan' },
  { value: 'DOCUMENT', label: 'Document' },
];

export const PURPOSES: Option<Purpose>[] = [
  { value: 'OWN_USE', label: 'Own use' },
  { value: 'INVESTMENT', label: 'Investment' },
];

export const LEAD_SOURCES: Option<LeadSource>[] = [
  { value: 'WEBSITE', label: 'Website' },
  { value: 'FACEBOOK', label: 'Facebook' },
  { value: 'INSTAGRAM', label: 'Instagram' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'OTHER', label: 'Other' },
];

export const PRIORITIES: Option<Priority>[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export const CUSTOMER_STATUSES: Option<CustomerStatus>[] = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'SITE_VISIT_SCHEDULED', label: 'Site visit scheduled' },
  { value: 'VISITED_UNDECIDED', label: 'Visited – undecided' },
  { value: 'NEGOTIATION', label: 'Negotiation' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'LOST', label: 'Lost' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const CONSENT_STATUSES: Option<ConsentStatus>[] = [
  { value: 'GRANTED', label: 'Opted in' },
  { value: 'WITHDRAWN', label: 'Opted out' },
  { value: 'NOT_PROVIDED', label: 'Not provided' },
];

export const ENQUIRY_STATUSES: Option<EnquiryStatus>[] = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'CLOSED', label: 'Closed' },
];

export const VISIT_STATUSES: Option<VisitStatus>[] = [
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'RESCHEDULED', label: 'Rescheduled' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'NO_SHOW', label: 'No show' },
];

export const REMINDER_OPTIONS: Option[] = [
  { value: '', label: 'No reminder' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
];

export const FOLLOW_UP_TYPES: Option<FollowUpType>[] = [
  { value: 'CALL', label: 'Call' },
  { value: 'MESSAGE', label: 'Message' },
  { value: 'VISIT', label: 'Visit' },
];

export const FOLLOW_UP_OUTCOMES: Option<FollowUpOutcome>[] = [
  { value: 'CONNECTED', label: 'Connected' },
  { value: 'NO_ANSWER', label: 'No answer' },
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'NOT_INTERESTED', label: 'Not interested' },
  { value: 'CALL_BACK_LATER', label: 'Call back later' },
  { value: 'VISIT_SCHEDULED', label: 'Visit scheduled' },
  { value: 'OTHER', label: 'Other' },
];

export const NOTIFICATION_STATUSES: Option<NotificationStatus>[] = [
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'SENT', label: 'Sent' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'READ', label: 'Read' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const SORT_OPTIONS: Option[] = [
  { value: 'publishedAt,desc', label: 'Newest first' },
  { value: 'price,asc', label: 'Price: low to high' },
  { value: 'price,desc', label: 'Price: high to low' },
  { value: 'area,desc', label: 'Area: large to small' },
  { value: 'area,asc', label: 'Area: small to large' },
  { value: 'featured,desc', label: 'Featured first' },
];

export const PAGE_SIZES = [12, 24, 48];
