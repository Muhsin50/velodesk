import React, { useState } from 'react';
import { Check, CreditCard, Crown, Shield, Sparkles } from 'lucide-react';
import { formatMoney, PLAN_LIMITS } from '../lib/commerce';
import type { Currency, Language, PlanTier, Workspace } from '../types';

interface BillingSettingsProps {
  lang: Language;
  workspace: Workspace;
  counts: { proposals: number; invoices: number; clients: number };
  onSaveWorkspace: (patch: Partial<Workspace>) => Promise<void>;
  onChangePlan: (plan: PlanTier) => Promise<void>;
}

export const BillingSettingsView: React.FC<BillingSettingsProps> = ({
  lang,
  workspace,
  counts,
  onSaveWorkspace,
  onChangePlan,
}) => {
  const [annual, setAnnual] = useState(true);
  const [priceCurrency, setPriceCurrency] = useState<'TRY' | 'USD'>(
    workspace.defaultCurrency === 'TRY' ? 'TRY' : 'USD'
  );
  const [upgrading, setUpgrading] = useState<PlanTier | null>(null);

  const [businessName, setBusinessName] = useState(workspace.businessName);
  const [brandColor, setBrandColor] = useState(workspace.brandColor || '#4F46E5');
  const [defaultCurrency, setDefaultCurrency] = useState<Currency>(workspace.defaultCurrency);
  const [taxRate, setTaxRate] = useState(workspace.taxRate);
  const [withholdingRate, setWithholdingRate] = useState(workspace.withholdingRate);
  const [iban, setIban] = useState(workspace.iban || '');
  const [paymentLinkUrl, setPaymentLinkUrl] = useState(workspace.paymentLinkUrl || '');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const plans: {
    id: PlanTier;
    name: string;
    badge?: string;
    descTr: string;
    descEn: string;
    featuresTr: string[];
    featuresEn: string[];
  }[] = [
    {
      id: 'free',
      name: 'Starter',
      descTr: 'Başlamak ve ilk müşterilerini kazanmak için ücretsiz.',
      descEn: 'Free forever to land your first paying clients.',
      featuresTr: [
        '3 aktif teklif & dijital e-imza',
        '3 fatura / ay (KDV & PDF)',
        '5 CRM fırsatı & paylaşılabilir randevu linki',
        'VeloDesk rozetli müşteri portalları',
      ],
      featuresEn: [
        '3 active proposals & digital e-sign',
        '3 invoices / month (VAT & PDF)',
        '5 CRM deals & public booking link',
        'Client portals with VeloDesk badge',
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      badge: lang === 'tr' ? 'En Popüler' : 'Most Popular',
      descTr: 'Büyüyen freelancer, danışman ve stüdyolar için.',
      descEn: 'For growing freelancers, studios & consultants.',
      featuresTr: [
        'Sınırsız teklif, e-imza, fatura & randevu',
        '"Powered by VeloDesk" rozetini kaldır (White-label)',
        'Gerçek zamanlı teklif açılma takibi & AI Satış Kapatıcı',
        'Stripe / iyzico / IBAN tek tıkla tahsilat & CSV dışa aktarım',
      ],
      featuresEn: [
        'Unlimited proposals, e-sign, invoices & bookings',
        'Remove "Powered by VeloDesk" branding (White-label)',
        'Live proposal view analytics & unlimited AI Closer',
        'Direct Stripe / iyzico / IBAN payouts & CSV accounting export',
      ],
    },
    {
      id: 'business',
      name: 'Business',
      descTr: 'Yüksek hacimli ajanslar ve çoklu para birimli ekipler için.',
      descEn: 'For high-volume agencies & multi-currency teams.',
      featuresTr: [
        'Pro plandaki her şey dahil',
        'Çoklu para birimi (₺/$/€) & Stopaj muhasebe raporları',
        'Özel alan adı (custom domain) & öncelikli destek',
        'Ajans marka şablonları ve tam tahsilat otomasyonu',
      ],
      featuresEn: [
        'Everything in Pro included',
        'Multi-currency (TRY/USD/EUR) & withholding tax reports',
        'Custom domain ready & priority SLA support',
        'Agency white-label templates & automated collections',
      ],
    },
  ];

  const handlePlanClick = async (planId: PlanTier) => {
    if (planId === workspace.plan) return;
    setUpgrading(planId);
    try {
      await onChangePlan(planId);
    } finally {
      setUpgrading(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveWorkspace({
        businessName: businessName.trim(),
        brandColor,
        defaultCurrency,
        taxRate,
        withholdingRate,
        iban: iban.trim(),
        paymentLinkUrl: paymentLinkUrl.trim(),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const limits = PLAN_LIMITS[workspace.plan];

  return (
    <div className="space-y-8">
      {/* Usage & Plan Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase text-indigo-700">
              <Crown className="h-3.5 w-3.5" />
              {lang === 'tr' ? `Aktif Plan: ${workspace.plan.toUpperCase()}` : `Current Plan: ${workspace.plan.toUpperCase()}`}
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900">
              {lang === 'tr' ? 'Abonelik Planları & Kullanım' : 'Subscription Plans & Usage'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPriceCurrency('TRY')}
                className={`rounded-lg px-3 py-1 ${priceCurrency === 'TRY' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
              >
                TRY (₺)
              </button>
              <button
                type="button"
                onClick={() => setPriceCurrency('USD')}
                className={`rounded-lg px-3 py-1 ${priceCurrency === 'USD' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
              >
                USD ($)
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAnnual((a) => !a)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                annual
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {annual
                ? lang === 'tr'
                  ? 'Yıllık (%20 İndirimli)'
                  : 'Annual (Save 20%)'
                : lang === 'tr'
                  ? 'Aylık Ödeme'
                  : 'Monthly'}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { label: lang === 'tr' ? 'Teklifler' : 'Proposals', used: counts.proposals, max: limits.maxProposals },
            { label: lang === 'tr' ? 'Faturalar' : 'Invoices', used: counts.invoices, max: limits.maxInvoices },
            { label: lang === 'tr' ? 'CRM Fırsatları' : 'CRM Deals', used: counts.clients, max: limits.maxClients },
          ].map((m) => (
            <div key={m.label} className="rounded-xl bg-slate-50 p-3.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>{m.label}</span>
                <span className="font-mono-num">
                  {m.used} / {m.max > 999 ? '∞' : m.max}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${m.max > 999 ? 20 : Math.min(100, (m.used / m.max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {plans.map((p) => {
            const rawPrice =
              priceCurrency === 'TRY'
                ? PLAN_LIMITS[p.id].priceTryMonthly
                : PLAN_LIMITS[p.id].priceUsdMonthly;
            const displayPrice = annual ? Math.round(rawPrice * 0.8) : rawPrice;
            const isCurrent = workspace.plan === p.id;
            return (
              <div
                key={p.id}
                className={`relative flex flex-col justify-between rounded-2xl border p-6 ${
                  p.id === 'pro'
                    ? 'border-indigo-600 bg-indigo-50/30 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
                    {p.badge && (
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {lang === 'tr' ? p.descTr : p.descEn}
                  </p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-mono-num text-3xl font-extrabold text-slate-900">
                      {formatMoney(displayPrice, priceCurrency, lang)}
                    </span>
                    <span className="text-xs text-slate-500">/{lang === 'tr' ? 'ay' : 'mo'}</span>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                    {(lang === 'tr' ? p.featuresTr : p.featuresEn).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || upgrading !== null}
                  onClick={() => handlePlanClick(p.id)}
                  className={`mt-6 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-500 cursor-default'
                      : p.id === 'pro'
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isCurrent
                    ? lang === 'tr'
                      ? 'Mevcut Planınız'
                      : 'Current Plan'
                    : upgrading === p.id
                      ? '...'
                      : lang === 'tr'
                        ? `${p.name} Planını Aktifleştir`
                        : `Activate ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payout & Brand Configuration */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              {lang === 'tr'
                ? 'İşletme Markası, Vergi & Tahsilat Linkleri'
                : 'Business Brand, Tax & Payout Links'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'tr'
                ? 'Müşterilerinize giden fatura ve teklif portallarında görünecek IBAN ve Stripe/iyzico ödeme linkiniz.'
                : 'Displayed on every client invoice and signed proposal portal so you get paid immediately.'}
            </p>
          </div>
          {savedToast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'tr' ? 'Kaydedildi' : 'Saved'}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'İşletme / Marka Adı' : 'Business / Studio Name'}
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Marka Rengi' : 'Brand Accent Color'}
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Varsayılan Para Birimi' : 'Default Currency'}
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as Currency)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="TRY">TRY (₺)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr' ? 'Varsayılan KDV (%)' : 'Default VAT / Tax (%)'}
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
              {lang === 'tr' ? 'Varsayılan Stopaj (%)' : 'Default Withholding (%)'}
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
          <div>
            <label className="text-xs font-semibold text-slate-700">IBAN / Bank Account</label>
            <input
              type="text"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="TR00 0000 0000..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'tr'
                ? 'Online Ödeme Linki (Stripe Payment Link / iyzico Link / Shopier)'
                : 'Online Checkout Link (Stripe Payment Link / iyzico / LemonSqueezy)'}
            </label>
            <input
              type="url"
              value={paymentLinkUrl}
              onChange={(e) => setPaymentLinkUrl(e.target.value)}
              placeholder="https://buy.stripe.com/... veya https://iyzi.link/..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Shield className="h-4 w-4 text-emerald-600" />
            {lang === 'tr'
              ? 'Tüm tahsilat linkleri sadece sizin müşteri portallarınızda görünür.'
              : 'Your payout links are strictly scoped to your branded client portals.'}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? '...' : lang === 'tr' ? 'Ayarları Kaydet' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
