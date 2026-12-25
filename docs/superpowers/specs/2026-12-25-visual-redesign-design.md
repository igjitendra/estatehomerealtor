# Visual & UX Redesign — Professional, Attractive, Mobile-first

**Date:** 2026-12-25
**Status:** Draft — user review pending
**Related:** [Trust & discovery plan](./2026-12-25-trust-discovery-ux-design.md) · [Owner questions](../../OWNER_QUESTIONS.md)

> लक्ष्य: site पहली नज़र में **premium Mumbai real-estate advisory** जैसी लगे, mobile पर 3 tap में property तक पहुँचें, और हर page पर साफ़ दिखे कि अगला कदम क्या है (WhatsApp / Call / Visit)।

---

## 0. अभी की स्थिति (screenshots से audit, 390px mobile और 1366px desktop)

### ✅ जो अच्छा है, वही रखेंगे
- Navy + gold + cream का palette और Lora (serif) + Plus Jakarta Sans का font pair: premium और भरोसेमंद लगता है।
- Hero में dark skyline photo, साफ़ headline।
- Sticky mobile bar (Call/WhatsApp), बड़े tap targets, अच्छा contrast।

### ⚠️ जो कमज़ोर है
| # | समस्या | कहाँ |
|---|---|---|
| A1 | **Mobile hero बहुत लंबा:** 3 full-width buttons (WhatsApp, Call, EMI) के बाद search आता है। Search पहली screen से नीचे चला जाता है। | Home |
| A2 | **Mobile search में 4 dropdowns एक के नीचे एक**, और tabs कट जाते हैं ("Resale Fl…")। | Home, listing pages |
| A3 | **Listing page (/buy/) पर पूरा filter form results से पहले:** mobile पर ~1000px scroll करके results दिखते हैं। | Listing pages |
| A4 | **Stats strip कमज़ोर:** "Direct", "100%" जैसे vague numbers; mobile पर बिना styling के 2×2। | Home |
| A5 | **Homepage पर ~13 sections, ज़्यादातर text-only cards.** सब एक जैसे दिखते हैं, rhythm नहीं है, पेज लंबा और थकाऊ लगता है। | Home |
| A6 | **Locality cards में photo नहीं.** 8 text boxes एक जैसे दिखते हैं। | Home, locality pages |
| A7 | **Owner card पर interior की stock photo**, owner की photo नहीं। Inner pages के hero सिर्फ़ navy text block हैं। | About, inner pages |
| A8 | Labels / helper text 11–12px: mobile पर पढ़ने में मुश्किल। | Cards, forms |
| A9 | Cards के corners मिले-जुले (`rounded-md` और `rounded-xl` दोनों), shadows inconsistent। | Global |
| A10 | Testimonials, असली photos, owner face नहीं: emotional trust कम है। | Global |

---

## 1. Design direction: "Quiet Luxury, Honest Advice"

- **Feel:** Taj/Lodha brochure जैसा calm और premium, पर दिखावटी नहीं। ज़्यादा white space, कम पर बड़ी photos, एक section में एक ही मुख्य बात।
- **Colours:** मौजूदा palette ही रहेगा, बस इस्तेमाल का नियम तय होगा:
  - Navy `#0b192c`: headings, primary buttons, dark sections (पूरे page पर ज़्यादा से ज़्यादा 3 dark bands)
  - Gold `#a68446`: सिर्फ़ accents (eyebrow text, underline, icons, 1 highlight button)। बड़े backgrounds पर नहीं।
  - Cream / Sand: sections को बारी-बारी (cream → white → sand) ताकि rhythm बने।
  - WhatsApp green सिर्फ़ WhatsApp buttons पर।
- **Photography:** हर बड़े section में एक असली photo (property, locality street/skyline, owner)। Stock सिर्फ़ licensed हो और उस पर "Illustrative" लिखा हो (मौजूदा नियम)।

## 2. Design system (पहले यही, बाकी सब इसी पर बनेगा)

