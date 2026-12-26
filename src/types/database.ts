/** 'pending' = signed up but not yet approved by an admin; has no access. */
export type UserRole = 'super_admin' | 'admin' | 'sales' | 'content_editor' | 'pending';

export type PublicationStatus = 'draft' | 'published' | 'archived';
export type BlogPublicationStatus = 'draft' | 'scheduled' | 'published' | 'archived';
export type PropertyCategory = 'residential' | 'commercial';
export type ListingType =
  | 'builder_project'
  | 'new_launch'
  | 'resale'
  | 'under_construction'
  | 'ready_to_move';
export type PriceVisibility = 'exact' | 'starting_from' | 'contact_for_price';
export type FurnishingStatus = 'unfurnished' | 'semi_furnished' | 'fully_furnished';
export type PossessionStatus = 'ready_to_move' | 'under_construction' | 'new_launch';
export type AvailabilityStatus = 'available' | 'under_offer' | 'sold' | 'unavailable';
export type ProjectStatus = 'new_launch' | 'under_construction' | 'ready_to_move' | 'completed';
export type ProjectType = 'residential' | 'commercial' | 'mixed_use';
export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type LeadType =
  | 'buyer'
  | 'seller'
  | 'nri'
  | 'site_visit'
  | 'requirement'
  | 'general'
  | 'builder';

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'site_visit_scheduled'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost'
  | 'spam';

export type VisitStatus =
  | 'requested'
  | 'confirmed'
  | 'rescheduled'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  business_name: string | null;
  tagline: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  email: string | null;
  office_address: string | null;
  city: string;
  state: string;
  pincode: string | null;
  google_maps_embed_url: string | null;
  maharera_agent_id: string | null;
  business_hours: string | null;
  brokerage_disclosure: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LandmarkItem {
  name: string;
  category: string;
  distance_note?: string;
}

export interface Locality {
  id: string;
  name: string;
  slug: string;
  description: string;
  overview: string;
  connectivity_content: string;
  lifestyle_content: string;
  buyer_considerations: string;
  verified_landmarks: LandmarkItem[];
  faqs: FaqItem[];
  related_locality_slugs: string[];
  price_band_note: string | null;
  seo_title: string | null;
  seo_description: string | null;
  publication_status: PublicationStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Builder {
  id: string;
  name: string;
  slug: string;
  description: string;
  website: string | null;
  contact_information: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface BuilderProject {
  id: string;
  builder_id: string;
  locality_id: string;
  project_name: string;
  slug: string;
  description: string;
  project_type: ProjectType;
  project_status: ProjectStatus;
  rera_number: string | null;
  rera_verified: boolean;
  configurations: string | null;
  starting_price: number | null;
  possession_date: string | null;
  amenities: string[];
  approved_images: Array<{ path: string; alt: string }>;
  official_website_url: string | null;
  /** MahaRERA project QR code image (https URL or site path). Required to publish. */
  qr_code_url: string | null;
  is_demo: boolean;
  seo_title: string | null;
  seo_description: string | null;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
  builder?: Pick<Builder, 'id' | 'name' | 'slug' | 'verification_status'> | null;
  locality?: Pick<Locality, 'id' | 'name' | 'slug'> | null;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  storage_path: string;
  alt_text: string;
  display_order: number;
  is_featured: boolean;
  created_at: string;
}

export interface PropertyAmenity {
  id: string;
  property_id: string;
  amenity_name: string;
}

export interface Property {
  id: string;
  reference_code: string;
  title: string;
  slug: string;
  description: string;
  property_category: PropertyCategory;
  listing_type: ListingType;
  locality_id: string;
  address: string | null;
  address_public: boolean;
  price: number | null;
  price_visibility: PriceVisibility;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpet_area: number | null;
  built_up_area: number | null;
  floor_number: number | null;
  total_floors: number | null;
  parking: string | null;
  furnishing_status: FurnishingStatus | null;
  possession_status: PossessionStatus | null;
  construction_status: string | null;
  possession_date: string | null;
  builder_id: string | null;
  project_id: string | null;
  rera_number: string | null;
  rera_verified: boolean;
  connectivity_details: string | null;
  floor_plan_path: string | null;
  video_url: string | null;
  featured: boolean;
  is_demo: boolean;
  availability_status: AvailabilityStatus;
  publication_status: PublicationStatus;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  robots_index: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Relations (when joined)
  locality?: Pick<Locality, 'id' | 'name' | 'slug'> | null;
  builder?: Pick<Builder, 'id' | 'name' | 'slug' | 'verification_status'> | null;
  /** Linked builder project (public read only when published); used for its MahaRERA QR code. */
  project?: Pick<BuilderProject, 'id' | 'qr_code_url'> | null;
  property_images?: PropertyImage[];
  property_amenities?: PropertyAmenity[];
}

export interface PropertyPrivateDetails {
  property_id: string;
  seller_name: string | null;
  seller_phone: string | null;
  seller_email: string | null;
  exact_unit_number: string | null;
  brokerage_terms: string | null;
  internal_notes: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface Lead {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  whatsapp_number: string | null;
  country_of_residence: string | null;
  lead_type: LeadType;
  budget_min: number | null;
  budget_max: number | null;
  expected_selling_price: number | null;
  preferred_locality: string | null;
  property_type: string | null;
  bhk: string | null;
  purchase_purpose: string | null;
  property_id: string | null;
  message: string | null;
  source: string;
  campaign: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  assigned_to: string | null;
  lead_status: LeadStatus;
  consent_status: boolean;
  consent_timestamp: string;
  follow_up_date: string | null;
  internal_notes: string | null;
  dedup_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteVisit {
  id: string;
  lead_id: string;
  property_id: string;
  requested_date: string;
  requested_time: string;
  visit_status: VisitStatus;
  notes: string | null;
  created_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string | null;
  featured_image_alt: string | null;
  author_id: string | null;
  author_name: string | null;
  category: string;
  tags: string[];
  faqs: FaqItem[];
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  robots_index: boolean;
  publication_status: BlogPublicationStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  lead_id: string | null;
  user_id: string | null;
  activity_type: string;
  description: string;
  created_at: string;
}

export interface PropertySearchFilters {
  locality?: string;
  category?: PropertyCategory;
  listing_type?: ListingType;
  listing_types?: ListingType[];
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  min_area?: number;
  max_area?: number;
  possession?: PossessionStatus;
  furnishing?: FurnishingStatus;
  sort?: 'latest' | 'price_asc' | 'price_desc' | 'area_desc';
  page?: number;
  pageSize?: number;
}
