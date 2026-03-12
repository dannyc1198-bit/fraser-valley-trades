#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const TRADES = [
  { slug: 'roofers', name: 'Roofers', desc: 'roofing contractors', services: 'roof repair, replacement, installation, inspections, and gutter work' },
  { slug: 'plumbers', name: 'Plumbers', desc: 'plumbing professionals', services: 'pipe repair, drain cleaning, hot water tank installation, and emergency plumbing' },
  { slug: 'electricians', name: 'Electricians', desc: 'licensed electricians', services: 'panel upgrades, rewiring, EV charger installation, and lighting' },
  { slug: 'hvac-technicians', name: 'HVAC Technicians', desc: 'heating and cooling specialists', services: 'heat pump installation, furnace repair, AC units, and ductwork' },
  { slug: 'deck-builders', name: 'Deck Builders', desc: 'deck and fencing contractors', services: 'composite decks, cedar fences, pergolas, and railings' },
  { slug: 'concrete-contractors', name: 'Concrete Contractors', desc: 'concrete specialists', services: 'driveways, foundations, stamped concrete, patios, and retaining walls' },
  { slug: 'painters', name: 'Painters', desc: 'professional painters', services: 'interior painting, exterior painting, cabinet refinishing, and staining' },
  { slug: 'landscapers', name: 'Landscapers', desc: 'landscaping professionals', services: 'lawn care, garden design, irrigation, hardscaping, and tree services' },
  { slug: 'renovation-contractors', name: 'Renovation Contractors', desc: 'general renovation experts', services: 'kitchen renovations, bathroom remodels, basement finishing, and home additions' },
  { slug: 'flooring-installers', name: 'Flooring Installers', desc: 'flooring specialists', services: 'hardwood, laminate, tile, vinyl plank, and carpet installation' },
];

const CITIES = [
  { slug: 'langley', name: 'Langley', pop: '132,000', note: 'one of the fastest-growing communities in Metro Vancouver' },
  { slug: 'abbotsford', name: 'Abbotsford', pop: '153,000', note: 'the largest city in the Fraser Valley' },
  { slug: 'chilliwack', name: 'Chilliwack', pop: '93,000', note: 'a rapidly expanding city surrounded by mountains' },
  { slug: 'mission', name: 'Mission', pop: '42,000', note: 'a charming community along the Fraser River' },
  { slug: 'maple-ridge', name: 'Maple Ridge', pop: '82,000', note: 'a family-friendly community with mountain views' },
  { slug: 'surrey', name: 'Surrey', pop: '568,000', note: "BC's second-largest city with booming development" },
  { slug: 'white-rock', name: 'White Rock', pop: '21,000', note: 'a beautiful seaside community with heritage homes' },
  { slug: 'delta', name: 'Delta', pop: '108,000', note: 'a diverse community spanning Ladner, Tsawwassen, and North Delta' },
  { slug: 'pitt-meadows', name: 'Pitt Meadows', pop: '19,000', note: 'a tight-knit community near the Pitt River' },
  { slug: 'aldergrove', name: 'Aldergrove', pop: '16,000', note: 'a growing rural community in the Township of Langley' },
  { slug: 'fort-langley', name: 'Fort Langley', pop: '4,000', note: "the 'birthplace of BC' with charming heritage character" },
  { slug: 'cloverdale', name: 'Cloverdale', pop: '65,000', note: 'a vibrant Surrey neighbourhood with a country-town feel' },
  { slug: 'walnut-grove', name: 'Walnut Grove', pop: '30,000', note: 'a popular residential area in the Township of Langley' },
  { slug: 'harrison-hot-springs', name: 'Harrison Hot Springs', pop: '1,600', note: 'a resort village known for its natural hot springs' },
  { slug: 'agassiz', name: 'Agassiz', pop: '7,000', note: 'a small agricultural town in the eastern Fraser Valley' },
  { slug: 'hope', name: 'Hope', pop: '7,000', note: "the gateway to BC's interior, surrounded by mountains" },
];

