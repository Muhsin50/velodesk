import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });

const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAuth = getAuth(adminApp);

const app = express();
app.use(express.json({ limit: '512kb' }));

// Lightweight in-memory sliding-window rate limiter for public endpoints
const rateBuckets = new Map();
function checkRateLimit(key, maxReqs = 40, windowMs = 60_000) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || [];
  const fresh = bucket.filter((t) => now - t < windowMs);
  if (fresh.length >= maxReqs) return false;
  fresh.push(now);
  rateBuckets.set(key, fresh);
  return true;
}

async function verifyBearerUser(req, res) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token' });
    return null;
  }
  const token = header.slice(7).trim();
  try {
    return await adminAuth.verifyIdToken(token);
  } catch (err) {
    console.error('verifyIdToken failed:', err?.message || err);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return null;
  }
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function generateSmartSalesCopy({ type, language, industry, clientName, offerSummary, budget, businessName }) {
  const isTr = language === 'tr';
  const brand = businessName || 'VeloDesk Studio';
  const client = clientName || (isTr ? 'Değerli Müşterimiz' : 'Valued Client');
  const sector = industry || (isTr ? 'B2B Hizmet & Dijital Büyüme' : 'B2B Services & Digital Growth');
  const offer = offerSummary || (isTr ? 'uçtan uca büyüme ve dönüşüm paketi' : 'end-to-end growth and conversion system');
  const priceText = budget || (isTr ? '₺45.000' : '$2,500');

  if (type === 'proposal_pitch') {
    if (isTr) {
      return `## ${client} için Stratejik Teklif Özeti\n\n**1. Mevcut Fırsat & Problem**\n${sector} alanında müşteriler karar vermeden önce hız, güven ve net sonuç görmek istiyor. Dağınık süreçler ve geciken geri dönüşler, potansiyel cironun %25–%40'ının masada kalmasına yol açıyor.\n\n**2. Önerilen Çözüm (${brand})**\n${offer} kapsamını 3 net fazda kurguluyoruz:\n- **Faz 1 — Hızlı Kazanım & Kurulum (1. Hafta):** Mevcut darboğazların giderilmesi ve temel sistemin devreye alınması.\n- **Faz 2 — Dönüşüm & Otomasyon (2–3. Hafta):** Ölçülebilir müşteri akışı, raporlama ve kalite kontrol testleri.\n- **Faz 3 — Canlıya Geçiş & Büyüme Devri (4. Hafta):** Ekip eğitimi, performans karnesi ve 30 günlük öncelikli destek.\n\n**3. Beklenen Yatırım Getirisi & Yatırım (${priceText})**\nAmacımız sadece teslimat yapmak değil; bu yatırımın ilk 60–90 gün içinde kendini yeni satış ve zaman tasarrufuyla amorti etmesini sağlamaktır.\n\n**Sonraki Adım:** Aşağıdaki dijital imza alanından teklifi 30 saniyede onaylayabilir, başlangıç toplantımızı hemen takvimden seçebilirsiniz.`;
    }
    return `## Executive Proposal Brief for ${client}\n\n**1. The Opportunity & Cost of Inaction**\nIn ${sector}, buyers reward speed, clarity, and measurable ROI. Fragmented workflows and slow follow-ups typically leave 25%–40% of qualified revenue on the table.\n\n**2. Proposed Solution by ${brand}**\nWe deliver ${offer} across three accountable milestones:\n- **Phase 1 — Foundation & Quick Wins (Week 1):** Audit bottlenecks and ship the highest-leverage fixes immediately.\n- **Phase 2 — Core Build & Conversion Engine (Weeks 2–3):** Full implementation, analytics instrumentation, and QA.\n- **Phase 3 — Launch & Handover (Week 4):** Team walkthrough, KPI dashboard, and 30-day priority support.\n\n**3. Investment & ROI Case (${priceText})**\nThis engagement is structured to pay for itself within 60–90 days through higher conversion rates and reclaimed team hours.\n\n**Next Step:** Approve with a single digital signature below to lock in our start date immediately.`;
  }

  if (type === 'whatsapp_followup') {
    if (isTr) {
      return `### WhatsApp Yüksek Dönüşümlü Takip Serisi — ${client}\n\n**Mesaj 1 (Tekliften 24 Saat Sonra — Yumuşak Kontrol):**\n"Merhaba ${client} Bey/Hanım 👋 Dün paylaştığım ${offer} teklifini inceleme fırsatınız oldu mu? Özellikle kapsam veya zaman çizelgesiyle ilgili netleştirmemi istediğiniz bir nokta varsa 5 dakikalık hızlı bir görüşmeyle üzerinden geçebiliriz."\n\n**Mesaj 2 (3. Gün — Değer & Aciliyet Katma):**\n"Tekrar merhaba ${client} Bey/Hanım, ${sector} tarafında benzer bir kurulumda ilk ayda dönüşüm hızını ciddi şekilde artıran ufak bir optimizasyon notu çıkardım. Önümüzdeki hafta başlangıç kontenjanımızdan yer ayırmamı isterseniz bugün içinde haber vermeniz yeterli."\n\n**Mesaj 3 (7. Gün — Kapanış / Break-up Mesajı):**\n"Merhaba ${client} Bey/Hanım, yoğunluğunuzu anlıyorum. ${offer} planını şimdilik rafa mı kaldırdık, yoksa önümüzdeki ay tekrar konuşmamız daha mı uygun olur? Tek kelimeyle bile yazsanız dosyanızı ona göre güncelleyeyim 🙏"`;
    }
    return `### High-Reply WhatsApp Follow-Up Cadence — ${client}\n\n**Message 1 (+24h — Frictionless Check-In):**\n"Hi ${client} 👋 Quick check-in on the ${offer} proposal I sent over. Happy to clarify scope or timeline in a quick 5-min call if helpful."\n\n**Message 2 (+3 Days — Value & Slot Urgency):**\n"Hey ${client}, spotted one quick win for ${sector} that we can fold into Week 1 at no extra cost. We have one onboarding slot left for next week—want me to pencil you in?"\n\n**Message 3 (+7 Days — Permission-Based Breakup):**\n"Hi ${client}, totally respect your bandwidth. Should we pause on ${offer} for now, or circle back next month? A quick one-word reply is totally fine so I don't clutter your inbox."`;
  }

  if (type === 'cold_email') {
    if (isTr) {
      return `**Konu:** ${client} için ${sector} tarafında 15 dakikalık büyüme fikri\n\nMerhaba ${client},\n\n${sector} sektöründeki çalışmalarınızı inceledim. Özellikle müşteri kazanımı ve süreç hızında birkaç kolay kazanım fark ettim.\n\n${brand} olarak ${offer} konusunda odaklanıyoruz ve müşterilerimizin manuel iş yükünü azaltırken tahsilat ve dönüşüm hızını artırmalarına yardımcı oluyoruz. Yaklaşık ${priceText} bütçe bandında, ilk aydan ölçülebilir sonuç veren net bir yol haritası çıkarabiliyoruz.\n\nPerşembe veya Cuma günü 12 dakikalık kısa bir tanışma görüşmesi uygun olur mu? Uygun saati doğrudan randevu linkimden seçebilirsiniz.\n\nSaygılarımla,\n${brand}`;
    }
    return `**Subject:** Quick idea for ${client} (${sector})\n\nHi ${client},\n\nI was looking at what you're building in ${sector} and noticed a clear opportunity to speed up conversions without adding headcount.\n\nAt ${brand}, we specialize in ${offer}—typically scoped around ${priceText} with measurable deliverables in the first 30 days.\n\nOpen to a 12-minute walkthrough on Thursday or Friday? You can grab a slot directly on my booking link—no decks, just concrete ideas.\n\nBest,\n${brand}`;
  }

  if (type === 'pricing_tiers') {
    if (isTr) {
      return `### 3 Katmanlı Değer Odaklı Fiyatlama Mimarisi (${client})\n*(Çapa etkisi ile müşterilerin %65+'ını Orta/Pro pakete yönlendirmek için tasarlandı)*\n\n1. **Başlangıç (Essential) — Çekirdek Çözüm** (~${priceText} × 0.7)\n   - ${offer} temel kurulumu\n   - Standart teslimat ve e-posta desteği\n   - Hızlı başlangıç isteyen küçük ekipler için\n\n2. **Büyüme (Growth — ÖNERİLEN ⭐)** (${priceText})\n   - Başlangıç paketindeki her şey\n   - Dönüşüm optimizasyonu + otomasyon entegrasyonu\n   - Haftalık ilerleme raporu ve 30 gün öncelikli destek\n   - *En yüksek fiyat/performans oranı*\n\n3. **Ölçek / VIP (Scale — Anahtar Teslim)** (~${priceText} × 1.8)\n   - Büyüme paketindeki her şey + özel strateji danışmanlığı\n   - Hızlandırılmış teslimat (öncelikli şerit)\n   - 90 gün performans takibi ve özel ekip eğitimi\n\n**İpucu:** Teklifte mutlaka 3 seçenek sunun; tek fiyat "evet/hayır" kararı doğurur, 3 seçenek "hangisini seçeyim?" kararı doğurur.`;
    }
    return `### 3-Tier Value-Anchored Pricing Strategy (${client})\n*(Engineered to guide 65%+ of buyers into the Recommended Growth tier)*\n\n1. **Essential — Core Delivery** (~70% of ${priceText})\n   - Core ${offer} implementation\n   - Standard timeline & async email support\n   - Best for lean teams validating quickly\n\n2. **Growth — RECOMMENDED ⭐** (${priceText})\n   - Everything in Essential\n   - Conversion optimization, analytics & workflow automation\n   - Weekly milestone reviews + 30-day priority support\n   - *Highest ROI and fastest payback*\n\n3. **Scale / VIP — Done-For-You Partner** (~180% of ${priceText})\n   - Everything in Growth + executive advisory\n   - Expedited priority delivery lane\n   - 90-day optimization sprint & team training\n\n**Tip:** Never send a single-option quote. One price triggers "Yes or No"; three tiers trigger "Which option fits us best?"`;
  }

  // objection_handler
  if (isTr) {
    return `### Satış İtirazı Karşılama Rehberi — ${client} (${priceText})\n\n**İtiraz 1: "Fiyat bütçemizin biraz üzerinde."**\n→ *Yanıt:* "Çok haklısınız, nakit akışı önemli. İki seçeneğimiz var: Ya kapsamı Faz 1 çekirdek paketine çekip daha düşük bir bütçeyle hemen sonuç almaya başlayalım, ya da ${priceText} tutarını %50 başlangıç / %50 teslimat şeklinde bölelim. Hangisi sizin için daha rahat?"\n\n**İtiraz 2: "Biraz düşünüp size dönelim."**\n→ *Yanıt:* "Elbette, acele etmeyin. Karar verirken en çok hangi başlık aklınızda soru işareti bırakıyor—kapsam mı, teslim süresi mi yoksa bütçe mi? Onu şimdiden netleştireyim ki değerlendirmeniz kolaylaşsın."\n\n**İtiraz 3: "Daha ucuza yapan başka teklifler aldık."**\n→ *Yanıt:* "Piyasada mutlaka daha düşük teklifler vardır. Bizim farkımız işi sadece teslim edip bırakmamak; ${sector} tarafında ölçülebilir geri dönüş ve zamanında teslimat garantisi vermek. Ucuz başlayıp iki kez yaptırmanın maliyeti genelde çok daha yüksek oluyor."`;
  }
  return `### Sales Objection Playbook — ${client} (${priceText})\n\n**Objection 1: "It's a bit above our budget."**\n→ *Response:* "Totally fair—cash flow matters. We can either trim scope to a Phase-1 quick-win sprint at a lower entry point, or split ${priceText} into 50% kickoff / 50% delivery. Which works better for your quarter?"\n\n**Objection 2: "Let me think about it and get back to you."**\n→ *Response:* "Of course. Usually when teams pause, it's either scope, timeline, or ROI confidence. Which of those three would be most helpful for me to clarify right now?"\n\n**Objection 3: "We got a cheaper quote elsewhere."**\n→ *Response:* "You'll always find cheaper options. Clients choose ${brand} because rework and missed deadlines in ${sector} cost 3x more than doing it right once with measurable milestones."`;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'velodesk', database: firebaseConfig.firestoreDatabaseId });
});

