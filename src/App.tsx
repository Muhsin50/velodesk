import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowUpRight,
  Briefcase,
  Calendar,
  CreditCard,
  ExternalLink,
  FileSignature,
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Receipt,
  Sparkles,
  TrendingUp,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  auth,
  db,
  getStandaloneBrowserUrl,
  handleFirestoreError,
  isEmbeddedPreview,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { getCopy } from './i18n';
import {
  calculateInvoiceTotals,
  calculateProposalTotals,
  formatMoney,
  generateShareToken,
} from './lib/commerce';
import {
  PREVIEW_BOOKINGS,
  PREVIEW_CLIENTS,
  PREVIEW_INVOICES,
  PREVIEW_PROPOSALS,
  PREVIEW_WORKSPACE,
} from './lib/sampleData';
import type {
  AiScript,
  AiScriptType,
  Booking,
  ClientDeal,
  Currency,
  DealStage,
  Invoice,
  Language,
  LineItem,
  PlanTier,
  Proposal,
  Workspace,
} from './types';
import {
  PublicBookingPortal,
  PublicInvoicePortal,
  PublicProposalPortal,
} from './components/PublicPortals';
import { InvoicesView, ProposalsView } from './components/ProposalsInvoices';
import { AiCloserView, BookingsView, CrmPipelineView } from './components/CrmBookingsAi';
import { BillingSettingsView } from './components/BillingSettings';

type NavTab = 'overview' | 'proposals' | 'invoices' | 'bookings' | 'crm' | 'ai' | 'billing';

export function App() {
  // Public viral portal routing (/p/:token, /i/:token, /book/:slug)
  const pathname = window.location.pathname;
  if (pathname.startsWith('/p/')) {
    return <PublicProposalPortal token={pathname.slice(3).split('/')[0]} />;
  }
  if (pathname.startsWith('/i/')) {
    return <PublicInvoicePortal token={pathname.slice(3).split('/')[0]} />;
  }
  if (pathname.startsWith('/book/')) {
    return <PublicBookingPortal slug={pathname.slice(6).split('/')[0]} />;
  }

  return <WorkspaceShell />;
}