| Token | अभी | नया |
|---|---|---|
| Body text | 15–16px | **16px mobile / 17px desktop**, line-height 1.65 |
| Small label minimum | 11px | **13px** (uppercase eyebrow 12px + letter-spacing) |
| Headings | असंगत | H1 36/56px, H2 28/40px, H3 20/24px (mobile/desktop) |
| Radius | md + xl मिले-जुले | **Cards 14px, buttons 10px, chips full** |
| Shadow | random | 3 levels: `sm` (cards), `md` (hover), `lg` (modals/sticky bars) |
| Section spacing | 64–80px | Mobile 56px, desktop 96px, एक जैसा |
| Container | ठीक | 1200px max, mobile padding 20px |
| Icons | मिले-जुले | एक ही set (1.75 stroke line icons), 20/24px |
| Motion | लगभग नहीं | Scroll पर हल्का fade-up (200ms), card hover lift; `prefers-reduced-motion` पर बंद |

**Button hierarchy (हर section में एक ही primary):** Primary (navy) → Secondary (outline) → Text link (gold underline)। WhatsApp = अलग green style।

**नए shared components:** `SectionHeader` (eyebrow + H2 + subtitle + right link), `IconFeature`, `StatTile`, `ImageCard`, `Accordion`, `BottomSheet` (mobile filters), `Carousel` (scroll-snap, बिना library), `Toast`।

---

## 3. Global components

### 3.1 Header
- **Desktop:** ऊपर की पतली top-bar (phone · email · Compare) वैसी ही; नीचे logo + menu। Menu छोटा करेंगे: `Buy ▾` (Resale, New Projects, Ready to Move, Under Construction, Commercial) · `Sell` · `NRI` · `Localities ▾` · `Guides` · `About` · `Contact` + **WhatsApp** button।
- **Scroll पर:** header पतला (72→60px) हो जाए, हल्की shadow आए।
- **Mobile menu:** पूरी screen की sheet। ऊपर बड़े links, नीचे "Call / WhatsApp" buttons और office hours।

### 3.2 Footer
- 4 columns: (1) logo, 2 लाइन परिचय, MahaRERA ID; (2) Properties; (3) Localities; (4) Contact + hours + छोटा map link।
- सबसे नीचे disclaimer और legal links।
- Mobile पर columns accordion में (अभी footer बहुत लंबा है)।

### 3.3 Mobile sticky bar
- मौजूदा Call · WhatsApp (+ property page पर Visit) रहेगा।
- Scroll down पर छुप जाए, scroll up पर वापस आए, ताकि content ढके नहीं।
- Compare bar खुला हो तो उसके ऊपर stack हो, overlap न हो।

### 3.4 Inner page hero (About, NRI, Sell, Contact, Guides…)
- अभी: सादा navy box। **नया:** बाईं तरफ़ text, दाईं तरफ़ photo (mobile पर photo ऊपर, 16:9), नीचे breadcrumb। हर page की अलग photo।

---

## 4. Homepage: नया क्रम (13 → 10 sections)

```
┌──────────────────────────────────────────────┐
│ 1  HERO + SEARCH                              │ dark
│ 2  TRUST STRIP                                │ white
│ 3  FEATURED PROPERTIES (carousel)             │ cream
│ 4  BROWSE BY TYPE (6 tiles)                   │ white
│ 5  LOCALITIES (photo cards)                   │ sand
│ 6  TESTIMONIALS                               │ white   (data हो तभी)
│ 7  MEET YOUR ADVISOR + HOW IT WORKS           │ dark
│ 8  SELL  |  NRI (split cards)                 │ cream
│ 9  GUIDES & TOOLS (EMI, Compare, blog)        │ white
│ 10 FAQ  +  FINAL CTA                          │ sand → dark band
└──────────────────────────────────────────────┘
```