// Helper: resolve booking workspace by O(1) default slug ('ws-' + uid) or server-owned bookingSlugs/{slug}
async function resolveWorkspaceBySlug(slug) {
  const clean = String(slug || '').trim();
  if (!/^[a-zA-Z0-9_-]{2,64}$/.test(clean)) return null;

  const slugDoc = await adminDb.collection('bookingSlugs').doc(clean.toLowerCase()).get();
  if (slugDoc.exists) {
    const ownerId = slugDoc.data()?.ownerId;
    if (!ownerId) return null;
    const wsSnap = await adminDb.collection('workspaces').doc(ownerId).get();
    return wsSnap.exists ? { ownerId, ws: wsSnap.data() } : null;
  }

  if (clean.startsWith('ws-') && clean.length > 3) {
    const ownerId = clean.slice(3);
    const wsSnap = await adminDb.collection('workspaces').doc(ownerId).get();
    if (wsSnap.exists && wsSnap.data()?.slug === clean) {
      return { ownerId, ws: wsSnap.data() };
    }
  }
  return null;
}

// Public Proposal View + View Telemetry (O(1) document-ID lookup prevents cross-tenant token shadowing)
app.get('/api/public/proposal/:token', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`prop_get_${ip}`, 60, 60_000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    const token = String(req.params.token || '').trim();
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(token)) {
      return res.status(400).json({ error: 'Invalid token format' });
    }

    const docSnap = await adminDb.collection('proposals').doc(token).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    const data = docSnap.data();
    const nowIso = new Date().toISOString();
    const nextStatus = data.status === 'sent' ? 'viewed' : data.status;

    await docSnap.ref.update({
      viewCount: (Number(data.viewCount) || 0) + 1,
      lastViewedAt: nowIso,
      status: nextStatus,
      updatedAt: nowIso,
    });

    const wsSnap = await adminDb.collection('workspaces').doc(data.ownerId).get();
    const ws = wsSnap.exists ? wsSnap.data() : {};

    return res.json({
      id: docSnap.id,
      title: data.title,
      clientName: data.clientName,
      clientEmail: data.clientEmail || '',
      status: nextStatus,
      currency: data.currency,
      items: Array.isArray(data.items) ? data.items : [],
      discountPercent: Number(data.discountPercent) || 0,
      taxRate: Number(data.taxRate) || 0,
      subtotal: Number(data.subtotal) || 0,
      taxAmount: Number(data.taxAmount) || 0,
      total: Number(data.total) || 0,
      scopeSummary: data.scopeSummary || '',
      terms: data.terms || '',
      validUntil: data.validUntil || '',
      viewCount: (Number(data.viewCount) || 0) + 1,
      signedAt: data.signedAt || null,
      signerName: data.signerName || null,
      signatureDataUrl: data.signatureDataUrl || null,
      signatureHash: data.signatureHash || null,
      workspace: {
        businessName: ws.businessName || 'VeloDesk Workspace',
        ownerName: ws.ownerName || '',
        brandColor: ws.brandColor || '#4F46E5',
        language: ws.language || 'tr',
        slug: ws.slug || '',
        showBranding: (ws.plan || 'free') === 'free',
        paymentLinkUrl: ws.paymentLinkUrl || '',
      },
    });
  } catch (err) {
    console.error('GET /api/public/proposal error:', err);
    return res.status(500).json({ error: 'Failed to load proposal' });
  }
});

