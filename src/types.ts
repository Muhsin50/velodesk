export type Language = 'tr' | 'en';
export type Currency = 'TRY' | 'USD' | 'EUR';
export type PlanTier = 'free' | 'pro' | 'business';

export interface LineItem {
  title: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface Workspace {
  ownerId: string;
  businessName: string;
  slug: string;
  ownerName: string;
  email: string;
  brandColor: string;
  language: Language;
  defaultCurrency: Currency;
  plan: PlanTier;
  taxRate: number;
  withholdingRate: number;
  iban: string;
  paymentLinkUrl: string;
  bookingTitle: string;
  bookingDurationMin: number;
  bookingPrice: number;
  bookingStartHour: number;
  bookingEndHour: number;
  bookingDays: number[];
  createdAt: string;
  updatedAt: string;
}

export type DealStage = 'lead' | 'contacted' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface ClientDeal {
  id: string;
  ownerId: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  stage: DealStage;
  dealValue: number;
  currency: Currency;
  source: 'organic' | 'referral' | 'booking' | 'outbound' | 'social';
  notes: string;
  nextFollowUp: string;
  createdAt: string;
  updatedAt: string;
}

export type ProposalStatus = 'draft' | 'sent' | 'viewed' | 'signed' | 'declined';

export interface Proposal {
  id: string;
  ownerId: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  title: string;
  shareToken: string;
  status: ProposalStatus;
  currency: Currency;
  items: LineItem[];
  discountPercent: number;
  taxRate: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  scopeSummary: string;
  terms: string;
  validUntil: string;
  viewCount: number;
  lastViewedAt?: string;
  signedAt?: string;
  signerName?: string;
  signatureDataUrl?: string;
  signatureHash?: string;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export interface Invoice {
  id: string;
  ownerId: string;
  clientId?: string;
  proposalId?: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientTaxId: string;
  shareToken: string;
  status: InvoiceStatus;
  currency: Currency;
  items: LineItem[];
  taxRate: number;
  withholdingRate: number;
  subtotal: number;
  taxAmount: number;
  withholdingAmount: number;
  total: number;
  issueDate: string;
  dueDate: string;
  paidAt?: string;
  paymentMethod: 'card' | 'iban' | 'stripe' | 'iyzico' | 'cash';
  notes: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  ownerId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceTitle: string;
  date: string;
  startTime: string;
  durationMin: number;
  price: number;
  currency: Currency;
  status: 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  source: 'public_link' | 'manual';
  createdAt: string;
  updatedAt: string;
}

export type AiScriptType =
  | 'proposal_pitch'
  | 'whatsapp_followup'
  | 'cold_email'
  | 'pricing_tiers'
  | 'objection_handler';

export interface AiScript {
  id: string;
  ownerId: string;
  type: AiScriptType;
  language: Language;
  industry: string;
  clientName: string;
  offerSummary: string;
  budget: string;
  generatedContent: string;
  createdAt: string;
}