| # | Section | Desktop | Mobile | Fix |
|---|---|---|---|---|
| 1 | **Hero + Search** | बाईं तरफ़ headline + 2 buttons (WhatsApp primary, Call outline)। Search card hero के नीचे overlap करते हुए। | Headline छोटी ("Central Mumbai में सही घर, ईमानदार सलाह के साथ")। 2 buttons **एक line में आधे-आधे**। Search में सिर्फ़ **Locality + BHK + Search**, बाकी "More filters"। Tabs horizontal scroll, किनारे पर fade। EMI button hero से हटकर section 9 में। | A1, A2 |
| 2 | **Trust strip** | 4 StatTiles: icon + बड़ा number + label। | 2×2 grid, हर tile card style में, centered। | A4 |
| 3 | **Featured properties** | 3 cards + arrows; "सभी properties देखें"। Data न हो तो मौजूदा "Pocket matcher" fallback। | Swipe carousel (1.15 card दिखे ताकि swipe का इशारा मिले)। | A5 |
| 4 | **Browse by type** | 6 tiles (3×2): icon, title, "24 listings" count। | **2-column compact grid** (अभी 6 लंबी rows हैं)। Description छुपेगी, सिर्फ़ icon + title। | A5 |
| 5 | **Localities** | 4×2 photo cards: photo ऊपर, नाम + 1 लाइन + "Listings देखें"। Hover पर photo zoom। | Horizontal swipe, बड़ी cards। | A6 |
| 6 | **Testimonials** | 3 quote cards + Google rating badge। | Swipe carousel। 0 reviews → section छुपा। | A10 |
| 7 | **Advisor + process** | बाईं तरफ़ owner photo + परिचय + MahaRERA badge + buttons; दाईं तरफ़ 4-step **timeline** (01→04 vertical line से जुड़े)। | Photo ऊपर गोल, फिर text, फिर timeline। | A7 |
| 8 | **Sell / NRI** | 2 बड़े image cards आमने-सामने (photo background + overlay text + 1 button)। | एक के नीचे एक। | A5 |
| 9 | **Guides & tools** | बाईं तरफ़ 3 latest guides (image cards), दाईं तरफ़ EMI calculator mini-widget + Compare। | Guides carousel, tools 2 छोटे cards। | A5 |
| 10 | **FAQ + final CTA** | FAQ accordion (6 सवाल) + नीचे dark band: "आज ही बात करें" + WhatsApp/Call/Requirement। | वैसा ही, full width। | — |

---

## 5. Listing pages (`/buy/`, `/resale/`, `/commercial/`, locality pages)

```
Mobile                              Desktop
┌───────────────────────┐          ┌──────────┬─────────────────────────┐
│ H1 + 1 line intro     │          │ FILTERS  │ H1 · 14 results · Sort ▾ │
│ [🔍 Filters (3)] [Sort▾]│ sticky   │ (sticky  │ [chips ✕ ✕ ✕] Clear all  │
│ chips ✕ ✕ ✕           │          │  sidebar)│ ┌────┐┌────┐┌────┐       │
│ ┌───────────────────┐ │          │          │ │card││card││card│       │
│ │ card              │ │          │          │ └────┘└────┘└────┘       │
│ └───────────────────┘ │          │          │ pagination                │
└───────────────────────┘          └──────────┴─────────────────────────┘
```
- **Mobile:** पूरा filter form हटाकर एक sticky **"Filters (3)"** button लगेगा, जो नीचे से **bottom sheet** खोले (Apply / Reset)। Results पहली screen पर ही दिखेंगे। (A3)
- **Desktop:** बाईं तरफ़ sticky filter sidebar, दाईं तरफ़ results।
- Hero banner छोटा (अभी बहुत ऊँचा)।
- Card upgrade: photo पर "1/8" photo count, ₹/sq ft, RERA ✓ badge, "Save ♡" icon ऊपर-दाएँ कोने में।
- Loading पर skeleton cards; empty state (बन चुका है)।

## 6. Property detail page

```
Desktop
┌──────────────────────────────────────────────────────┐
│ Breadcrumb                                            │
│ ┌──────────────────┬────────┬────────┐               │
│ │                  │  img   │  img   │  Gallery      │
│ │    BIG IMAGE     ├────────┼────────┤  mosaic       │
│ │                  │  img   │ +12 📷 │               │
│ └──────────────────┴────────┴────────┘               │
│ Title · Locality · RERA ✓       ♡ Save   ↗ Share      │
│ ₹2.4 Cr  (₹28,500/sq ft)                              │
│ [🛏 2 BHK] [📐 840 sq ft] [🔑 Ready] [🚗 1 Parking]     │
│ ─ Overview · Amenities · Floor plan · Location · EMI ─│ sticky tabs
│ content sections...                │ STICKY SIDEBAR   │
│                                    │ price + WhatsApp │
│                                    │ Call · Visit form│
│ Similar properties                                    │
│ Recently viewed                                       │
└──────────────────────────────────────────────────────┘
```
- **Gallery:** desktop पर mosaic (1 बड़ी + 4 छोटी, "+N photos")। Mobile पर full-width swipe carousel, "3 / 12" counter, tap करने पर fullscreen।
- **Key facts bar:** title के नीचे icon chips (BHK, carpet, possession, parking, floor)।
- **₹/sq ft** price के साथ (calculation पहले से `compare.ts` में है)।
- **Sticky section tabs:** Overview · Amenities · Floor plan · Location · EMI; scroll के साथ active tab बदलेगा।
- **Desktop sidebar sticky:** scroll करते हुए भी enquiry दिखे।
- Amenities icons के साथ grid में (अभी सिर्फ़ text list)।
- Location section (map, owner से link आने पर)।