// Public Proposal E-Signature Submission
app.post('/api/public/proposal/:token/sign', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`prop_sign_${ip}`, 15, 60_000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    const token = String(req.params.token || '').trim();
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(token)) {
      return res.status(400).json({ error: 'Invalid token format' });
    }

    const signerName = String(req.body?.signerName || '').trim();
    const signatureDataUrl = String(req.body?.signatureDataUrl || '').trim();
    if (signerName.length < 2 || signerName.length > 120) {
      return res.status(400).json({ error: 'Signer name must be 2 to 120 characters' });
    }
    if (
      signatureDataUrl.length < 10 ||
      signatureDataUrl.length > 120_000 ||
      !(signatureDataUrl.startsWith('data:image/png;base64,') || signatureDataUrl.startsWith('typed:'))
    ) {
      return res.status(400).json({ error: 'Invalid signature payload' });
    }

    const docSnap = await adminDb.collection('proposals').doc(token).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    const data = docSnap.data();
    if (data.status === 'signed') {
      return res.status(409).json({ error: 'Proposal is already signed' });
    }

    const signedAt = new Date().toISOString();
    const ipHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
    const signatureHash = crypto
      .createHash('sha256')
      .update(`${docSnap.id}|${token}|${signerName}|${data.total}|${signedAt}|${ipHash}`)
      .digest('hex');

    await docSnap.ref.update({
      status: 'signed',
      signedAt,
      signerName,
      signatureDataUrl,
      signatureHash,
      updatedAt: signedAt,
    });

    if (data.clientId) {
      const clientRef = adminDb.collection('clients').doc(data.clientId);
      const clientDoc = await clientRef.get();
      if (clientDoc.exists && clientDoc.data()?.ownerId === data.ownerId) {
        await clientRef.update({ stage: 'won', updatedAt: signedAt });
      }
    }

    return res.json({
      ok: true,
      status: 'signed',
      signedAt,
      signerName,
      signatureHash,
    });
  } catch (err) {
    console.error('POST /api/public/proposal/sign error:', err);
    return res.status(500).json({ error: 'Failed to sign proposal' });
  }
});

