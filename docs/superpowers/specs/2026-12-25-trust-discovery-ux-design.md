# Trust, Discovery & Language UX — Detailed Plan

**Date:** 2026-12-25
**Status:** Draft — agency owner (Vikash Kushwaha) के जवाब आने के बाद final होगा
**Owner questions:** [`docs/OWNER_QUESTIONS.md`](../../OWNER_QUESTIONS.md)

## Ground rules (पहले से site की policy)

- **Zero fabrication:** कोई नकली review, नकली number या नकली photo नहीं। जिस चीज़ का data नहीं है, वो section **अपने-आप छुप जाएगा** (empty state में page टूटेगा नहीं)।
- Owner का phone, exact address, internal unit details public नहीं होंगे।
- हर नया section mobile-first (360px width) design होगा, फिर desktop।
- Performance: map और भारी चीज़ें lazy-load होंगी, ताकि Lighthouse score न गिरे।

---

## Phase 1 — Trust (भरोसा) · लगभग 1.5 दिन

### 1.1 Trust stats strip
- **कहाँ:** Homepage पर hero के ठीक नीचे, search bar वाले section से पहले। पतली सफ़ेद पट्टी, 3-4 boxes।
- **क्या:** उदाहरण: `12+ साल अनुभव` · `300+ families helped` · `8 Central Mumbai localities` · `MahaRERA Registered Agent`
- **Data कहाँ से:** `site_settings` table में नए columns (`years_experience`, `deals_closed`, `families_served`)। Admin → Settings से edit होंगे।
- **Rule:** जो value खाली है वो box नहीं दिखेगा। MahaRERA box सिर्फ तब दिखेगा जब `maharera_agent_id` भरा हो (link: MahaRERA verification page)।

### 1.2 Client testimonials
- **कहाँ:** Homepage पर "Featured Properties" के बाद, "Explore Localities" से पहले। Mobile पर swipe carousel, desktop पर 3 columns।
- **Card में:** client का नाम (या "R. Shah"), locality, खरीदा/बेचा/किराया, review text, ⭐ rating (अगर Google से है), source badge ("Google Review" / "WhatsApp")।
- **नीचे:** "Google पर सभी reviews देखें →" button (Google Business Profile link)।
- **Data:** नया `testimonials` table: `client_name, locality, deal_type, quote, rating, source, source_url, photo_path (optional), consent_confirmed, is_published, display_order`। Admin में नया "Testimonials" CRUD page बनेगा।
- **Consent:** admin form में "Client ने publish की अनुमति दी है" checkbox ज़रूरी होगा, बिना इसके publish नहीं होगा।
- 0 published testimonials → section छुप जाएगा।
- **SEO:** schema.org `Review` markup **नहीं** लगाएँगे (Google self-serving reviews को penalize करता है), सिर्फ visual।

### 1.3 Owner intro ("Meet your advisor")
- **कहाँ:** Homepage पर अभी का "Speak directly with Vikash Kushwaha" section ही upgrade होगा। About page पर भी बड़ा version।
- **क्या:** owner की professional photo (बाईं तरफ), 3-4 लाइन परिचय, भाषाएँ जो बोलते हैं, specialisation, MahaRERA ID, और "WhatsApp करें" / "Call करें" buttons।
- Photo नहीं मिली तो initials वाला navy-gold avatar दिखेगा।

---

## Phase 2 — Property page · लगभग 1.5 दिन

> Note: site-visit booking form property page पर **पहले से है** (`leadType="site_visit"`)। उसे बस बेहतर करेंगे।

### 2.1 Locality map
- **कहाँ:** "Connectivity Details" के ठीक नीचे, नया "Location" section।
- **क्या:** locality-level map (exact building नहीं, privacy के लिए)। पास के station / landmark लिखे होंगे।
- **Performance:** पहले static placeholder + "Map देखें" button दिखेगा, click करने पर ही Google Maps iframe load होगा।
- **Data:** `localities` table में `map_embed_url` (या `latitude/longitude`) column। Admin → Localities से भरा जाएगा। खाली → section छुपेगा।
- Locality pages (`/properties-in-parel/` आदि) पर भी यही map।

### 2.2 Similar properties
- **कहाँ:** property page पर main content के बाद, footer से पहले, पूरी चौड़ाई में "इसी तरह की और properties" heading के साथ 3 cards।
- **Logic:** पहले same locality + same listing type + price ±25%; कम मिलें तो same locality कोई भी; फिर भी कम तो पास की localities। Current property और sold/rented properties बाहर।
- मौजूदा `PropertyCard` component reuse होगा (shortlist/compare भी चलेगा)।