## 7. Inner pages

| Page | नया layout |
|---|---|
| **About** | Hero में owner photo + quote। "हमारी कहानी" (2 paragraph + साल वाली timeline)। Principles 4 icon tiles (2×2)। Stats strip। Testimonials। CTA band। |
| **NRI** | Hero: skyline photo + "दुनिया में कहीं से भी Mumbai में घर"। Countries strip (flags/time zones)। 4 services icon grid (PoA, video visit, legal, rent mgmt)। Process timeline। NRI FAQ। Form। |
| **Sell** | Hero के साथ ही "Free valuation" form (form ऊपर ही)। "क्यों हमारे साथ बेचें" 3 points। Process 4 steps। Privacy promise। |
| **Contact** | 3 contact cards (Call, WhatsApp, Email) बड़े icons के साथ। Office address + map + hours। Form। |
| **Guides/Blog** | पहला post बड़ा featured card, बाकी grid। हर card में image, category, "5 min read"। Post page: reading progress bar, table of contents, ऊपर author box, नीचे related posts + CTA। |
| **Calculators** | Tabs: EMI · Stamp duty · Affordability। Result बड़े number और छोटे chart के साथ। |
| **404** | Friendly illustration + search + popular localities links। |

## 8. Forms और micro-interactions
- **Inputs:** 48px ऊँचे, label हमेशा ऊपर, error message field के नीचे लाल रंग में (icon के साथ)।
- **Submit:** button में spinner; success पर form की जगह ✓ screen ("धन्यवाद! 2 घंटे में reply") + WhatsApp button।
- **Toast:** "Shortlist में जोड़ा", "Link copied"।
- **Images:** लोड होते समय blur/colour placeholder, फिर fade-in; हर image में width/height (layout shift न हो)।
- **Focus ring:** gold, keyboard users के लिए साफ़।

## 9. Quality budget (हर phase पर check)
- Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, SEO 100।
- LCP < 2.5s, CLS < 0.1; hero image AVIF/WebP, `srcset`।
- Contrast WCAG AA; tap targets ≥ 44px।
- 360px, 390px, 768px, 1366px पर screenshot review।
- कोई नई JS library नहीं (carousel, bottom sheet, accordion सब native/CSS)।

---

## 10. Phases

| Phase | काम | Effort | Owner से क्या चाहिए |
|---|---|---|---|
| **R1. Design system** | Tokens, typography, buttons, cards, SectionHeader, icons; पूरे site पर एक जैसा | 1 दिन | — |
| **R2. Header, footer, mobile bar** | 3.1–3.3 | 0.5 दिन | — |
| **R3. Homepage** | Section 4 का नया क्रम और design | 1.5 दिन | Locality photos (या licensed stock की मंज़ूरी), owner photo |
| **R4. Listing pages** | Bottom-sheet filters, sidebar, card upgrade | 1 दिन | — |
| **R5. Property page** | Gallery, facts bar, sticky tabs, sidebar | 1 दिन | — |
| **R6. Inner pages** | About, NRI, Sell, Contact, Blog, Calculators, 404 | 1.5 दिन | Owner photo, office photo |
| **R7. Polish + QA** | Motion, forms, Lighthouse, सभी screen sizes | 0.5 दिन | — |

**कुल ≈ 7 दिन।** R1, R2, R4 और R5 photos के बिना भी शुरू हो सकते हैं। जहाँ photo नहीं होगी, वहाँ navy-gold placeholder रहेगा, जिसे बाद में बदल देंगे।

**सुझाया क्रम:** R1 → R2 → R4 → R5 → R3 → R6 → R7। Conversion पर असर डालने वाले pages पहले होंगे; homepage तब बनेगा जब photos आ जाएँ।