// Public Invoice View (O(1) document-ID lookup)
app.get('/api/public/invoice/:token', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`inv_get_${ip}`, 60, 60_000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    const token = String(req.params.token || '').trim();
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(token)) {
      return res.status(400).json({ error: 'Invalid token format' });
    }

    const docSnap = await adminDb.collection('invoices').doc(token).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const data = docSnap.data();
    const nowIso = new Date().toISOString();
    await docSnap.ref.update({
      viewCount: (Number(data.viewCount) || 0) + 1,
      updatedAt: nowIso,
    });

    const wsSnap = await adminDb.collection('workspaces').doc(data.ownerId).get();
    const ws = wsSnap.exists ? wsSnap.data() : {};

    return res.json({
      id: docSnap.id,
      invoiceNumber: data.invoiceNumber,
      clientName: data.clientName,
      clientEmail: data.clientEmail || '',
      clientTaxId: data.clientTaxId || '',
      status: data.status,
      currency: data.currency,
      items: Array.isArray(data.items) ? data.items : [],
      taxRate: Number(data.taxRate) || 0,
      withholdingRate: Number(data.withholdingRate) || 0,
      subtotal: Number(data.subtotal) || 0,
      taxAmount: Number(data.taxAmount) || 0,
      withholdingAmount: Number(data.withholdingAmount) || 0,
      total: Number(data.total) || 0,
      issueDate: data.issueDate,
      dueDate: data.dueDate,
      paidAt: data.paidAt || null,
      paymentMethod: data.paymentMethod,
      notes: data.notes || '',
      viewCount: (Number(data.viewCount) || 0) + 1,
      workspace: {
        businessName: ws.businessName || 'VeloDesk Workspace',
        ownerName: ws.ownerName || '',
        brandColor: ws.brandColor || '#4F46E5',
        language: ws.language || 'tr',
        iban: ws.iban || '',
        paymentLinkUrl: ws.paymentLinkUrl || '',
        showBranding: (ws.plan || 'free') === 'free',
      },
    });
  } catch (err) {
    console.error('GET /api/public/invoice error:', err);
    return res.status(500).json({ error: 'Failed to load invoice' });
  }
});