### 2.3 Mobile sticky action bar (property-aware)
- **कहाँ:** मौजूदा `MobileCtaBar` property page पर context बदलेगा: `📞 Call` · `💬 WhatsApp` · `📅 Visit Book करें`।
- WhatsApp message में property ref code + link अपने-आप जाएगा।
- "Visit Book करें" दबाने पर page site-visit form तक scroll होगा और date field focus होगा।

### 2.4 Site-visit form improvements
- ✅ पिछली तारीख़ चुनना बंद कर दिया।
- Time slots: **मौजूदा ही रहेंगे** (10–12, 12–2, 2–4, 4–6:30), user ने 2026-12-25 को तय किया।
- Submit के बाद: "Request मिल गई" + WhatsApp पर confirm करने का button।

---

## Phase 3 — Search & discovery · लगभग 1 दिन

### 3.1 Active filter chips
- **कहाँ:** `/buy/`, `/resale/`, `/residential/` आदि listing pages पर results grid के ऊपर।
- **क्या:** `Parel ✕` `2 BHK ✕` `₹1–2 Cr ✕` `Clear all`। हर ✕ बस वही filter हटाएगा।
- साथ में result count: "14 properties मिलीं"।

### 3.2 Empty state → requirement CTA
- कोई result नहीं → illustration + "अभी listed नहीं है, पर हम ढूँढ देंगे" + requirement form (`/property-requirement/`) जिसमें चुने गए filters **पहले से भरे** होंगे + WhatsApp button।
- साथ में "Filters थोड़े ढीले करें" suggestion (जैसे price range बढ़ाएँ)।

### 3.3 Recently viewed
- `localStorage` में आख़िरी 6 देखी गई properties (login नहीं चाहिए, server पर कुछ नहीं जाता)।
- **कहाँ:** Homepage पर Featured के ऊपर छोटी row (सिर्फ returning visitor को दिखेगी) + property page पर similar properties के नीचे।
- Consent banner policy के हिसाब से: ये functional storage है, analytics नहीं।

---

## Phase 4 — भाषा और NRI · लगभग 2–3 दिन (सबसे बड़ा काम)

### 4.1 हिंदी (और बाद में मराठी) version
- **Structure:** English URLs वैसे ही रहेंगे; हिंदी `/hi/...` पर (जैसे `/hi/buy/`)। Header में `EN | हिं` toggle।
- **क्या translate होगा:** पूरा UI (menus, buttons, labels, forms, FAQ, static pages)।
- **क्या नहीं (पहले चरण में):** property titles/descriptions और blog। ये English में ही रहेंगे जब तक admin हिंदी text न डाले (admin form में optional `title_hi`, `description_hi` fields बाद में)।
- **SEO:** हर page पर `hreflang` tags, sitemap में दोनों versions।
- Translation: मैं draft बनाऊँगा, **owner/native speaker review ज़रूरी**।

### 4.2 NRI currency display
- Property price के नीचे छोटा: `≈ $1,20,000 · ≈ AED 4.4 L` (selector से USD / AED / GBP / SGD चुन सकें)।
- Rate admin settings में (manually update) + "Approx., indicative only" disclaimer। कोई live API नहीं (cost/reliability)।
- NRI page और property page दोनों पर।

---

## Phase 5 — Launch content checklist (owner की तरफ़ से)

- [ ] सभी `DEMO` properties हटाना / unpublish करना
- [ ] हर listing की कम से कम 5 असली photos (cover photo landscape)
- [ ] हर locality का map link
- [ ] Testimonials (consent के साथ)
- [ ] Owner photo + bio
- [ ] MahaRERA agent ID, office address, business hours (settings)

---

## सुझाया गया क्रम

| Order | काम | Effort | Owner input चाहिए? |
|---|---|---|---|
| 1 | Phase 2.2 Similar properties, 3.1 Chips, 3.2 Empty state | ~1 दिन | नहीं, तुरंत शुरू हो सकता है |
| 2 | Phase 2.3 Sticky bar, 2.4 Visit form | ~0.5 दिन | time slots / बंद दिन |
| 3 | Phase 3.3 Recently viewed | ~0.5 दिन | नहीं |
| 4 | Phase 1 Trust (stats, testimonials, owner intro) | ~1.5 दिन | हाँ, data चाहिए |
| 5 | Phase 2.1 Maps | ~0.5 दिन | map links |
| 6 | Phase 4.2 Currency | ~0.5 दिन | currencies, rate |
| 7 | Phase 4.1 Hindi/Marathi | ~2–3 दिन | translation review |

हर phase के बाद tests + `astro check` + `validate:seo` चलेंगे, और phase पूरा होने पर ही commit होगा।
