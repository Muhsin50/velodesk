import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatMoney, generateTimeSlots } from '../lib/commerce';
import type { Currency, Language, LineItem } from '../types';
import { SignaturePad } from './SignaturePad';

interface PublicProposalData {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string;
  status: string;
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
  signedAt: string | null;
  signerName: string | null;
  signatureDataUrl: string | null;
  signatureHash: string | null;
  workspace: {
    businessName: string;
    ownerName: string;
    brandColor: string;
    language: Language;
    slug: string;
    showBranding: boolean;
    paymentLinkUrl: string;
  };
}

interface PublicInvoiceData {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientTaxId: string;
  status: string;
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
  paidAt: string | null;
  paymentMethod: string;
  notes: string;
  workspace: {
    businessName: string;
    ownerName: string;
    brandColor: string;
    language: Language;
    iban: string;
    paymentLinkUrl: string;
    showBranding: boolean;
  };
}

interface PublicBookingData {
  slug: string;
  businessName: string;
  ownerName: string;
  brandColor: string;
  language: Language;
  bookingTitle: string;
  bookingDurationMin: number;
  bookingPrice: number;
  defaultCurrency: Currency;
  bookingStartHour: number;
  bookingEndHour: number;
  bookingDays: number[];
  showBranding: boolean;
  busySlots: { date: string; startTime: string; durationMin: number }[];
}

export const ViralBadge: React.FC<{ show: boolean; lang: Language }> = ({ show, lang }) => {
  if (!show) return null;
  return (
    <div className="no-print mt-8 flex justify-center">
      <a
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-400 hover:text-indigo-700"
      >
        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
        {lang === 'tr'
          ? 'VeloDesk ile oluşturuldu — Kendi ücretsiz teklif & tahsilat portalını aç →'
          : 'Powered by VeloDesk — Create your free proposal & invoice portal →'}
      </a>
    </div>
  );
};

