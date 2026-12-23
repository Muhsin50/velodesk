import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { formatMoney, PLAN_LIMITS } from '../lib/commerce';
import type {
  AiScript,
  AiScriptType,
  Booking,
  ClientDeal,
  Currency,
  DealStage,
  Language,
  Workspace,
} from '../types';

const STAGES: { key: DealStage; tr: string; en: string; color: string }[] = [
  { key: 'lead', tr: 'Yeni Aday', en: 'Lead', color: 'bg-slate-100 text-slate-700' },
  { key: 'contacted', tr: 'İletişimde', en: 'Contacted', color: 'bg-sky-50 text-sky-700' },
  { key: 'proposal', tr: 'Teklifte', en: 'Proposal', color: 'bg-indigo-50 text-indigo-700' },
  { key: 'negotiation', tr: 'Pazarlık', en: 'Negotiation', color: 'bg-amber-50 text-amber-700' },
  { key: 'won', tr: 'Kazanıldı', en: 'Won', color: 'bg-emerald-50 text-emerald-700' },
];

export const CrmPipelineView: React.FC<{
  lang: Language;
  workspace: Workspace;
  clients: ClientDeal[];
  onCreateClient: (input: {
    name: string;
    company: string;
    email: string;
    phone: string;
    dealValue: number;
    currency: Currency;
    stage: DealStage;
    notes: string;
  }) => Promise<void>;
  onMoveStage: (client: ClientDeal, stage: DealStage) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onGoBilling: () => void;
}> = ({ lang, workspace, clients, onCreateClient, onMoveStage, onDeleteClient, onGoBilling }) => {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dealValue, setDealValue] = useState(25000);
  const [currency, setCurrency] = useState<Currency>(workspace.defaultCurrency || 'TRY');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const reachedLimit = clients.length >= PLAN_LIMITS[workspace.plan].maxClients;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onCreateClient({
        name: name.trim(),
        company: company.trim(),
        email: email.trim(),
        phone: phone.trim(),
        dealValue: Number(dealValue) || 0,
        currency,
        stage: 'lead',
        notes: notes.trim(),
      });
      setShowForm(false);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'tr' ? 'CRM Satış Boru Hattı' : 'CRM Deal Pipeline'}
          </h2>
          <p className="text-sm text-slate-500">
            {lang === 'tr'
              ? 'Randevudan gelen adayları ve sıcak fırsatları tek ekranda yönetin, tek tıkla aşama atlatın.'
              : 'Track inbound booking leads and active opportunities across every stage to close.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => (reachedLimit ? onGoBilling() : setShowForm((s) => !s))}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          {lang === 'tr' ? 'Yeni Müşteri / Fırsat' : 'Add Deal'}
        </button>
      </div>

      {showForm && !reachedLimit && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'tr' ? 'Müşteri Ad Soyad *' : 'Contact Name *'}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={lang === 'tr' ? 'Şirket' : 'Company'}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={lang === 'tr' ? 'Telefon / WhatsApp' : 'Phone'}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={dealValue}
              onChange={(e) => setDealValue(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-num"
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="rounded-xl border border-slate-300 px-2 py-2 text-sm"
            >
              <option value="TRY">₺</option>
              <option value="USD">$</option>
              <option value="EUR">€</option>
            </select>
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === 'tr' ? 'Notlar...' : 'Deal notes...'}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              {lang === 'tr' ? 'İptal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              {saving ? '...' : lang === 'tr' ? 'Fırsatı Kaydet' : 'Save Deal'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        {STAGES.map((stage) => {
          const stageClients = clients.filter((c) => c.stage === stage.key);
          return (
            <div key={stage.key} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${stage.color}`}>
                  {lang === 'tr' ? stage.tr : stage.en}
                </span>
                <span className="font-mono-num text-xs font-bold text-slate-400">
                  {stageClients.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {stageClients.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{c.name}</p>
                        {c.company && <p className="text-xs text-slate-500">{c.company}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteClient(c.id)}
                        className="text-slate-300 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-mono-num text-sm font-extrabold text-indigo-700">
                      {formatMoney(c.dealValue, c.currency, lang)}
                    </p>
                    {c.notes && <p className="line-clamp-2 text-xs text-slate-500">{c.notes}</p>}
                    <select
                      value={c.stage}
                      onChange={(e) => onMoveStage(c, e.target.value as DealStage)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      {STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          → {lang === 'tr' ? s.tr : s.en}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const BookingsView: React.FC<{
  lang: Language;
  workspace: Workspace;
  bookings: Booking[];
  onSaveBookingConfig: (patch: {
    bookingTitle: string;
    bookingDurationMin: number;
    bookingPrice: number;
    bookingStartHour: number;
    bookingEndHour: number;
    slug: string;
  }) => Promise<void>;
  onUpdateBookingStatus: (booking: Booking, status: Booking['status']) => Promise<void>;
}> = ({ lang, workspace, bookings, onSaveBookingConfig, onUpdateBookingStatus }) => {
  const [bookingTitle, setBookingTitle] = useState(workspace.bookingTitle);
  const [bookingDurationMin, setBookingDurationMin] = useState(workspace.bookingDurationMin);
  const [bookingPrice, setBookingPrice] = useState(workspace.bookingPrice);
  const [bookingStartHour, setBookingStartHour] = useState(workspace.bookingStartHour);
  const [bookingEndHour, setBookingEndHour] = useState(workspace.bookingEndHour);
  const [slug, setSlug] = useState(workspace.slug);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const publicUrl = `${window.location.origin}/book/${workspace.slug}`;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBookingConfig({
        bookingTitle: bookingTitle.trim(),
        bookingDurationMin,
        bookingPrice,
        bookingStartHour,
        bookingEndHour,
        slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'tr' ? 'Akıllı Randevu & Takvim Motoru' : 'Smart Booking & Availability'}
          </h2>
          <p className="text-sm text-slate-500">
            {lang === 'tr'
              ? 'Paylaşılabilir randevu sayfanız çakışmaları otomatik engeller ve her randevuyu CRM fırsatına dönüştürür.'
              : 'Your shareable booking page prevents double-bookings and automatically turns every booking into a CRM lead.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(publicUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            /book/{workspace.slug}
          </button>
          <a
            href={`/book/${workspace.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <ExternalLink className="h-4 w-4" />
            {lang === 'tr' ? 'Sayfayı Aç' : 'Open Page'}
          </a>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3"
      >
        <div>
          <label className="text-xs font-semibold text-slate-700">
            {lang === 'tr' ? 'Hizmet / Görüşme Adı' : 'Event / Call Title'}
          </label>
          <input
            type="text"
            value={bookingTitle}
            onChange={(e) => setBookingTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700">
            {lang === 'tr' ? 'Randevu Link Kısa Adı (Slug)' : 'Public Booking Slug'}
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-num"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700">
            {lang === 'tr'
              ? `Ücret (${workspace.defaultCurrency}, 0 = Ücretsiz)`
              : `Price (${workspace.defaultCurrency}, 0 = Free)`}
          </label>
          <input
            type="number"
            min={0}
            value={bookingPrice}
            onChange={(e) => setBookingPrice(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-num"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700">
            {lang === 'tr' ? 'Süre (dk)' : 'Duration (min)'}
          </label>
          <select
            value={bookingDurationMin}
            onChange={(e) => setBookingDurationMin(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={45}>45 min</option>
            <option value={60}>60 min</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Başlangıç Saati' : 'Start Hour'}
            </label>
            <input
              type="number"
              min={6}
              max={20}
              value={bookingStartHour}
              onChange={(e) => setBookingStartHour(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Bitiş Saati' : 'End Hour'}
            </label>
            <input
              type="number"
              min={8}
              max={23}
              value={bookingEndHour}
              onChange={(e) => setBookingEndHour(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            {saving ? '...' : lang === 'tr' ? 'Takvim Ayarlarını Kaydet' : 'Save Availability'}
          </button>
        </div>
      </form>

      <div className="grid gap-3">
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Calendar className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-600">
              {lang === 'tr' ? 'Henüz randevu yok' : 'No bookings yet'}
            </p>
          </div>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                    {b.date} • {b.startTime}
                  </span>
                  <span className="font-bold text-slate-900">{b.clientName}</span>
                  <span className="text-xs text-slate-500">({b.serviceTitle})</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {b.clientEmail} {b.clientPhone ? `• ${b.clientPhone}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {b.price > 0 && (
                  <span className="font-mono-num text-sm font-bold text-emerald-700">
                    {formatMoney(b.price, b.currency, lang)}
                  </span>
                )}
                <select
                  value={b.status}
                  onChange={(e) => onUpdateBookingStatus(b, e.target.value as Booking['status'])}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const AiCloserView: React.FC<{
  lang: Language;
  scripts: AiScript[];
  onGenerateScript: (input: {
    type: AiScriptType;
    language: Language;
    industry: string;
    clientName: string;
    offerSummary: string;
    budget: string;
  }) => Promise<AiScript | null>;
  onSendToProposal: (scopeText: string) => void;
}> = ({ lang, scripts, onGenerateScript, onSendToProposal }) => {
  const [type, setType] = useState<AiScriptType>('proposal_pitch');
  const [outputLang, setOutputLang] = useState<Language>(lang);
  const [industry, setIndustry] = useState(lang === 'tr' ? 'Estetik Klinik / Sağlık' : 'B2B SaaS / E-Commerce');
  const [clientName, setClientName] = useState('');
  const [offerSummary, setOfferSummary] = useState(
    lang === 'tr'
      ? 'Yüksek dönüşümlü web sitesi, online randevu ve SEO büyüme sistemi'
      : 'Conversion-focused landing page, automated booking funnel & retention emails'
  );
  const [budget, setBudget] = useState(lang === 'tr' ? '₺45.000' : '$2,900');
  const [generating, setGenerating] = useState(false);
  const [activeOutput, setActiveOutput] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await onGenerateScript({
        type,
        language: outputLang,
        industry,
        clientName,
        offerSummary,
        budget,
      });
      if (res) setActiveOutput(res.generatedContent);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {lang === 'tr' ? 'AI Satış Kapatıcı & Teklif Stüdyosu' : 'AI Sales Closer & Copy Studio'}
        </h2>
        <p className="text-sm text-slate-500">
          {lang === 'tr'
            ? 'Yüksek dönüşümlü teklif özetleri, 3 katmanlı fiyat stratejileri, WhatsApp takip serileri ve itiraz yanıtları üretin.'
            : 'Generate high-converting proposal pitches, 3-tier value pricing, WhatsApp follow-up cadences, and objection scripts.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs"
        >
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Çıktı Türü' : 'Playbook Type'}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AiScriptType)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="proposal_pitch">
                {lang === 'tr' ? 'Teklif Özeti & ROI Sunumu' : 'Executive Proposal Pitch'}
              </option>
              <option value="pricing_tiers">
                {lang === 'tr' ? '3 Katmanlı Fiyatlama Stratejisi' : '3-Tier Value Pricing Anchor'}
              </option>
              <option value="whatsapp_followup">
                {lang === 'tr' ? 'WhatsApp 3 Adımlı Takip Serisi' : 'WhatsApp 3-Step Follow-Up'}
              </option>
              <option value="cold_email">
                {lang === 'tr' ? 'Soğuk Satış E-postası' : 'High-Reply Cold Email'}
              </option>
              <option value="objection_handler">
                {lang === 'tr' ? 'Fiyat İtirazı Karşılama Rehberi' : 'Price Objection Playbook'}
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Dil' : 'Language'}
              </label>
              <select
                value={outputLang}
                onChange={(e) => setOutputLang(e.target.value as Language)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                {lang === 'tr' ? 'Hedef Bütçe' : 'Target Budget'}
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={lang === 'tr' ? 'Müşteri / Firma Adı' : 'Client / Company Name'}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder={lang === 'tr' ? 'Sektör' : 'Industry'}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            value={offerSummary}
            onChange={(e) => setOfferSummary(e.target.value)}
            placeholder={lang === 'tr' ? 'Sunduğunuz hizmet / çözüm...' : 'Your offer summary...'}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={generating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Wand2 className="h-4 w-4" />
            {generating
              ? lang === 'tr'
                ? 'Hazırlanıyor...'
                : 'Generating...'
              : lang === 'tr'
                ? 'Satış Metni Üret & Kaydet'
                : 'Generate & Save Script'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs min-h-[300px] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <Sparkles className="h-4 w-4" />
                {lang === 'tr' ? 'Üretilen Satış Stratejisi' : 'Generated Sales Asset'}
              </span>
              {activeOutput && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeOutput);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? '✓' : lang === 'tr' ? 'Kopyala' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToProposal(activeOutput)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {lang === 'tr' ? 'Teklife Aktar' : 'Use in Proposal'}
                  </button>
                </div>
              )}
            </div>

            {activeOutput ? (
              <div className="mt-4 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {activeOutput}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-slate-400 py-12">
                <Sparkles className="h-8 w-8 text-slate-200" />
                <p className="mt-2 max-w-sm">
                  {lang === 'tr'
                    ? 'Soldaki formu doldurup "Satış Metni Üret" butonuna basın; anında ikna edici metniniz hazırlansın.'
                    : 'Fill in your offer details on the left to generate a ready-to-send sales playbook.'}
                </p>
              </div>
            )}
          </div>

          {scripts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {lang === 'tr' ? 'Kaydedilen Geçmiş Çıktılar' : 'Saved Script History'}
              </p>
              <div className="mt-2 divide-y divide-slate-100">
                {scripts.slice(0, 5).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveOutput(s.generatedContent)}
                    className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:text-indigo-600"
                  >
                    <span className="font-semibold text-slate-800">
                      {s.clientName} — {s.type.replace('_', ' ')}
                    </span>
                    <span className="text-slate-400">{s.createdAt.slice(0, 10)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