const FAQS = {
  'roofers': [
    { q: 'How much does a roof replacement cost?', a: 'A typical roof replacement costs between $8,000 and $25,000 depending on size, materials, and complexity. Asphalt shingles are the most affordable, while metal and cedar shake roofs cost more.' },
    { q: 'How often should I have my roof inspected?', a: 'We recommend an annual roof inspection, especially after harsh winter weather. Regular inspections catch small issues before they become expensive repairs.' },
    { q: 'Do roofers need to be licensed in BC?', a: 'While BC does not require a specific roofing license, reputable roofers carry liability insurance, WorkSafeBC coverage, and often hold certifications from roofing manufacturers.' },
  ],
  'plumbers': [
    { q: 'How much does a plumber charge per hour?', a: 'Plumbers in the Fraser Valley typically charge between $90 and $150 per hour, with emergency and after-hours rates being higher. Many offer flat-rate pricing for common jobs.' },
    { q: 'When should I call an emergency plumber?', a: 'Call immediately for burst pipes, sewage backups, gas leaks, or any situation causing active water damage. Most emergencies worsen quickly, so do not delay.' },
    { q: 'Can a plumber fix my hot water tank?', a: 'Yes. Licensed plumbers can repair, replace, and install hot water tanks and tankless water heaters. They can also advise on the best system for your household size.' },
  ],
  'electricians': [
    { q: 'Do I need a permit for electrical work?', a: 'In BC, most electrical work beyond simple fixture swaps requires a permit and must be done by a licensed electrician (FSR). This protects your home and insurance coverage.' },
    { q: 'How much does a panel upgrade cost?', a: 'Upgrading from a 100-amp to a 200-amp panel typically costs between $2,000 and $4,500. This is essential if you are adding an EV charger, hot tub, or major appliances.' },
    { q: 'Can an electrician install an EV charger?', a: 'Absolutely. A licensed electrician can install a Level 2 EV charger at your home, including the dedicated circuit, panel capacity check, and proper permitting.' },
  ],
  'hvac-technicians': [
    { q: 'What is a heat pump and is it worth it?', a: 'A heat pump heats and cools your home using electricity, making it far more efficient than gas furnaces. With BC rebates up to $6,000, heat pumps are an excellent investment.' },
    { q: 'How often should I service my furnace?', a: 'Annual furnace maintenance is recommended, ideally before the heating season. Regular service extends equipment life, improves efficiency, and prevents breakdowns.' },
    { q: 'How much does a new furnace cost?', a: 'A new furnace installation in the Fraser Valley ranges from $3,500 to $7,000 depending on efficiency rating, size, and brand. High-efficiency models qualify for rebates.' },
  ],
  'deck-builders': [
    { q: 'How much does a new deck cost?', a: 'Deck costs range from $30 to $80 per square foot depending on materials. Pressure-treated wood is most affordable, composite is mid-range, and cedar/ipe are premium.' },
    { q: 'Do I need a permit to build a deck?', a: 'In most Fraser Valley municipalities, decks over 2 feet above grade or over 100 sq ft require a building permit. Your deck builder should handle the permit process.' },
    { q: 'What deck material is best for BC weather?', a: 'Composite decking (like Trex or TimberTech) performs best in the wet Fraser Valley climate — it resists rot, mold, and does not require annual staining.' },
  ],
  'concrete-contractors': [
    { q: 'How much does a concrete driveway cost?', a: 'A standard concrete driveway costs between $8 and $15 per square foot. Stamped or decorative concrete runs $12 to $20 per square foot.' },
    { q: 'How long does concrete take to cure?', a: 'Concrete reaches walkable strength in 24-48 hours and full strength in 28 days. Your contractor will advise on when you can drive on a new driveway.' },
    { q: 'Can concrete be poured in rain?', a: 'Light rain is manageable, but heavy rain can damage fresh concrete. Experienced Fraser Valley contractors know how to protect pours with tarps and timing.' },
  ],
  'painters': [
    { q: 'How much does it cost to paint a house exterior?', a: 'Exterior painting costs $4,000 to $12,000 depending on home size, prep work needed, and paint quality. Multi-story homes and those needing extensive scraping cost more.' },
    { q: 'How often should I repaint my house?', a: 'In the Fraser Valley climate, exterior paint typically lasts 5-8 years. Homes with wood siding may need repainting more frequently due to moisture exposure.' },
    { q: 'Should I paint or stain my deck?', a: 'Stain penetrates the wood and handles BC moisture better than paint, which can peel. A professional painter can recommend the best product for your specific wood type.' },
  ],
  'landscapers': [
    { q: 'How much does landscaping cost?', a: 'Basic landscaping starts around $3,000 for a small yard, while full landscape redesigns can range from $10,000 to $50,000+. Most landscapers offer free consultations.' },
    { q: 'When is the best time to landscape in the Fraser Valley?', a: 'Spring (March-May) and early fall (September-October) are ideal. The mild, wet climate means plants establish quickly, and hardscaping can be done year-round.' },
    { q: 'Do landscapers handle irrigation systems?', a: 'Many do. A good landscaper can design and install drip irrigation, sprinkler systems, and drainage solutions to protect your yard from the heavy Fraser Valley rains.' },
  ],
  'renovation-contractors': [
    { q: 'How much does a kitchen renovation cost?', a: 'Kitchen renovations in the Fraser Valley range from $15,000 for a refresh to $60,000+ for a full gut renovation with custom cabinetry and premium finishes.' },
    { q: 'Do I need a permit for renovations?', a: 'Most structural, electrical, and plumbing changes require permits. Your renovation contractor should advise on permit requirements and handle the application process.' },
    { q: 'How long does a bathroom renovation take?', a: 'A typical bathroom renovation takes 2-4 weeks. Complex projects with layout changes, custom tile, and fixture relocations can take 4-6 weeks.' },
  ],
  'flooring-installers': [
    { q: 'What is the best flooring for BC climate?', a: 'Engineered hardwood and luxury vinyl plank (LVP) are ideal for the Fraser Valley — they handle moisture and temperature changes better than solid hardwood.' },
    { q: 'How much does flooring installation cost?', a: 'Flooring installation ranges from $3-$6/sq ft for laminate to $6-$12/sq ft for hardwood. LVP falls in the $4-$8/sq ft range including installation.' },
    { q: 'Can I install new flooring over old flooring?', a: 'Often yes — LVP and laminate can go over most existing hard floors. However, carpet should be removed first. A flooring pro will assess your subfloor condition.' },
  ],
};

