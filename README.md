# VeloDesk — All-in-One Client Revenue OS

**VeloDesk**, freelancer'lar, ajanslar, danışmanlar, klinikler ve KOBİ'ler için **Teklif + Dijital E-İmza + Çoklu Para Birimli Fatura (KDV/Stopaj) + Çakışma Kontrollü Randevu + CRM Boru Hattı + AI Satış Kapatıcı** süreçlerini tek bir ticari SaaS platformunda birleştirir.

## GitHub Açık Kaynak Mimari İlhamları (%100 Ticari Güvenli Yeniden Uygulama)

VeloDesk, GitHub'daki en başarılı açık kaynak SaaS mimarilerinin en güçlü desenlerini temiz, özgün ve ticari kullanıma hazır tek bir kod tabanında birleştirir:

| Katman | İlham Kaynağı | VeloDesk Uygulaması |
|---|---|---|
| **Akıllı Randevu & Müsaitlik** | `calcom/cal.diy` (MIT) | Çalışma gün/saat yapılandırması, `/book/:slug` paylaşılabilir sayfa, sunucu taraflı çakışma kontrolü ve otomatik CRM adayı oluşturma |
| **Teklif & Dijital E-İmza** | `documenso` mimarisi | HTML5 Canvas & yazılı dijital imza, sunucu taraflı **SHA-256 doğrulama sertifikası**, imzalandıktan sonra kilitlenen belge bütünlüğü |
| **Fatura & Nakit Akışı** | `midday-ai/midday` & `invoiceninja` mimarisi | `TRY (₺) / USD ($) / EUR (€)` çoklu para birimi, **KDV + Stopaj** hesaplama, yazdırılabilir PDF fatura portalı (`/i/:token`), CSV muhasebe dışa aktarımı |
| **CRM Boru Hattı** | `twentyhq/twenty` mimarisi | 5 aşamalı Kanban satış boru hattı ve teklif imzalandığında otomatik `Won` geçişi |
| **Link Takibi & Viral Büyüme** | `dubinc/dub` mimarisi | Müşteri teklif/fatura linklerinde gerçek zamanlı açılma sayacı ve Ücretsiz planda *"Powered by VeloDesk"* PLG büyüme rozeti |
| **AI Satış Kapatıcı** | `coreyhaines31/marketingskills` (MIT) | Türkçe & İngilizce teklif özeti, 3 katmanlı fiyat çapalama, WhatsApp 3 adımlı takip serisi, soğuk e-posta ve fiyat itirazı yanıtları (isteğe bağlı `GEMINI_API_KEY` ile canlı LLM desteği) |
| **SaaS Plan & Ödeme Katmanı** | `wasp-lang/open-saas` & `polarsource/polar` (MIT/Apache) | Starter (Ücretsiz) / Pro (₺499 / $19) / Business (₺1.299 / $49) kullanım limitleri, sunucu doğrulamalı plan yükseltme ve Stripe/iyzico/IBAN tahsilat bağlantıları |

## Geliştirme & Çalıştırma

```bash
bun install
bun run build
npm start
```

### İsteğe Bağlı Ortam Değişkenleri (Canlı Ödeme & Yapay Zeka)

- `GEMINI_API_KEY`: Tanımlandığında **AI Satış Kapatıcı** canlı Gemini 2.5 Flash modelini kullanır; tanımlı değilse yerleşik ikna/satış motoru sıfır maliyetle çalışır.
- `STRIPE_SECRET_KEY`: Canlı Stripe abonelik oturumlarını bağlamak için sunucu tarafında hazır ödeme katmanı.
