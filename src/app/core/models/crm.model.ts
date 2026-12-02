import { AreaUnit, PropertyCategory, PropertySummary } from './property.model';
import { EntityRef, PageQuery } from './common.model';

export type CustomerStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'SITE_VISIT_SCHEDULED'
  | 'VISITED_UNDECIDED'
  | 'NEGOTIATION'
  | 'CONVERTED'
  | 'LOST'
  | 'INACTIVE';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type LeadSource = 'WEBSITE' | 'FACEBOOK' | 'INSTAGRAM' | 'REFERRAL' | 'OTHER';
export type Purpose = 'OWN_USE' | 'INVESTMENT';
export type ConsentStatus = 'GRANTED' | 'WITHDRAWN' | 'NOT_PROVIDED';

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  whatsappNumber?: string | null;
  leadSource: LeadSource;
  priority: Priority;
  status: CustomerStatus;
  assignedTo?: EntityRef | null;
  whatsappConsent: ConsentStatus;
  whatsappConsentAt?: string | null;
  preferredCategory?: PropertyCategory | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  requirementCount?: number;
  notes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerRequirement {
  id: string;
  customerId: string;
  customerName?: string;
  category: PropertyCategory;
  budgetMin?: number | null;
  budgetMax?: number | null;
  districts: string[];
  cities: string[];
  localities: string[];
  areaMin?: number | null;
  areaMax?: number | null;
  areaUnit?: AreaUnit | null;
  bhk?: number | null;
  purpose: Purpose;
  notes?: string | null;
  active: boolean;
  createdAt?: string;
}

export type RequirementRequest = Omit<
  CustomerRequirement,
  'id' | 'customerId' | 'customerName' | 'createdAt' | 'active'
>;

export interface CustomerRequest {
  name: string;
  mobile: string;
  whatsappNumber?: string | null;
  leadSource: LeadSource;
  priority: Priority;
  status: CustomerStatus;
  assignedToId?: string | null;
  /** The backend records the consent timestamp when this changes to true. */
  whatsappConsent: boolean;
  notes?: string | null;
  requirement?: RequirementRequest | null;
}

export interface CustomerFilters extends PageQuery {
  q?: string;
  category?: PropertyCategory | '';
  status?: CustomerStatus | '';
  priority?: Priority | '';
  leadSource?: LeadSource | '';
  assignedToId?: string;
  district?: string;
}

export interface RequirementFilters extends PageQuery {
  q?: string;
  category?: PropertyCategory | '';
  purpose?: Purpose | '';
  active?: boolean | null;
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';

export interface EnquiryRequest {
  name: string;
  mobile: string;
  propertyId?: string | null;
  preferredCategory?: PropertyCategory | null;
  requirements?: string | null;
  whatsappConsent: boolean;
}

export interface Enquiry {
  id: string;
  name: string;
  mobile: string;
  propertyId?: string | null;
  propertyTitle?: string | null;
  preferredCategory?: PropertyCategory | null;
  requirements?: string | null;
  whatsappConsent: boolean;
  status: EnquiryStatus;
  customerId?: string | null;
  createdAt: string;
}

export type VisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'RESCHEDULED'
  | 'CANCELLED'
  | 'NO_SHOW';

export interface SiteVisit {
  id: string;
  customer: EntityRef;
  property: { id: string; title: string };
  scheduledAt: string;
  meetingLocation: string;
  assignedTo?: EntityRef | null;
  reminderMinutesBefore?: number | null;
  notes?: string | null;
  status: VisitStatus;
  feedback?: string | null;
  nextAction?: string | null;
}

export interface SiteVisitRequest {
  customerId: string;
  propertyId: string;
  scheduledAt: string;
  meetingLocation: string;
  assignedToId?: string | null;
  reminderMinutesBefore?: number | null;
  notes?: string | null;
  status: VisitStatus;
  feedback?: string | null;
  nextAction?: string | null;
}

export interface VisitFilters extends PageQuery {
  status?: VisitStatus | '';
  from?: string;
  to?: string;
  assignedToId?: string;
  upcoming?: boolean | null;
}

export type FollowUpType = 'CALL' | 'MESSAGE' | 'VISIT';
export type FollowUpOutcome =
  | 'CONNECTED'
  | 'NO_ANSWER'
  | 'INTERESTED'
  | 'NOT_INTERESTED'
  | 'CALL_BACK_LATER'
  | 'VISIT_SCHEDULED'
  | 'OTHER';
export type FollowUpView = 'PENDING' | 'DUE_TODAY' | 'OVERDUE' | 'UPCOMING' | 'ALL';

export interface FollowUp {
  id: string;
  customer: EntityRef & { mobile?: string };
  type: FollowUpType;
  outcome: FollowUpOutcome;
  /** ISO date (yyyy-MM-dd). */
  nextFollowUpDate?: string | null;
  notes?: string | null;
  createdAt: string;
  createdBy?: string | null;
}

export interface FollowUpRequest {
  customerId: string;
  type: FollowUpType;
  outcome: FollowUpOutcome;
  nextFollowUpDate?: string | null;
  notes?: string | null;
}

export interface FollowUpFilters extends PageQuery {
  view?: FollowUpView;
  customerId?: string;
}

export type MatchFlag =
  | 'EXCEEDS_BUDGET'
  | 'BELOW_BUDGET'
  | 'DIFFERENT_LOCATION'
  | 'AREA_MISMATCH'
  | 'BHK_MISMATCH'
  | 'DIFFERENT_CATEGORY'
  | 'OTHER';

export interface MatchResult {
  property: PropertySummary;
  /** 0-100 */
  score: number;
  flags: MatchFlag[];
  matchedCriteria: string[];
  mismatches: string[];
}

export interface CustomerMatch {
  customer: EntityRef & { mobile?: string; whatsappConsent: ConsentStatus };
  requirementId?: string | null;
  score: number;
  flags: MatchFlag[];
  mismatches: string[];
  eligible: boolean;
  ineligibleReason?: string | null;
  notificationStatus?: NotificationStatus | null;
}

export type NotificationStatus =
  | 'PENDING_APPROVAL'
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED'
  | 'CANCELLED';

export interface NotificationLog {
  id: string;
  customer: EntityRef;
  property: { id: string; title: string };
  kind: 'PROPERTY_ALERT' | 'PROPERTY_SHARE';
  status: NotificationStatus;
  matchScore?: number | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  sentAt?: string | null;
  deliveredAt?: string | null;
  readAt?: string | null;
}

export interface NotificationFilters extends PageQuery {
  status?: NotificationStatus | '';
  propertyId?: string;
  customerId?: string;
}

export interface Builder {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
}

export interface LocationRecord {
  id: string;
  state: string;
  district: string;
  city: string;
  locality?: string | null;
}

export type NotificationMode = 'AUTOMATIC' | 'MANUAL';

export interface SiteConfig {
  phone?: string | null;
  whatsappNumber?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface AppSettings {
  notificationMode: NotificationMode;
  /** Minimum match score (0-100) for a customer to be eligible for alerts. */
  minMatchScore: number;
  contact: SiteConfig;
}

export interface DashboardSummary {
  properties: { published: number; draft: number; archived: number; featured: number };
  enquiries: { new: number; total: number };
  customers: { total: number; plot: number; apartment: number; duplex: number; farmhouse: number };
  visits: { today: number; upcoming: number };
  followUps: { dueToday: number; overdue: number };
  notifications: { pending: number; failed: number };
}