const OUT_DIR = path.join(__dirname, 'pages');

function generatePage(trade, city) {
  const title = `Best ${trade.name} in ${city.name}, BC | Fraser Valley Trades`;
  const metaDesc = `Find top-rated ${trade.desc} in ${city.name}, BC. Compare verified contractors, read reviews, and get free quotes. Fraser Valley Trades connects you with trusted local pros.`;
  const faqs = FAQS[trade.slug] || FAQS['renovation-contractors'];

  const relatedTrades = TRADES.filter(t => t.slug !== trade.slug).slice(0, 5);
  const relatedCities = CITIES.filter(c => c.slug !== city.slug).slice(0, 8);

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": `${trade.name} in ${city.name}, BC`,
    "description": metaDesc,
    "areaServed": { "@type": "City", "name": city.name, "addressRegion": "BC", "addressCountry": "CA" },
    "serviceType": trade.services
  });

  const faqSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(f => ({
      "@type": "Question", "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a }
    }))
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${metaDesc}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://fraservalleytrades.com/pages/${trade.slug}-${city.slug}-bc.html">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23f59e0b'/><text x='50' y='68' font-size='50' font-weight='800' text-anchor='middle' fill='%230f172a'>FV</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <script type="application/ld+json">${faqSchema}</script>
  <style>
    *,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
    :root{--slate-950:#0a0f1a;--slate-900:#0f172a;--slate-800:#1e293b;--slate-700:#334155;--slate-600:#475569;--slate-500:#64748b;--slate-400:#94a3b8;--slate-300:#cbd5e1;--slate-200:#e2e8f0;--slate-100:#f1f5f9;--slate-50:#f8fafc;--amber-500:#f59e0b;--amber-600:#d97706;--amber-400:#fbbf24;--emerald-500:#10b981;--white:#fff;--warm-bg:#faf9f7;--font-display:'Instrument Serif',Georgia,serif;--font-body:'Plus Jakarta Sans',system-ui,sans-serif}
    html{scroll-behavior:smooth;-webkit-font-smoothing:antialiased}
    body{font-family:var(--font-body);color:var(--slate-800);background:var(--warm-bg);line-height:1.6}
    .container{max-width:900px;margin:0 auto;padding:0 24px}
    a{color:var(--amber-600);text-decoration:none}
    a:hover{text-decoration:underline}

    .navbar{background:var(--slate-900);padding:0 24px}
    .navbar-inner{max-width:900px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;height:64px}
    .logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--white)}
    .logo-icon{width:34px;height:34px;background:var(--amber-500);border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;color:var(--slate-900);transform:rotate(-3deg)}
    .logo-text{font-family:var(--font-display);font-size:20px}
    .nav-cta{padding:8px 18px;background:var(--amber-500);color:var(--slate-900);border-radius:10px;font-size:13px;font-weight:700;text-decoration:none;transition:background 0.2s}
    .nav-cta:hover{background:var(--amber-400);text-decoration:none}

    .breadcrumbs{padding:20px 0;font-size:13px;color:var(--slate-500)}
    .breadcrumbs a{color:var(--slate-500);font-weight:500}
    .breadcrumbs a:hover{color:var(--amber-600)}
    .breadcrumbs span{margin:0 6px}

    .hero-seo{padding:48px 0 40px;border-bottom:1px solid var(--slate-200)}
    .hero-seo h1{font-family:var(--font-display);font-size:clamp(32px,5vw,48px);letter-spacing:-0.03em;line-height:1.1;margin-bottom:16px}
    .hero-seo h1 em{font-style:italic;color:var(--amber-600)}
    .hero-seo p{font-size:17px;color:var(--slate-600);max-width:680px;line-height:1.7;margin-bottom:28px}
    .btn-cta{display:inline-flex;align-items:center;gap:8px;padding:14px 32px;background:var(--amber-500);color:var(--slate-900);border-radius:12px;font-weight:700;font-size:15px;text-decoration:none;transition:all 0.2s}
    .btn-cta:hover{background:var(--amber-400);transform:translateY(-1px);text-decoration:none}

    .section{padding:56px 0}
    .section-title{font-family:var(--font-display);font-size:28px;letter-spacing:-0.02em;margin-bottom:24px}

    .related-grid{display:flex;flex-wrap:wrap;gap:10px}
    .related-link{padding:8px 16px;background:var(--white);border:1px solid var(--slate-200);border-radius:10px;font-size:13px;font-weight:600;color:var(--slate-700);text-decoration:none;transition:all 0.2s}
    .related-link:hover{border-color:var(--amber-500);color:var(--amber-600);text-decoration:none}

    .faq-item{padding:24px 0;border-bottom:1px solid var(--slate-200)}
    .faq-q{font-weight:700;font-size:16px;margin-bottom:8px;color:var(--slate-900)}
    .faq-a{font-size:15px;color:var(--slate-600);line-height:1.7}

    .footer{background:var(--slate-950);padding:48px 0 32px;color:var(--slate-500);font-size:13px;margin-top:48px}
    .footer-inner{max-width:900px;margin:0 auto;padding:0 24px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:24px}
    .footer a{color:var(--slate-500)}
    .footer a:hover{color:var(--amber-400)}

    @media(max-width:640px){.hero-seo{padding:32px 0 28px}.section{padding:40px 0}.footer-inner{flex-direction:column}}
  </style>