const WorkspaceShell: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(
    isEmbeddedPreview() ? getStandaloneBrowserUrl() : null
  );
  const [bannerError, setBannerError] = useState('');

  const [tab, setTab] = useState<NavTab>('overview');
  const [lang, setLang] = useState<Language>('tr');
  const [workspace, setWorkspace] = useState<Workspace>(PREVIEW_WORKSPACE);
  const [clients, setClients] = useState<ClientDeal[]>(PREVIEW_CLIENTS);
  const [proposals, setProposals] = useState<Proposal[]>(PREVIEW_PROPOSALS);
  const [invoices, setInvoices] = useState<Invoice[]>(PREVIEW_INVOICES);
  const [bookings, setBookings] = useState<Booking[]>(PREVIEW_BOOKINGS);
  const [aiScripts, setAiScripts] = useState<AiScript[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [proposalPrefillScope, setProposalPrefillScope] = useState<string>('');

  const t = getCopy(lang);

  // Ensure authenticated user has a workspace document in Firestore
  const ensureWorkspace = async (u: User): Promise<Workspace> => {
    const wsRef = doc(db, 'workspaces', u.uid);
    try {
      const snap = await getDoc(wsRef);
      if (snap.exists()) {
        return snap.data() as Workspace;
      }
      const nowIso = new Date().toISOString();
      const baseName = u.displayName ? `${u.displayName} Studio` : 'VeloDesk Studio';
      const fresh: Workspace = {
        ownerId: u.uid,
        businessName: baseName,
        slug: `ws-${u.uid}`,
        ownerName: u.displayName || 'Founder',
        email: u.email || '',
        brandColor: '#4F46E5',
        language: lang,
        defaultCurrency: lang === 'tr' ? 'TRY' : 'USD',
        plan: 'free',
        taxRate: lang === 'tr' ? 20 : 0,
        withholdingRate: 0,
        iban: '',
        paymentLinkUrl: '',
        bookingTitle: lang === 'tr' ? '30 Dk Strateji Görüşmesi' : '30-Min Strategy Call',
        bookingDurationMin: 30,
        bookingPrice: 0,
        bookingStartHour: 9,
        bookingEndHour: 18,
        bookingDays: [1, 2, 3, 4, 5],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await setDoc(wsRef, fresh);
      return fresh;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/${u.uid}`);
    }
  };

  // Gate all Firestore listeners strictly inside onAuthStateChanged
  useEffect(() => {
    let unsubs: (() => void)[] = [];
    const clearSubs = () => {
      unsubs.forEach((fn) => fn());
      unsubs = [];
    };

    const stopAuth = onAuthStateChanged(auth, async (u) => {
      clearSubs();
      setUser(u);
      setAuthReady(true);

      if (!u) {
        setWorkspace(PREVIEW_WORKSPACE);
        setClients(PREVIEW_CLIENTS);
        setProposals(PREVIEW_PROPOSALS);
        setInvoices(PREVIEW_INVOICES);
        setBookings(PREVIEW_BOOKINGS);
        setAiScripts([]);
        return;
      }

      try {
        const ws = await ensureWorkspace(u);
        setWorkspace(ws);
        setLang(ws.language || 'tr');
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Workspace load error');
      }

      const wsUnsub = onSnapshot(
        doc(db, 'workspaces', u.uid),
        (snap) => {
          if (snap.exists()) setWorkspace(snap.data() as Workspace);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `workspaces/${u.uid}`)
      );

      const clientsUnsub = onSnapshot(
        query(collection(db, 'clients'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientDeal, 'id'>) }));
          list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
          setClients(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
      );

      const proposalsUnsub = onSnapshot(
        query(collection(db, 'proposals'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Proposal, 'id'>) }));
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setProposals(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'proposals')
      );

      const invoicesUnsub = onSnapshot(
        query(collection(db, 'invoices'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invoice, 'id'>) }));
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setInvoices(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'invoices')
      );

      const bookingsUnsub = onSnapshot(
        query(collection(db, 'bookings'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
          list.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
          setBookings(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
      );

      const aiUnsub = onSnapshot(
        query(collection(db, 'aiScripts'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiScript, 'id'>) }));
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setAiScripts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'aiScripts')
      );

      unsubs = [wsUnsub, clientsUnsub, proposalsUnsub, invoicesUnsub, bookingsUnsub, aiUnsub];
    });

    return () => {
      clearSubs();
      stopAuth();
    };
  }, []);

  // Deferred Sign-In Helper: prompts Google Sign-In before writing if visitor is signed out
  const requireSignedInUser = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    setBannerError('');
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        await ensureWorkspace(signedIn);
      }
      return signedIn;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthFallbackUrl(getStandaloneBrowserUrl());
      }
      setBannerError(err instanceof Error ? err.message : 'Sign-in failed');
      return null;
    }
  };

  const handleLoadStarterData = async () => {
    const u = await requireSignedInUser();
    if (!u) return;
    setSeeding(true);
    try {
      const nowIso = new Date().toISOString();
      const cRef = await addDoc(collection(db, 'clients'), {
        ownerId: u.uid,
        name: lang === 'tr' ? 'Selin Kaya' : 'Alex Morgan',
        company: lang === 'tr' ? 'Kaya Estetik Kliniği' : 'Northstar Studio',
        email: 'client@example.com',
        phone: '+90 532 411 22 00',
        stage: 'proposal',
        dealValue: lang === 'tr' ? 48000 : 3200,
        currency: lang === 'tr' ? 'TRY' : 'USD',
        source: 'booking',
        notes:
          lang === 'tr'
            ? 'Web sitesi, randevu ve dönüşüm kurulumu için teklif bekleniyor.'
            : 'Requested Q1 growth sprint & booking workflow setup.',
        nextFollowUp: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const items: LineItem[] = [
        {
          title: lang === 'tr' ? 'Web & Online Randevu Altyapısı' : 'Conversion Site & Booking Engine',
          description: lang === 'tr' ? 'Uçtan uca tasarım ve kurulum' : 'Design, build & launch',
          qty: 1,
          unitPrice: lang === 'tr' ? 40000 : 3200,
        },
      ];
      const pTotals = calculateProposalTotals(items, 0, lang === 'tr' ? 20 : 0);
      const proposalToken = generateShareToken();
      await setDoc(doc(db, 'proposals', proposalToken), {
        ownerId: u.uid,
        clientId: cRef.id,
        clientName: lang === 'tr' ? 'Selin Kaya — Kaya Estetik Kliniği' : 'Alex Morgan — Northstar Studio',
        clientEmail: 'client@example.com',
        title: lang === 'tr' ? 'Dijital Büyüme & Randevu Sistemi Teklifi' : 'Q1 Digital Growth & Booking Proposal',
        shareToken: proposalToken,
        status: 'sent',
        currency: lang === 'tr' ? 'TRY' : 'USD',
        items,
        discountPercent: 0,
        taxRate: lang === 'tr' ? 20 : 0,
        ...pTotals,
        scopeSummary:
          lang === 'tr'
            ? '3 hafta içinde online randevu ve müşteri dönüşüm oranını artıran anahtar teslim kurulum.'
            : '3-week turnkey implementation designed to lift qualified bookings by 40%+.',
        terms: lang === 'tr' ? '%50 başlangıç, %50 teslimatta ödenir.' : '50% deposit upon e-signature, 50% at launch.',
        validUntil: new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 10),
        viewCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const invTotals = calculateInvoiceTotals(items, lang === 'tr' ? 20 : 0, 0);
      const invoiceToken = generateShareToken();
      await setDoc(doc(db, 'invoices', invoiceToken), {
        ownerId: u.uid,
        clientId: cRef.id,
        proposalId: proposalToken,
        invoiceNumber: `VD-${new Date().getFullYear()}-001`,
        clientName: lang === 'tr' ? 'Kaya Estetik Kliniği' : 'Northstar Studio',
        clientEmail: 'client@example.com',
        clientTaxId: lang === 'tr' ? 'VKN 4829104821' : 'VAT-US-99201',
        shareToken: invoiceToken,
        status: 'sent',
        currency: lang === 'tr' ? 'TRY' : 'USD',
        items,
        taxRate: lang === 'tr' ? 20 : 0,
        withholdingRate: 0,
        ...invTotals,
        issueDate: nowIso.slice(0, 10),
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
        paymentMethod: 'iban',
        notes: lang === 'tr' ? 'Ödemeniz için teşekkür ederiz.' : 'Thank you for your business.',
        viewCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'starter-seed');
    } finally {
      setSeeding(false);
    }
  };

  // KPI calculations (normalized in workspace defaultCurrency display)
  const kpis = useMemo(() => {
    const primaryCurr = workspace.defaultCurrency || 'TRY';
    const fxToTry: Record<Currency, number> = { TRY: 1, USD: 36, EUR: 39 };
    const convert = (val: number, from: Currency) => (val * fxToTry[from]) / fxToTry[primaryCurr];

    const collected = invoices
      .filter((i) => i.status === 'paid')
      .reduce((s, i) => s + convert(i.total, i.currency), 0);
    const pending = invoices
      .filter((i) => i.status !== 'paid')
      .reduce((s, i) => s + convert(i.total, i.currency), 0);
    const pipeline = clients
      .filter((c) => c.stage !== 'won' && c.stage !== 'lost')
      .reduce((s, c) => s + convert(c.dealValue, c.currency), 0);
    const signedCount = proposals.filter((p) => p.status === 'signed').length;
    const signedRate = proposals.length ? Math.round((signedCount / proposals.length) * 100) : 0;
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;

    return { primaryCurr, collected, pending, pipeline, signedRate, confirmedBookings };
  }, [invoices, clients, proposals, bookings, workspace.defaultCurrency]);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: t.nav.overview, icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'proposals', label: t.nav.proposals, icon: <FileSignature className="h-4 w-4" />, badge: proposals.length },
    { id: 'invoices', label: t.nav.invoices, icon: <Receipt className="h-4 w-4" />, badge: invoices.length },
    { id: 'bookings', label: t.nav.bookings, icon: <Calendar className="h-4 w-4" />, badge: bookings.length },
    { id: 'crm', label: t.nav.crm, icon: <Users className="h-4 w-4" />, badge: clients.length },
    { id: 'ai', label: t.nav.ai, icon: <Wand2 className="h-4 w-4" /> },
    { id: 'billing', label: t.nav.billing, icon: <CreditCard className="h-4 w-4" /> },
  ];

  const isEmptyLiveWorkspace =
    Boolean(user) && proposals.length === 0 && invoices.length === 0 && clients.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#0B1120] text-slate-200 flex flex-col justify-between p-4 lg:min-h-screen">
        <div>
          <div className="flex items-center justify-between px-2 py-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-white">VeloDesk</span>
                <p className="text-[10px] font-medium text-slate-400">Client Revenue OS</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'tr' ? 'en' : 'tr'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
            >
              <Globe className="h-3 w-3" />
              {lang.toUpperCase()}
            </button>
          </div>

          <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] ${
                      tab === item.id ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-6 border-t border-slate-800 pt-4 space-y-3">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white truncate">{workspace.businessName}</span>
              <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                {workspace.plan}
              </span>
            </div>
            {user && (
              <p className="mt-1 truncate text-[11px] text-slate-400">{user.email}</p>
            )}
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => signOutUser()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.auth.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => requireSignedInUser()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-extrabold text-slate-900 hover:bg-slate-100"
            >
              <LogIn className="h-3.5 w-3.5" />
              {t.auth.signIn}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {!user && authReady && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 px-5 py-3.5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>{t.auth.previewBadge}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => requireSignedInUser()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                {t.auth.signIn}
              </button>
              {authFallbackUrl && (
                <a
                  href={authFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t.auth.openInBrowser}
                </a>
              )}
            </div>
          </div>
        )}

        {bannerError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            <span>{bannerError}</span>
            {authFallbackUrl && (
              <a
                href={authFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
              >
                {t.auth.openInBrowser}
              </a>
            )}
          </div>
        )}

        {isEmptyLiveWorkspace && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div>
              <h3 className="text-sm font-extrabold text-emerald-950">
                {lang === 'tr'
                  ? 'Hoş geldin! Canlı çalışma alanın hazır.'
                  : 'Welcome! Your live workspace is ready.'}
              </h3>
              <p className="text-xs text-emerald-800 mt-0.5">
                {lang === 'tr'
                  ? 'Tek tıkla örnek müşteri, e-imzalı teklif ve fatura yükleyip müşteri portallarını hemen test edebilirsin.'
                  : 'Load a sample client, proposal, and invoice in one click to test live client portals immediately.'}
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleLoadStarterData}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {seeding ? t.auth.loadingStarter : t.auth.loadStarter}
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                  {t.tagline}
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  {lang === 'tr'
                    ? `${workspace.businessName} — Gelir Komuta Merkezi`
                    : `${workspace.businessName} — Revenue Command Center`}
                </h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('proposals')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <FileSignature className="h-4 w-4" />
                  {lang === 'tr' ? 'Teklif Gönder' : 'Send Proposal'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('ai')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Wand2 className="h-4 w-4 text-indigo-600" />
                  {lang === 'tr' ? 'AI Satış Kapatıcı' : 'AI Sales Closer'}
                </button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{t.kpi.collectedRevenue}</span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-700">
                  {formatMoney(kpis.collected, kpis.primaryCurr, lang)}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {lang === 'tr' ? 'Ödenen faturalar toplamı' : 'Total paid invoices'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{t.kpi.pendingRevenue}</span>
                  <Receipt className="h-4 w-4 text-amber-600" />
                </div>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-slate-900">
                  {formatMoney(kpis.pending, kpis.primaryCurr, lang)}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {lang === 'tr' ? 'Tahsilat bekleyen faturalar' : 'Awaiting client payment'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{t.kpi.pipelineValue}</span>
                  <Briefcase className="h-4 w-4 text-indigo-600" />
                </div>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-indigo-700">
                  {formatMoney(kpis.pipeline, kpis.primaryCurr, lang)}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {clients.length} {lang === 'tr' ? 'aktif CRM kaydı' : 'active CRM deals'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{t.kpi.signedRate}</span>
                  <FileSignature className="h-4 w-4 text-sky-600" />
                </div>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-slate-900">
                  %{kpis.signedRate}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {kpis.confirmedBookings} {t.kpi.upcomingBookings.toLowerCase()}
                </p>
              </div>
            </div>

            {/* Growth Engine Highlights */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {lang === 'tr' ? 'Son Teklifler & Müşteri Etkileşimi' : 'Recent Proposals & Client Activity'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('proposals')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
                  >
                    {lang === 'tr' ? 'Tümünü Gör' : 'View All'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-4 divide-y divide-slate-100">
                  {proposals.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{p.title}</p>
                        <p className="text-xs text-slate-500">
                          {p.clientName} • {p.viewCount} {lang === 'tr' ? 'görüntülenme' : 'opens'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-num font-bold text-slate-900">
                          {formatMoney(p.total, p.currency, lang)}
                        </p>
                        <span className="text-[11px] font-bold uppercase text-indigo-600">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#0B1120] p-6 text-white flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-[11px] font-bold text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    {lang === 'tr' ? 'Viral Büyüme & Gelir Motoru' : 'Built-in Revenue Loop'}
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold leading-snug">
                    {lang === 'tr'
                      ? 'Teklif → E-İmza → Randevu → Tahsilat: Tek Linkte Satış Kapat'
                      : 'Proposal → E-Sign → Booking → Payout in One Seamless Flow'}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {lang === 'tr'
                      ? 'Müşterilerinize gönderdiğiniz her teklif ve randevu bağlantısı markanızla profesyonel güven yaratır, açılmaları anlık ölçer ve dijital imza sonrası tek tıkla faturaya dönüşür.'
                      : 'Every shareable portal builds instant buyer trust, tracks client opens, captures verified e-signatures, and converts to an invoice in one click.'}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('billing')}
                    className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100"
                  >
                    {lang === 'tr' ? 'Planları İncele (₺499 / $19)' : 'Explore Pro ($19 / ₺499)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
                  >
                    {lang === 'tr' ? 'Randevu Linkim' : 'My Booking Link'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'proposals' && (
          <ProposalsView
            lang={lang}
            workspace={workspace}
            proposals={proposals}
            prefillScope={proposalPrefillScope}
            onClearPrefill={() => setProposalPrefillScope('')}
            onGoBilling={() => setTab('billing')}
            onCreateProposal={async (input) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const nowIso = new Date().toISOString();
              const totals = calculateProposalTotals(input.items, input.discountPercent, input.taxRate);
              const shareToken = generateShareToken();
              try {
                await setDoc(doc(db, 'proposals', shareToken), {
                  ownerId: u.uid,
                  clientName: input.clientName,
                  clientEmail: input.clientEmail,
                  title: input.title,
                  shareToken,
                  status: 'sent',
                  currency: input.currency,
                  items: input.items.slice(0, 15),
                  discountPercent: input.discountPercent,
                  taxRate: input.taxRate,
                  ...totals,
                  scopeSummary: input.scopeSummary.slice(0, 4000),
                  terms: input.terms.slice(0, 2500),
                  validUntil: input.validUntil,
                  viewCount: 0,
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.CREATE, `proposals/${shareToken}`);
              }
            }}
            onDeleteProposal={async (id) => {
              const u = await requireSignedInUser();
              if (!u) return;
              try {
                await deleteDoc(doc(db, 'proposals', id));
              } catch (err) {
                handleFirestoreError(err, OperationType.DELETE, `proposals/${id}`);
              }
            }}
            onConvertToInvoice={async (p) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const nowIso = new Date().toISOString();
              const invTotals = calculateInvoiceTotals(p.items, p.taxRate, workspace.withholdingRate || 0);
              const nextNum = `VD-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, '0')}`;
              const shareToken = generateShareToken();
              const invoicePayload: Record<string, unknown> = {
                ownerId: u.uid,
                invoiceNumber: nextNum,
                clientName: p.clientName,
                clientEmail: p.clientEmail || '',
                clientTaxId: '',
                shareToken,
                status: 'sent',
                currency: p.currency,
                items: p.items.slice(0, 15),
                taxRate: p.taxRate,
                withholdingRate: workspace.withholdingRate || 0,
                ...invTotals,
                issueDate: nowIso.slice(0, 10),
                dueDate: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
                paymentMethod: workspace.paymentLinkUrl ? 'stripe' : 'iban',
                notes: (p.terms || '').slice(0, 1500),
                viewCount: 0,
                createdAt: nowIso,
                updatedAt: nowIso,
              };
              if (p.ownerId === u.uid) {
                invoicePayload.proposalId = p.id;
              }
              try {
                await setDoc(doc(db, 'invoices', shareToken), invoicePayload);
                setTab('invoices');
              } catch (err) {
                handleFirestoreError(err, OperationType.CREATE, `invoices/${shareToken}`);
              }
            }}
          />
        )}

        {tab === 'invoices' && (
          <InvoicesView
            lang={lang}
            workspace={workspace}
            invoices={invoices}
            onGoBilling={() => setTab('billing')}
            onCreateInvoice={async (input) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const nowIso = new Date().toISOString();
              const totals = calculateInvoiceTotals(input.items, input.taxRate, input.withholdingRate);
              const nextNum = `VD-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, '0')}`;
              const shareToken = generateShareToken();
              try {
                await setDoc(doc(db, 'invoices', shareToken), {
                  ownerId: u.uid,
                  invoiceNumber: nextNum,
                  clientName: input.clientName,
                  clientEmail: input.clientEmail,
                  clientTaxId: input.clientTaxId,
                  shareToken,
                  status: 'sent',
                  currency: input.currency,
                  items: input.items.slice(0, 15),
                  taxRate: input.taxRate,
                  withholdingRate: input.withholdingRate,
                  ...totals,
                  issueDate: nowIso.slice(0, 10),
                  dueDate: input.dueDate,
                  paymentMethod: input.paymentMethod,
                  notes: input.notes,
                  viewCount: 0,
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.CREATE, `invoices/${shareToken}`);
              }
            }}
            onMarkPaid={async (inv) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const nowIso = new Date().toISOString();
              try {
                await updateDoc(doc(db, 'invoices', inv.id), {
                  status: 'paid',
                  paidAt: nowIso,
                  updatedAt: nowIso,
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.UPDATE, `invoices/${inv.id}`);
              }
            }}
            onDeleteInvoice={async (id) => {
              const u = await requireSignedInUser();
              if (!u) return;
              try {
                await deleteDoc(doc(db, 'invoices', id));
              } catch (err) {
                handleFirestoreError(err, OperationType.DELETE, `invoices/${id}`);
              }
            }}
          />
        )}

        {tab === 'bookings' && (
          <BookingsView
            lang={lang}
            workspace={workspace}
            bookings={bookings}
            onSaveBookingConfig={async (patch) => {
              const u = await requireSignedInUser();
              if (!u) return;
              setBannerError('');
              const { slug: requestedSlug, ...schedulePatch } = patch;
              try {
                await updateDoc(doc(db, 'workspaces', u.uid), {
                  bookingTitle: schedulePatch.bookingTitle,
                  bookingDurationMin: Math.round(schedulePatch.bookingDurationMin),
                  bookingPrice: schedulePatch.bookingPrice,
                  bookingStartHour: Math.round(schedulePatch.bookingStartHour),
                  bookingEndHour: Math.round(schedulePatch.bookingEndHour),
                  updatedAt: new Date().toISOString(),
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.UPDATE, `workspaces/${u.uid}`);
              }
              if (requestedSlug && requestedSlug !== workspace.slug) {
                const idToken = await u.getIdToken();
                const res = await fetch('/api/workspace/slug', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify({ slug: requestedSlug }),
                });
                const json = await res.json();
                if (!res.ok) {
                  setBannerError(json.error || 'Failed to update booking slug');
                }
              }
            }}
            onUpdateBookingStatus={async (b, status) => {
              const u = await requireSignedInUser();
              if (!u) return;
              try {
                await updateDoc(doc(db, 'bookings', b.id), {
                  status,
                  updatedAt: new Date().toISOString(),
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.UPDATE, `bookings/${b.id}`);
              }
            }}
          />
        )}

        {tab === 'crm' && (
          <CrmPipelineView
            lang={lang}
            workspace={workspace}
            clients={clients}
            onGoBilling={() => setTab('billing')}
            onCreateClient={async (input) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const nowIso = new Date().toISOString();
              try {
                await addDoc(collection(db, 'clients'), {
                  ownerId: u.uid,
                  ...input,
                  source: 'organic',
                  nextFollowUp: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.CREATE, 'clients');
              }
            }}
            onMoveStage={async (c, stage: DealStage) => {
              const u = await requireSignedInUser();
              if (!u) return;
              try {
                await updateDoc(doc(db, 'clients', c.id), {
                  stage,
                  updatedAt: new Date().toISOString(),
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.UPDATE, `clients/${c.id}`);
              }
            }}
            onDeleteClient={async (id) => {
              const u = await requireSignedInUser();
              if (!u) return;
              try {
                await deleteDoc(doc(db, 'clients', id));
              } catch (err) {
                handleFirestoreError(err, OperationType.DELETE, `clients/${id}`);
              }
            }}
          />
        )}

        {tab === 'ai' && (
          <AiCloserView
            lang={lang}
            scripts={aiScripts}
            onSendToProposal={(scope) => {
              setProposalPrefillScope(scope);
              setTab('proposals');
            }}
            onGenerateScript={async (input: {
              type: AiScriptType;
              language: Language;
              industry: string;
              clientName: string;
              offerSummary: string;
              budget: string;
            }) => {
              const u = await requireSignedInUser();
              if (!u) return null;
              const idToken = await u.getIdToken();
              const res = await fetch('/api/ai/closer', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify(input),
              });
              const json = await res.json();
              if (!res.ok) {
                setBannerError(json.error || 'AI generation failed');
                return null;
              }
              return json as AiScript;
            }}
          />
        )}

        {tab === 'billing' && (
          <BillingSettingsView
            lang={lang}
            workspace={workspace}
            counts={{
              proposals: proposals.length,
              invoices: invoices.length,
              clients: clients.length,
            }}
            onSaveWorkspace={async (patch) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const safePatch = { ...patch };
              delete safePatch.plan;
              delete safePatch.ownerId;
              delete safePatch.createdAt;
              try {
                await updateDoc(doc(db, 'workspaces', u.uid), {
                  ...safePatch,
                  updatedAt: new Date().toISOString(),
                });
              } catch (err) {
                handleFirestoreError(err, OperationType.UPDATE, `workspaces/${u.uid}`);
              }
            }}
            onChangePlan={async (plan: PlanTier) => {
              const u = await requireSignedInUser();
              if (!u) return;
              const idToken = await u.getIdToken();
              const res = await fetch('/api/billing/plan', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({ plan }),
              });
              const json = await res.json();
              if (!res.ok) {
                setBannerError(json.error || 'Plan update failed');
              }
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