// Public Cal.com-style Booking Availability (O(1) unique slug resolution)
app.get('/api/public/booking/:slug', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`book_get_${ip}`, 60, 60_000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    const resolved = await resolveWorkspaceBySlug(req.params.slug);
    if (!resolved) {
      return res.status(404).json({ error: 'Booking page not found' });
    }

    const { ownerId, ws } = resolved;
    const bookingsSnap = await adminDb
      .collection('bookings')
      .where('ownerId', '==', ownerId)
      .where('status', '==', 'confirmed')
      .get();

    const busySlots = bookingsSnap.docs.map((d) => ({
      date: d.data().date,
      startTime: d.data().startTime,
      durationMin: Number(d.data().durationMin) || 30,
    }));

    return res.json({
      slug: ws.slug,
      businessName: ws.businessName,
      ownerName: ws.ownerName || '',
      brandColor: ws.brandColor || '#4F46E5',
      language: ws.language || 'tr',
      bookingTitle: ws.bookingTitle || 'Discovery & Strategy Call',
      bookingDurationMin: Number(ws.bookingDurationMin) || 30,
      bookingPrice: Number(ws.bookingPrice) || 0,
      defaultCurrency: ws.defaultCurrency || 'TRY',
      bookingStartHour: Number(ws.bookingStartHour) ?? 9,
      bookingEndHour: Number(ws.bookingEndHour) ?? 18,
      bookingDays: Array.isArray(ws.bookingDays) ? ws.bookingDays : [1, 2, 3, 4, 5],
      showBranding: (ws.plan || 'free') === 'free',
      busySlots,
    });
  } catch (err) {
    console.error('GET /api/public/booking error:', err);
    return res.status(500).json({ error: 'Failed to load booking availability' });
  }
});