export const PublicProposalPortal: React.FC<{ token: string }> = ({ token }) => {
  const [data, setData] = useState<PublicProposalData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [signerName, setSignerName] = useState('');
  const [sigData, setSigData] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/proposal/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Not found');
        if (active) {
          setData(json);
          setSignerName(json.clientName || '');
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim() || !sigData) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/public/proposal/${encodeURIComponent(token)}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signerName: signerName.trim(), signatureDataUrl: sigData }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Sign failed');
      setData((prev) =>
        prev
          ? {
              ...prev,
              status: 'signed',
              signedAt: json.signedAt,
              signerName: json.signerName,
              signatureDataUrl: sigData,
              signatureHash: json.signatureHash,
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading proposal...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <p className="text-lg font-semibold text-slate-900">{error}</p>
        <a href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> VeloDesk
        </a>
      </div>
    );
  }

  if (!data) return null;
  const lang = data.workspace.language || 'tr';

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="no-print mb-4 flex items-center justify-between">
          <a href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" />
            VeloDesk
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'PDF İndir / Yazdır' : 'Download / Print PDF'}
          </button>
        </div>

        <div className="print-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div
            className="h-2 w-full"
            style={{ backgroundColor: data.workspace.brandColor || '#4F46E5' }}
          />
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                  {data.workspace.businessName}
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                  {data.title}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {lang === 'tr' ? 'Hazırlanan:' : 'Prepared for:'}{' '}
                  <span className="font-semibold text-slate-800">{data.clientName}</span>
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    data.status === 'signed'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                  }`}
                >
                  {data.status === 'signed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {data.status.toUpperCase()}
                </span>
                {data.validUntil && (
                  <p className="mt-2 text-xs text-slate-500">
                    {lang === 'tr' ? 'Geçerlilik:' : 'Valid until:'} {data.validUntil}
                  </p>
                )}
              </div>
            </div>

            {data.scopeSummary && (
              <div className="mt-6 rounded-xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                {data.scopeSummary}
              </div>
            )}

            <div className="mt-8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3">{lang === 'tr' ? 'Hizmet / Kalem' : 'Deliverable'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Birim' : 'Unit'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Tutar' : 'Amount'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        {item.description && (
                          <p className="text-xs text-slate-500">{item.description}</p>
                        )}
                      </td>
                      <td className="font-mono-num py-3.5 text-right text-slate-600">{item.qty}</td>
                      <td className="font-mono-num py-3.5 text-right text-slate-600">
                        {formatMoney(item.unitPrice, data.currency, lang)}
                      </td>
                      <td className="font-mono-num py-3.5 text-right font-semibold text-slate-900">
                        {formatMoney(item.qty * item.unitPrice, data.currency, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'tr' ? 'Ara Toplam' : 'Subtotal'}</span>
                  <span className="font-mono-num">{formatMoney(data.subtotal, data.currency, lang)}</span>
                </div>
                {data.discountPercent > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>{lang === 'tr' ? 'İndirim' : 'Discount'}</span>
                    <span className="font-mono-num">-{data.discountPercent}%</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    {lang === 'tr' ? 'KDV' : 'Tax'} ({data.taxRate}%)
                  </span>
                  <span className="font-mono-num">{formatMoney(data.taxAmount, data.currency, lang)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                  <span>{lang === 'tr' ? 'Genel Toplam' : 'Total'}</span>
                  <span className="font-mono-num">{formatMoney(data.total, data.currency, lang)}</span>
                </div>
              </div>
            </div>

            {data.terms && (
              <div className="mt-6 border-t border-slate-100 pt-5 text-xs leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-700">
                  {lang === 'tr' ? 'Koşullar & Ödeme Şartları: ' : 'Terms & Payment Conditions: '}
                </span>
                {data.terms}
              </div>
            )}

            <div className="mt-8 border-t border-slate-200 pt-8">
              {data.status === 'signed' ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <ShieldCheck className="h-5 w-5" />
                    <h3 className="font-bold">
                      {lang === 'tr'
                        ? 'Dijital İmza Doğrulandı & Onaylandı'
                        : 'Digitally Signed & Cryptographically Verified'}
                    </h3>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="text-xs text-emerald-900 space-y-1">
                      <p>
                        <strong>{lang === 'tr' ? 'İmzalayan:' : 'Signed by:'}</strong> {data.signerName}
                      </p>
                      <p>
                        <strong>{lang === 'tr' ? 'Tarih:' : 'Timestamp:'}</strong>{' '}
                        {data.signedAt ? new Date(data.signedAt).toLocaleString() : ''}
                      </p>
                      <p className="font-mono-num break-all text-[11px] text-emerald-700">
                        <strong>SHA-256:</strong> {data.signatureHash}
                      </p>
                    </div>
                    <div className="flex items-center justify-center rounded-xl border border-emerald-200 bg-white p-3">
                      {data.signatureDataUrl?.startsWith('data:image/') ? (
                        <img src={data.signatureDataUrl} alt="Signature" className="max-h-20" />
                      ) : (
                        <span
                          className="text-2xl italic text-slate-900"
                          style={{ fontFamily: 'Georgia, serif' }}
                        >
                          {data.signerName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="no-print mt-5 flex flex-wrap gap-3">
                    {data.workspace.paymentLinkUrl && (
                      <a
                        href={data.workspace.paymentLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CreditCard className="h-4 w-4" />
                        {lang === 'tr' ? 'Ödemeyi Hemen Tamamla' : 'Proceed to Payment'}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {data.workspace.slug && (
                      <a
                        href={`/book/${data.workspace.slug}`}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                      >
                        <Calendar className="h-4 w-4" />
                        {lang === 'tr' ? 'Başlangıç Toplantısı Planla' : 'Book Kickoff Call'}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSign} className="no-print space-y-4">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-5 w-5 text-indigo-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      {lang === 'tr'
                        ? 'Teklifi Dijital İmza ile Onayla'
                        : 'Approve & E-Sign Proposal'}
                    </h3>
                  </div>
                  {error && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                      {error}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {lang === 'tr' ? 'Ad Soyad & Unvan' : 'Full Name & Title'}
                    </label>
                    <input
                      type="text"
                      required
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder={lang === 'tr' ? 'Örn. Selin Kaya' : 'e.g. Alex Morgan'}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <SignaturePad lang={lang} signerName={signerName} onChange={setSigData} />
                  <button
                    type="submit"
                    disabled={submitting || !sigData || !signerName.trim()}
                    className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {submitting
                      ? lang === 'tr'
                        ? 'İmza Doğrulanıyor...'
                        : 'Verifying Signature...'
                      : lang === 'tr'
                        ? `Teklifi Onayla ve İmzala (${formatMoney(data.total, data.currency, lang)})`
                        : `Approve & Sign Proposal (${formatMoney(data.total, data.currency, lang)})`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <ViralBadge show={data.workspace.showBranding} lang={lang} />
      </div>
    </div>
  );
};

export const PublicInvoicePortal: React.FC<{ token: string }> = ({ token }) => {
  const [data, setData] = useState<PublicInvoiceData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [copiedIban, setCopiedIban] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/invoice/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Not found');
        if (active) setData(json);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading invoice...
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <p className="text-lg font-semibold text-slate-900">{error || 'Invoice not found'}</p>
        <a href="/" className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
          ← VeloDesk
        </a>
      </div>
    );
  }

  const lang = data.workspace.language || 'tr';
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="no-print mb-4 flex items-center justify-between">
          <a href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> VeloDesk
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'PDF İndir / Yazdır' : 'Download / Print PDF'}
          </button>
        </div>

        <div className="print-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 w-full" style={{ backgroundColor: data.workspace.brandColor || '#059669' }} />
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  {lang === 'tr' ? 'FATURA / INVOICE' : 'INVOICE'}
                </p>
                <h1 className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900">
                  {data.invoiceNumber}
                </h1>
                <p className="mt-1 text-sm font-semibold text-slate-700">{data.workspace.businessName}</p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                    data.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                  }`}
                >
                  {data.status.toUpperCase()}
                </span>
                <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                  <p>
                    {lang === 'tr' ? 'Düzenleme:' : 'Issued:'} {data.issueDate}
                  </p>
                  <p>
                    {lang === 'tr' ? 'Son Ödeme:' : 'Due:'} {data.dueDate}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-xs font-semibold uppercase text-slate-400">
                {lang === 'tr' ? 'Müşteri Bilgileri' : 'Billed To'}
              </p>
              <p className="mt-1 font-bold text-slate-900">{data.clientName}</p>
              {data.clientEmail && <p className="text-xs text-slate-600">{data.clientEmail}</p>}
              {data.clientTaxId && <p className="font-mono-num text-xs text-slate-500">{data.clientTaxId}</p>}
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Birim' : 'Rate'}</th>
                    <th className="py-3 text-right">{lang === 'tr' ? 'Tutar' : 'Amount'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
                      </td>
                      <td className="font-mono-num py-3.5 text-right">{item.qty}</td>
                      <td className="font-mono-num py-3.5 text-right">
                        {formatMoney(item.unitPrice, data.currency, lang)}
                      </td>
                      <td className="font-mono-num py-3.5 text-right font-semibold">
                        {formatMoney(item.qty * item.unitPrice, data.currency, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'tr' ? 'Ara Toplam' : 'Subtotal'}</span>
                  <span className="font-mono-num">{formatMoney(data.subtotal, data.currency, lang)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    {lang === 'tr' ? 'KDV' : 'VAT / Tax'} ({data.taxRate}%)
                  </span>
                  <span className="font-mono-num">+{formatMoney(data.taxAmount, data.currency, lang)}</span>
                </div>
                {data.withholdingRate > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>
                      {lang === 'tr' ? 'Stopaj' : 'Withholding'} ({data.withholdingRate}%)
                    </span>
                    <span className="font-mono-num">
                      -{formatMoney(data.withholdingAmount, data.currency, lang)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                  <span>{lang === 'tr' ? 'Ödenecek Tutar' : 'Amount Due'}</span>
                  <span className="font-mono-num">{formatMoney(data.total, data.currency, lang)}</span>
                </div>
              </div>
            </div>

            {(data.workspace.iban || data.workspace.paymentLinkUrl) && (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {lang === 'tr' ? 'Ödeme Kanalları' : 'Payment Options'}
                </h3>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                  {data.workspace.iban && (
                    <div>
                      <p className="text-xs text-slate-500">IBAN / Bank Transfer</p>
                      <div className="mt-1 flex items-center gap-2">
                        <code className="font-mono-num text-sm font-semibold text-slate-900">
                          {data.workspace.iban}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(data.workspace.iban);
                            setCopiedIban(true);
                            setTimeout(() => setCopiedIban(false), 1800);
                          }}
                          className="no-print rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {copiedIban && (
                          <span className="text-xs font-semibold text-emerald-600">
                            {lang === 'tr' ? 'Kopyalandı' : 'Copied'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {data.workspace.paymentLinkUrl && data.status !== 'paid' && (
                    <a
                      href={data.workspace.paymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="no-print inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-700"
                    >
                      <CreditCard className="h-4 w-4" />
                      {lang === 'tr' ? 'Kartla Hemen Öde' : 'Pay Now Online'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {data.notes && (
              <p className="mt-6 text-xs text-slate-500">
                <strong>{lang === 'tr' ? 'Not:' : 'Note:'}</strong> {data.notes}
              </p>
            )}
          </div>
        </div>

        <ViralBadge show={data.workspace.showBranding} lang={lang} />
      </div>
    </div>
  );
};

export const PublicBookingPortal: React.FC<{ slug: string }> = ({ slug }) => {
  const [data, setData] = useState<PublicBookingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [selectedTime, setSelectedTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ date: string; startTime: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/booking/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Booking page not found');
        if (active) setData(json);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading booking calendar...
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <p className="text-lg font-semibold text-slate-900">{error || 'Not found'}</p>
        <a href="/" className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
          ← VeloDesk
        </a>
      </div>
    );
  }

  const lang = data.language || 'tr';
  const busyForDate = data.busySlots
    .filter((b) => b.date === selectedDate)
    .map((b) => b.startTime);
  const dayOfWeek = new Date(`${selectedDate}T12:00:00Z`).getUTCDay();
  const isWorkingDay = data.bookingDays.includes(dayOfWeek);
  const availableSlots = isWorkingDay
    ? generateTimeSlots(data.bookingStartHour, data.bookingEndHour, data.bookingDurationMin, busyForDate)
    : [];

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/public/booking/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientEmail,
          clientPhone,
          date: selectedDate,
          startTime: selectedTime,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Booking failed');
      setConfirmed({ date: json.date, startTime: json.startTime });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 w-full" style={{ backgroundColor: data.brandColor || '#4F46E5' }} />
          <div className="grid gap-8 p-6 sm:grid-cols-5 sm:p-8">
            <div className="sm:col-span-2 border-b border-slate-100 pb-6 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                {data.businessName}
              </p>
              <h1 className="mt-2 text-xl font-extrabold text-slate-900">{data.bookingTitle}</h1>
              <div className="mt-4 space-y-2.5 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span>
                    {data.bookingDurationMin} {lang === 'tr' ? 'dakika' : 'minutes'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-slate-400" />
                  <span className="font-semibold text-slate-900">
                    {data.bookingPrice > 0
                      ? formatMoney(data.bookingPrice, data.defaultCurrency, lang)
                      : lang === 'tr'
                        ? 'Ücretsiz Tanışma'
                        : 'Free Discovery Call'}
                  </span>
                </div>
              </div>
            </div>

            <div className="sm:col-span-3">
              {confirmed ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="mt-3 text-lg font-extrabold text-emerald-900">
                    {lang === 'tr' ? 'Randevunuz Onaylandı!' : 'Booking Confirmed!'}
                  </h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    {data.bookingTitle} — <strong>{confirmed.date}</strong> • <strong>{confirmed.startTime}</strong>
                  </p>
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-4">
                  {error && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                      {error}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {lang === 'tr' ? 'Tarih Seçin' : 'Select Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={selectedDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedTime('');
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {lang === 'tr' ? 'Müsait Saatler' : 'Available Time Slots'}
                    </label>
                    {availableSlots.length === 0 ? (
                      <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                        {lang === 'tr'
                          ? 'Bu gün için müsait saat yok, lütfen başka bir gün seçin.'
                          : 'No available slots on this date. Please pick another day.'}
                      </p>
                    ) : (
                      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {availableSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedTime(slot)}
                            className={`font-mono-num rounded-lg border py-2 text-xs font-semibold transition ${
                              selectedTime === slot
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={lang === 'tr' ? 'Ad Soyad *' : 'Full Name *'}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder={lang === 'tr' ? 'E-posta *' : 'Email *'}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder={lang === 'tr' ? 'Telefon / WhatsApp (İsteğe bağlı)' : 'Phone / WhatsApp (Optional)'}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={lang === 'tr' ? 'Görüşmek istediğiniz konu...' : 'What would you like to discuss?'}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />

                  <button
                    type="submit"
                    disabled={submitting || !selectedTime}
                    className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {submitting
                      ? lang === 'tr'
                        ? 'Oluşturuluyor...'
                        : 'Confirming...'
                      : lang === 'tr'
                        ? 'Randevuyu Onayla'
                        : 'Confirm Booking'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
        <ViralBadge show={data.showBranding} lang={lang} />
      </div>
    </div>
  );
};
