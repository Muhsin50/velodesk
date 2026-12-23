import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Plus,
  Receipt,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  calculateInvoiceTotals,
  calculateProposalTotals,
  formatMoney,
  PLAN_LIMITS,
} from '../lib/commerce';
import type { Currency, Invoice, Language, LineItem, Proposal, Workspace } from '../types';

interface ProposalsViewProps {
  lang: Language;
  workspace: Workspace;
  proposals: Proposal[];
  prefillScope?: string;
  onClearPrefill?: () => void;
  onCreateProposal: (input: {
    clientName: string;
    clientEmail: string;
    title: string;
    currency: Currency;
    items: LineItem[];
    discountPercent: number;
    taxRate: number;
    scopeSummary: string;
    terms: string;
    validUntil: string;
  }) => Promise<void>;
  onDeleteProposal: (id: string) => Promise<void>;
  onConvertToInvoice: (proposal: Proposal) => Promise<void>;
  onGoBilling: () => void;
}

export const ProposalsView: React.FC<ProposalsViewProps> = ({
  lang,
  workspace,
  proposals,
  prefillScope,
  onClearPrefill,
  onCreateProposal,
  onDeleteProposal,
  onConvertToInvoice,
  onGoBilling,
}) => {
  const [showForm, setShowForm] = useState(Boolean(prefillScope));
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState<Currency>(workspace.defaultCurrency || 'TRY');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxRate, setTaxRate] = useState(workspace.taxRate ?? 20);
  const [scopeSummary, setScopeSummary] = useState(prefillScope || '');
  const [terms, setTerms] = useState(
    lang === 'tr'
      ? '%50 başlangıç, %50 teslimatta ödenir. 30 gün ücretsiz destek dahildir.'
      : '50% kickoff deposit upon e-signature, 50% on final delivery.'
  );
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [items, setItems] = useState<LineItem[]>([
    {
      title: lang === 'tr' ? 'Strateji, Tasarım & Kurulum Paketi' : 'Core Strategy & Implementation',
      description: lang === 'tr' ? 'Uçtan uca teslimat ve optimizasyon' : 'Full-scope delivery and QA',
      qty: 1,
      unitPrice: currency === 'TRY' ? 35000 : 1800,
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const limit = PLAN_LIMITS[workspace.plan].maxProposals;
  const reachedLimit = proposals.length >= limit;
  const totals = calculateProposalTotals(items, discountPercent, taxRate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clientName.trim()) return;
    setSaving(true);
    try {
      await onCreateProposal({
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        title: title.trim(),
        currency,
        items: items.filter((i) => i.title.trim()),
        discountPercent,
        taxRate,
        scopeSummary: scopeSummary.trim(),
        terms: terms.trim(),
        validUntil,
      });
      setShowForm(false);
      setTitle('');
      setClientName('');
      setClientEmail('');
      setScopeSummary('');
      onClearPrefill?.();
    } finally {
      setSaving(false);
    }
  };

  const copyShareUrl = (proposal: Proposal) => {
    const url = `${window.location.origin}/p/${proposal.shareToken}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(proposal.id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'tr' ? 'Teklifler & Dijital E-İmza' : 'Proposals & Digital E-Sign'}
          </h2>
          <p className="text-sm text-slate-500">
            {lang === 'tr'
              ? 'Müşteriye özel takip linki gönderin, açılma sayısını görün ve SHA-256 doğrulamalı e-imza alın.'
              : 'Send tracked proposal portals, monitor client opens in real time, and collect SHA-256 verified e-signatures.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (reachedLimit ? onGoBilling() : setShowForm((s) => !s))}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          {lang === 'tr' ? 'Yeni Teklif Oluştur' : 'New Proposal'}
        </button>
      </div>

      {reachedLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>
            {lang === 'tr'
              ? `Ücretsiz planda maksimum ${limit} teklif oluşturabilirsiniz. Sınırsız teklif ve markasız portal için Pro'ya geçin.`
              : `Free plan allows up to ${limit} proposals. Upgrade to Pro for unlimited proposals and white-label portals.`}
          </span>
          <button
            type="button"
            onClick={onGoBilling}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            {lang === 'tr' ? 'Pro Plana Geç' : 'Upgrade to Pro'}
          </button>
        </div>
      )}

      {showForm && !reachedLimit && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Teklif Başlığı *' : 'Proposal Title *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  lang === 'tr'
                    ? 'Örn. Kurumsal Web & SEO Dönüşüm Paketi'
                    : 'e.g. Q1 Growth & Redesign Retainer'
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Para Birimi' : 'Currency'}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="TRY">TRY (₺)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Müşteri Adı / Firma *' : 'Client Name / Company *'}
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Müşteri E-posta' : 'Client Email'}
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Geçerlilik Tarihi' : 'Valid Until'}
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Kapsam & Değer Özeti' : 'Scope & Value Summary'}
            </label>
            <textarea
              rows={3}
              value={scopeSummary}
              onChange={(e) => setScopeSummary(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Fiyat Kalemleri' : 'Line Items'}
              </label>
              <button
                type="button"
                onClick={() =>
                  items.length < 15 &&
                  setItems((prev) => [...prev, { title: '', description: '', qty: 1, unitPrice: 0 }])
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + {lang === 'tr' ? 'Kalem Ekle' : 'Add Item'}
              </button>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  value={item.title}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                    )
                  }
                  placeholder={lang === 'tr' ? 'Hizmet adı' : 'Item title'}
                  className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                    )
                  }
                  placeholder={lang === 'tr' ? 'Açıklama' : 'Description'}
                  className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, qty: Number(e.target.value) } : it))
                    )
                  }
                  className="sm:col-span-1 rounded-lg border border-slate-300 px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) =>
                        i === idx ? { ...it, unitPrice: Number(e.target.value) } : it
                      )
                    )
                  }
                  className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => items.length > 1 && setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3 items-end">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'İndirim (%)' : 'Discount (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'KDV / Vergi (%)' : 'VAT / Tax (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="rounded-xl bg-slate-900 px-4 py-3 text-white flex items-center justify-between">
              <span className="text-xs text-slate-300">{lang === 'tr' ? 'Genel Toplam' : 'Grand Total'}</span>
              <span className="font-mono-num text-lg font-extrabold">
                {formatMoney(totals.total, currency, lang)}
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Ödeme Koşulları & Şartlar' : 'Terms & Conditions'}
            </label>
            <input
              type="text"
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              {lang === 'tr' ? 'İptal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving
                ? lang === 'tr'
                  ? 'Kaydediliyor...'
                  : 'Saving...'
                : lang === 'tr'
                  ? 'Teklifi Oluştur & Link Üret'
                  : 'Create Proposal & Share Link'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4">
        {proposals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileText className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              {lang === 'tr' ? 'Henüz teklif yok' : 'No proposals yet'}
            </p>
          </div>
        ) : (
          proposals.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-900">{p.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      p.status === 'signed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : p.status === 'viewed'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {p.status === 'signed' && <ShieldCheck className="h-3 w-3" />}
                    {p.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{p.clientName}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {p.viewCount} {lang === 'tr' ? 'görüntülenme' : 'opens'}
                  </span>
                  {p.signerName && (
                    <span className="text-emerald-700 font-medium">
                      ✓ {lang === 'tr' ? 'İmzalayan:' : 'Signed by:'} {p.signerName}
                    </span>
                  )}
                  {p.validUntil && (
                    <span>
                      {lang === 'tr' ? 'Son tarih:' : 'Valid until:'} {p.validUntil}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num mr-2 text-lg font-extrabold text-slate-900">
                  {formatMoney(p.total, p.currency, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => copyShareUrl(p)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === p.id
                    ? lang === 'tr'
                      ? 'Kopyalandı!'
                      : 'Copied!'
                    : lang === 'tr'
                      ? 'Link Kopyala'
                      : 'Copy Link'}
                </button>
                <a
                  href={`/p/${p.shareToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {lang === 'tr' ? 'Portal' : 'Portal'}
                </a>
                <button
                  type="button"
                  onClick={() => onConvertToInvoice(p)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {lang === 'tr' ? 'Faturaya Çevir' : 'To Invoice'}
                </button>
                {p.status !== 'signed' && (
                  <button
                    type="button"
                    onClick={() => onDeleteProposal(p.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

interface InvoicesViewProps {
  lang: Language;
  workspace: Workspace;
  invoices: Invoice[];
  onCreateInvoice: (input: {
    clientName: string;
    clientEmail: string;
    clientTaxId: string;
    currency: Currency;
    items: LineItem[];
    taxRate: number;
    withholdingRate: number;
    dueDate: string;
    paymentMethod: Invoice['paymentMethod'];
    notes: string;
  }) => Promise<void>;
  onMarkPaid: (invoice: Invoice) => Promise<void>;
  onDeleteInvoice: (id: string) => Promise<void>;
  onGoBilling: () => void;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  lang,
  workspace,
  invoices,
  onCreateInvoice,
  onMarkPaid,
  onDeleteInvoice,
  onGoBilling,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientTaxId, setClientTaxId] = useState('');
  const [currency, setCurrency] = useState<Currency>(workspace.defaultCurrency || 'TRY');
  const [taxRate, setTaxRate] = useState(workspace.taxRate ?? 20);
  const [withholdingRate, setWithholdingRate] = useState(workspace.withholdingRate ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<Invoice['paymentMethod']>('iban');
  const [notes, setNotes] = useState(
    lang === 'tr' ? 'Ödemeniz için teşekkür ederiz.' : 'Thank you for your business.'
  );
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [items, setItems] = useState<LineItem[]>([
    {
      title: lang === 'tr' ? 'Danışmanlık & Uygulama Hizmeti' : 'Consulting & Delivery Milestone',
      description: '',
      qty: 1,
      unitPrice: currency === 'TRY' ? 20000 : 1200,
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const limit = PLAN_LIMITS[workspace.plan].maxInvoices;
  const reachedLimit = invoices.length >= limit;
  const totals = calculateInvoiceTotals(items, taxRate, withholdingRate);

  const exportCsv = () => {
    if (!PLAN_LIMITS[workspace.plan].csvExport) {
      onGoBilling();
      return;
    }
    const headers = ['InvoiceNumber', 'Client', 'Status', 'Currency', 'Subtotal', 'Tax', 'Withholding', 'Total', 'IssueDate', 'DueDate'];
    const rows = invoices.map((i) =>
      [i.invoiceNumber, `"${i.clientName.replace(/"/g, '""')}"`, i.status, i.currency, i.subtotal, i.taxAmount, i.withholdingAmount, i.total, i.issueDate, i.dueDate].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `velodesk-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    setSaving(true);
    try {
      await onCreateInvoice({
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientTaxId: clientTaxId.trim(),
        currency,
        items: items.filter((i) => i.title.trim()),
        taxRate,
        withholdingRate,
        dueDate,
        paymentMethod,
        notes: notes.trim(),
      });
      setShowForm(false);
      setClientName('');
      setClientEmail('');
      setClientTaxId('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'tr' ? 'Faturalar & Tahsilat' : 'Invoices & Collections'}
          </h2>
          <p className="text-sm text-slate-500">
            {lang === 'tr'
              ? 'KDV & Stopaj destekli, çoklu para birimli faturalar oluşturun, PDF alın ve online/IBAN tahsilat yapın.'
              : 'Issue multi-currency VAT/withholding invoices with instant PDF export and online/IBAN payment portals.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            CSV {PLAN_LIMITS[workspace.plan].csvExport ? '' : '(Pro)'}
          </button>
          <button
            type="button"
            onClick={() => (reachedLimit ? onGoBilling() : setShowForm((s) => !s))}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {lang === 'tr' ? 'Yeni Fatura' : 'New Invoice'}
          </button>
        </div>
      </div>

      {showForm && !reachedLimit && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Müşteri / Şirket *' : 'Client / Company *'}
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Müşteri E-posta' : 'Client Email'}
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'VKN / TCKN / VAT ID' : 'Tax / VAT ID'}
              </label>
              <input
                type="text"
                value={clientTaxId}
                onChange={(e) => setClientTaxId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Para Birimi' : 'Currency'}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="TRY">TRY (₺)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Ödeme Yöntemi' : 'Payment Method'}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as Invoice['paymentMethod'])}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="iban">IBAN / Havale</option>
                <option value="iyzico">iyzico</option>
                <option value="stripe">Stripe</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Son Ödeme Tarihi' : 'Due Date'}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Fatura Kalemleri' : 'Invoice Items'}
              </label>
              <button
                type="button"
                onClick={() =>
                  items.length < 15 &&
                  setItems((prev) => [...prev, { title: '', description: '', qty: 1, unitPrice: 0 }])
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + {lang === 'tr' ? 'Satır Ekle' : 'Add Line'}
              </button>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  value={item.title}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                    )
                  }
                  placeholder={lang === 'tr' ? 'Hizmet açıklaması' : 'Item description'}
                  className="sm:col-span-7 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, qty: Number(e.target.value) } : it))
                    )
                  }
                  className="sm:col-span-2 rounded-lg border border-slate-300 px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) =>
                        i === idx ? { ...it, unitPrice: Number(e.target.value) } : it
                      )
                    )
                  }
                  className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3 items-end">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'KDV (%)' : 'VAT / Tax (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Stopaj (%)' : 'Withholding (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={withholdingRate}
                onChange={(e) => setWithholdingRate(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="rounded-xl bg-emerald-950 px-4 py-3 text-white flex items-center justify-between">
              <span className="text-xs text-emerald-200">{lang === 'tr' ? 'Net Tahsilat' : 'Net Total'}</span>
              <span className="font-mono-num text-lg font-extrabold">
                {formatMoney(totals.total, currency, lang)}
              </span>
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === 'tr' ? 'Fatura notu...' : 'Invoice note...'}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              {lang === 'tr' ? 'İptal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? '...' : lang === 'tr' ? 'Faturayı Kes' : 'Issue Invoice'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4">
        {invoices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Receipt className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              {lang === 'tr' ? 'Henüz fatura kesilmedi' : 'No invoices issued yet'}
            </p>
          </div>
        ) : (
          invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-sm font-extrabold text-slate-900">
                    {inv.invoiceNumber}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      inv.status === 'paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : inv.status === 'overdue'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-700">{inv.clientName}</p>
                <p className="text-xs text-slate-500">
                  {lang === 'tr' ? 'Vade:' : 'Due:'} {inv.dueDate} • {inv.paymentMethod.toUpperCase()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num mr-2 text-lg font-extrabold text-slate-900">
                  {formatMoney(inv.total, inv.currency, lang)}
                </span>
                {inv.status !== 'paid' && (
                  <button
                    type="button"
                    onClick={() => onMarkPaid(inv)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {lang === 'tr' ? 'Ödendi İşaretle' : 'Mark Paid'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/i/${inv.shareToken}`);
                    setCopiedId(inv.id);
                    setTimeout(() => setCopiedId(''), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === inv.id ? '✓' : lang === 'tr' ? 'Link' : 'Link'}
                </button>
                <a
                  href={`/i/${inv.shareToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  PDF / Portal
                </a>
                <button
                  type="button"
                  onClick={() => onDeleteInvoice(inv.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
