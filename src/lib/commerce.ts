import type { Currency, LineItem, PlanTier } from '../types';

export const PLAN_LIMITS: Record<
  PlanTier,
  {
    maxProposals: number;
    maxInvoices: number;
    maxClients: number;
    maxBookings: number;
    removeBranding: boolean;
    csvExport: boolean;
    priceTryMonthly: number;
    priceUsdMonthly: number;
  }
> = {
  free: {
    maxProposals: 3,
    maxInvoices: 3,
    maxClients: 5,
    maxBookings: 10,
    removeBranding: false,
    csvExport: false,
    priceTryMonthly: 0,
    priceUsdMonthly: 0,
  },
  pro: {
    maxProposals: 9999,
    maxInvoices: 9999,
    maxClients: 9999,
    maxBookings: 9999,
    removeBranding: true,
    csvExport: true,
    priceTryMonthly: 499,
    priceUsdMonthly: 19,
  },
  business: {
    maxProposals: 9999,
    maxInvoices: 9999,
    maxClients: 9999,
    maxBookings: 9999,
    removeBranding: true,
    csvExport: true,
    priceTryMonthly: 1299,
    priceUsdMonthly: 49,
  },
};

export function formatMoney(amount: number, currency: Currency, lang: 'tr' | 'en' = 'tr'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toFixed(2)} ${currency}`;
  }
}

export function calculateProposalTotals(
  items: LineItem[],
  discountPercent: number,
  taxRate: number
) {
  const rawSubtotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.unitPrice) || 0),
    0
  );
  const clampedDiscount = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const discountedSubtotal = rawSubtotal * (1 - clampedDiscount / 100);
  const clampedTax = Math.min(50, Math.max(0, Number(taxRate) || 0));
  const taxAmount = discountedSubtotal * (clampedTax / 100);
  const total = discountedSubtotal + taxAmount;
  return {
    subtotal: Math.round(discountedSubtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

export function calculateInvoiceTotals(
  items: LineItem[],
  taxRate: number,
  withholdingRate: number
) {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.unitPrice) || 0),
    0
  );
  const clampedTax = Math.min(50, Math.max(0, Number(taxRate) || 0));
  const clampedWithholding = Math.min(50, Math.max(0, Number(withholdingRate) || 0));
  const taxAmount = subtotal * (clampedTax / 100);
  const withholdingAmount = subtotal * (clampedWithholding / 100);
  const total = Math.max(0, subtotal + taxAmount - withholdingAmount);
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    withholdingAmount: Math.round(withholdingAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

export function generateShareToken(len = 22): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function slugifyBusiness(name: string, uidSuffix = ''): string {
  const trMap: Record<string, string> = {
    ç: 'c',
    ğ: 'g',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    ş: 's',
    ü: 'u',
  };
  const base = name
    .replace(/[çğıİöşü]/g, (ch) => trMap[ch] || ch)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const tail = uidSuffix ? `-${uidSuffix.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)}` : '';
  return `${base || 'studio'}${tail}`;
}

export function generateTimeSlots(
  startHour: number,
  endHour: number,
  durationMin: number,
  busyTimes: string[]
): string[] {
  const slots: string[] = [];
  const step = Math.max(15, Math.min(120, durationMin || 30));
  const startMin = Math.max(0, Math.min(23, startHour)) * 60;
  const endMin = Math.max(startHour + 1, Math.min(24, endHour)) * 60;
  const busySet = new Set(busyTimes);

  for (let m = startMin; m + step <= endMin; m += step) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    const label = `${hh}:${mm}`;
    if (!busySet.has(label)) {
      slots.push(label);
    }
  }
  return slots;
}