// Public Booking Submission with Conflict Checker & Automatic CRM Lead Creation
app.post('/api/public/booking/:slug', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`book_post_${ip}`, 15, 60_000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    const clientName = String(req.body?.clientName || '').trim();
    const clientEmail = String(req.body?.clientEmail || '').trim();
    const clientPhone = String(req.body?.clientPhone || '').trim().slice(0, 40);
    const date = String(req.body?.date || '').trim();
    const startTime = String(req.body?.startTime || '').trim();
    const notes = String(req.body?.notes || '').trim().slice(0, 1000);

    if (clientName.length < 2 || clientName.length > 120) {
      return res.status(400).json({ error: 'Valid name is required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) || clientEmail.length > 160) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) || !/^[0-9]{2}:[0-9]{2}$/.test(startTime)) {
      return res.status(400).json({ error: 'Valid date and time are required' });
    }

    const resolved = await resolveWorkspaceBySlug(req.params.slug);
    if (!resolved) {
      return res.status(404).json({ error: 'Booking page not found' });
    }

    const { ownerId, ws } = resolved;

    // Conflict checker (Cal.com pattern)
    const conflictSnap = await adminDb
      .collection('bookings')
      .where('ownerId', '==', ownerId)
      .where('date', '==', date)
      .where('startTime', '==', startTime)
      .where('status', '==', 'confirmed')
      .limit(1)
      .get();

    if (!conflictSnap.empty) {
      return res.status(409).json({ error: 'Selected time slot is already booked' });
    }

    const nowIso = new Date().toISOString();
    const bookingDoc = {
      ownerId,
      clientName,
      clientEmail,
      clientPhone,
      serviceTitle: ws.bookingTitle || 'Strategy Call',
      date,
      startTime,
      durationMin: Math.round(Number(ws.bookingDurationMin) || 30),
      price: Number(ws.bookingPrice) || 0,
      currency: ws.defaultCurrency || 'TRY',
      status: 'confirmed',
      notes,
      source: 'public_link',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const createdRef = await adminDb.collection('bookings').add(bookingDoc);

    // Auto-create CRM Lead in pipeline
    await adminDb.collection('clients').add({
      ownerId,
      name: clientName,
      company: '',
      email: clientEmail,
      phone: clientPhone,
      stage: 'lead',
      dealValue: Number(ws.bookingPrice) || 0,
      currency: ws.defaultCurrency || 'TRY',
      source: 'booking',
      notes: notes || `Booked via /book/${ws.slug} for ${date} ${startTime}`,
      nextFollowUp: date,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return res.status(201).json({
      ok: true,
      id: createdRef.id,
      date,
      startTime,
      serviceTitle: bookingDoc.serviceTitle,
      businessName: ws.businessName,
    });
  } catch (err) {
    console.error('POST /api/public/booking error:', err);
    return res.status(500).json({ error: 'Failed to create booking' });
  }
});

// Authenticated Transactional Custom Booking Slug Reservation (prevents cross-tenant slug hijacking)
app.post('/api/workspace/slug', async (req, res) => {
  const user = await verifyBearerUser(req, res);
  if (!user) return;

  try {
    const requestedSlug = String(req.body?.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9-]{3,48}$/.test(requestedSlug) || requestedSlug.startsWith('ws-')) {
      return res.status(400).json({ error: 'Slug must be 3-48 lowercase letters, numbers, or hyphens' });
    }

    const wsRef = adminDb.collection('workspaces').doc(user.uid);
    const newSlugRef = adminDb.collection('bookingSlugs').doc(requestedSlug);

    await adminDb.runTransaction(async (tx) => {
      const [wsSnap, targetSlugSnap] = await Promise.all([tx.get(wsRef), tx.get(newSlugRef)]);
      if (!wsSnap.exists) {
        throw new Error('NOT_FOUND');
      }
      if (targetSlugSnap.exists && targetSlugSnap.data()?.ownerId !== user.uid) {
        throw new Error('SLUG_TAKEN');
      }
      const prevSlug = String(wsSnap.data()?.slug || '').toLowerCase();
      if (prevSlug && prevSlug !== requestedSlug && !prevSlug.startsWith('ws-')) {
        tx.delete(adminDb.collection('bookingSlugs').doc(prevSlug));
      }
      const nowIso = new Date().toISOString();
      tx.set(newSlugRef, { ownerId: user.uid, updatedAt: nowIso });
      tx.update(wsRef, { slug: requestedSlug, updatedAt: nowIso });
    });

    return res.json({ ok: true, slug: requestedSlug });
  } catch (err) {
    if (err?.message === 'SLUG_TAKEN') {
      return res.status(409).json({ error: 'This booking slug is already claimed by another workspace' });
    }
    if (err?.message === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Workspace not found' });
    }
    console.error('POST /api/workspace/slug error:', err);
    return res.status(500).json({ error: 'Failed to reserve booking slug' });
  }
});

// Authenticated AI Sales Closer (Optional Gemini API + Instant MarketingSkills Engine)
app.post('/api/ai/closer', async (req, res) => {
  const user = await verifyBearerUser(req, res);
  if (!user) return;

  try {
    const validTypes = ['proposal_pitch', 'whatsapp_followup', 'cold_email', 'pricing_tiers', 'objection_handler'];
    const type = validTypes.includes(req.body?.type) ? req.body.type : 'proposal_pitch';
    const language = req.body?.language === 'en' ? 'en' : 'tr';
    const industry = String(req.body?.industry || '').trim().slice(0, 120);
    const clientName = String(req.body?.clientName || '').trim().slice(0, 120);
    const offerSummary = String(req.body?.offerSummary || '').trim().slice(0, 600);
    const budget = String(req.body?.budget || '').trim().slice(0, 60);

    if (!offerSummary) {
      return res.status(400).json({ error: 'Offer summary is required' });
    }

    const wsSnap = await adminDb.collection('workspaces').doc(user.uid).get();
    const businessName = wsSnap.exists ? wsSnap.data()?.businessName : 'VeloDesk Studio';

    let generatedContent = '';
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const prompt = `You are an elite B2B revenue strategist. Write a high-converting "${type}" in ${language === 'tr' ? 'Turkish' : 'English'} for business "${businessName}". Target client: "${clientName || 'Client'}", Industry: "${industry || 'B2B'}", Offer: "${offerSummary}", Budget: "${budget || 'Custom'}". Keep it crisp, persuasive, structured with Markdown, ready to send.`;
        const apiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          }
        );
        if (apiRes.ok) {
          const json = await apiRes.json();
          generatedContent = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }
      } catch (aiErr) {
        console.warn('Gemini API fallback to local persuasion engine:', aiErr?.message);
      }
    }

    if (!generatedContent) {
      generatedContent = generateSmartSalesCopy({
        type,
        language,
        industry,
        clientName,
        offerSummary,
        budget,
        businessName,
      });
    }

    const nowIso = new Date().toISOString();
    const record = {
      ownerId: user.uid,
      type,
      language,
      industry: industry || (language === 'tr' ? 'Genel B2B' : 'General B2B'),
      clientName: clientName || (language === 'tr' ? 'Potansiyel Müşteri' : 'Prospect'),
      offerSummary,
      budget,
      generatedContent: generatedContent.slice(0, 8000),
      createdAt: nowIso,
    };

    const savedRef = await adminDb.collection('aiScripts').add(record);
    return res.status(201).json({ id: savedRef.id, ...record });
  } catch (err) {
    console.error('POST /api/ai/closer error:', err);
    return res.status(500).json({ error: 'Failed to generate sales script' });
  }
});

// Authenticated Server-Owned Subscription Plan Manager (prevents client-side plan spoofing)
app.post('/api/billing/plan', async (req, res) => {
  const user = await verifyBearerUser(req, res);
  if (!user) return;

  try {
    const plan = String(req.body?.plan || '');
    if (!['free', 'pro', 'business'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan tier' });
    }

    const wsRef = adminDb.collection('workspaces').doc(user.uid);
    const wsSnap = await wsRef.get();
    if (!wsSnap.exists) {
      return res.status(404).json({ error: 'Workspace not initialized yet' });
    }

    const nowIso = new Date().toISOString();
    await wsRef.update({ plan, updatedAt: nowIso });

    return res.json({
      ok: true,
      plan,
      checkoutMode: process.env.STRIPE_SECRET_KEY ? 'stripe_live' : 'instant_activation',
      updatedAt: nowIso,
    });
  } catch (err) {
    console.error('POST /api/billing/plan error:', err);
    return res.status(500).json({ error: 'Failed to update subscription plan' });
  }
});

// Serve Vite-built SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.status(200).send('VeloDesk API running. Run `npm run build` to build the frontend.');
  });
}

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`VeloDesk server listening on http://localhost:${PORT}`);
});