</head>
<body>
  <nav class="navbar">
    <div class="navbar-inner">
      <a href="../index.html" class="logo"><div class="logo-icon">FV</div><span class="logo-text">Fraser Valley Trades</span></a>
      <a href="../pricing.html" style="color:var(--slate-400);font-size:13px;font-weight:600;text-decoration:none;margin-right:16px">For Contractors</a>
      <a href="../index.html" class="nav-cta">Get Free Quotes</a>
    </div>
  </nav>

  <div class="container">
    <div class="breadcrumbs">
      <a href="../index.html">Home</a><span>›</span>
      <a href="../index.html#trades">${trade.name}</a><span>›</span>
      ${city.name}
    </div>

    <div class="hero-seo">
      <h1>Best <em>${trade.name}</em> in ${city.name}, BC</h1>
      <p>Looking for reliable ${trade.desc} in ${city.name}? With a population of ${city.pop}, ${city.name} is ${city.note}. Whether you need ${trade.services}, Fraser Valley Trades connects you with verified, top-rated ${trade.desc} who serve the ${city.name} area. Compare reviews, check credentials, and get free quotes — all in one place.</p>
      <a href="../index.html" class="btn-cta">Get Free Quotes →</a>
    </div>

    <div class="section">
      <h2 class="section-title">Why Choose Fraser Valley Trades for ${trade.name}?</h2>
      <p style="color:var(--slate-600);line-height:1.8;margin-bottom:16px">Every ${trade.slug.replace(/-/g, ' ').replace(/s$/, '')} listed on Fraser Valley Trades has been verified for licensing, insurance, and WorkSafeBC coverage. We only feature contractors with strong track records and positive customer reviews from real ${city.name} homeowners.</p>
      <p style="color:var(--slate-600);line-height:1.8">Our free quote system means you can compare multiple ${trade.desc} in ${city.name} without any obligation. Describe your project, and we will match you with the right pros who specialize in exactly what you need.</p>
    </div>

    <div class="section" style="padding-top:0">
      <h2 class="section-title">Other Trades in ${city.name}</h2>
      <div class="related-grid">
        ${relatedTrades.map(t => `<a class="related-link" href="${t.slug}-${city.slug}-bc.html">${t.name} in ${city.name}</a>`).join('\n        ')}
      </div>
    </div>

    <div class="section" style="padding-top:0">
      <h2 class="section-title">${trade.name} in Other Areas</h2>
      <div class="related-grid">
        ${relatedCities.map(c => `<a class="related-link" href="${trade.slug}-${c.slug}-bc.html">${trade.name} in ${c.name}</a>`).join('\n        ')}
      </div>
    </div>

    <div class="section" style="padding-top:0">
      <h2 class="section-title">Frequently Asked Questions</h2>
      ${faqs.map(f => `<div class="faq-item"><div class="faq-q">${f.q}</div><div class="faq-a">${f.a}</div></div>`).join('\n      ')}
    </div>
  </div>

  <footer class="footer">
    <div class="footer-inner">
      <div>© 2026 Fraser Valley Trades. All rights reserved.</div>
      <div><a href="../index.html">Home</a> · <a href="../index.html#trades">Browse Trades</a> · <a href="../index.html#areas">Service Areas</a></div>
    </div>
  </footer>
