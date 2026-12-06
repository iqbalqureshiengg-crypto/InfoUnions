/** Shapes used by the UI. Database rows are mapped into these in lib/data. */

export type ArticleCategory = { id: string; name: string; slug: string; description?: string | null };

export type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  category: ArticleCategory | null;
  authorName: string;
  publishedAt: string | null;
  readingMinutes: number;
  isFeatured: boolean;
  isTrending: boolean;
  isSample: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type AgendaItem = { time: string; title: string; description?: string };
export type Speaker = { name: string; designation?: string; company?: string };

export type EventItem = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  description: string;
  eventType: string;
  format: string;
  startsAt: string;
  endsAt: string | null;
  timezone: string;
  city: string | null;
  venue: string | null;
  venueAddress: string | null;
  virtualLinkNote: string | null;
  bannerUrl: string | null;
  agenda: AgendaItem[];
  speakers: Speaker[];
  contactEmail: string | null;
  contactPhone: string | null;
  registrationOpen: boolean;
  isFeatured: boolean;
  isSample: boolean;
};

export type VendorCategory = {
  id: string;
  name: string;
  slug: string;
  groups: string[];
  description?: string | null;
};

export type VendorSolution = { id: string; name: string; description: string | null; categoryId: string | null };

export type Vendor = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  shortDescription: string | null;
  about: string | null;
  overview: string | null;
  website: string | null;
  headquarters: string | null;
  city: string | null;
  country: string | null;
  publicEmail: string | null;
  publicPhone: string | null;
  categories: VendorCategory[];
  solutions: VendorSolution[];
  isSample: boolean;
  createdAt: string;
};

export type SiteSettings = {
  homepage: {
    hero_eyebrow: string;
    hero_title: string;
    hero_description: string;
    marketplace_title: string;
    marketplace_description: string;
    newsletter_title: string;
    newsletter_description: string;
  };
  about: { who_we_are: string; mission: string; vision: string; what_we_do: string };
  contact: { email: string; phone: string; address: string; partnerships_email: string; business_hours: string };
  social: { linkedin: string; x: string; youtube: string; instagram: string; facebook: string };
  seo: { site_title: string; site_description: string; keywords: string; og_image_url: string };
};

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

/** Standard result returned by every form Server Action. */
export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Extra data for success screens, e.g. an inquiry reference number. */
  data?: Record<string, string | boolean | null>;
};

export const initialFormState: FormState = { status: "idle" };