</body>
</html>`;
}

// Main
function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  let count = 0;
  const urls = [];

  for (const trade of TRADES) {
    for (const city of CITIES) {
      const filename = `${trade.slug}-${city.slug}-bc.html`;
      const html = generatePage(trade, city);
      fs.writeFileSync(path.join(OUT_DIR, filename), html, 'utf-8');
      urls.push(filename);
      count++;
    }
  }

  // Generate index page
  const indexHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>All Pages - Fraser Valley Trades</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Plus Jakarta Sans',sans-serif;padding:40px;max-width:1000px;margin:0 auto;background:#faf9f7}h1{font-size:28px;margin-bottom:8px}p{color:#64748b;margin-bottom:32px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px}a{display:block;padding:10px 16px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;color:#1e293b;text-decoration:none;font-size:13px;font-weight:600;transition:all 0.2s}a:hover{border-color:#f59e0b;color:#d97706}</style></head>
<body><h1>All SEO Pages (${count})</h1><p>Every trade + city combination for Fraser Valley Trades</p><div class="grid">${urls.map(u => `<a href="${u}">${u.replace(/-bc\.html/, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</a>`).join('')}</div></body></html>`;
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), indexHtml, 'utf-8');

  // Generate sitemap
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://fraservalleytrades.com/</loc><priority>1.0</priority><changefreq>weekly</changefreq></url>
  <url><loc>https://fraservalleytrades.com/pricing.html</loc><priority>0.8</priority><changefreq>monthly</changefreq></url>
${urls.map(u => `  <url><loc>https://fraservalleytrades.com/pages/${u}</loc><priority>0.7</priority><changefreq>weekly</changefreq></url>`).join('\n')}
</urlset>`;
  fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap, 'utf-8');

  console.log(`Generated ${count} SEO pages in ${OUT_DIR}`);
  console.log(`Generated pages/index.html (directory listing)`);
  console.log(`Generated sitemap.xml with ${urls.length + 2} URLs`);
}

main();
