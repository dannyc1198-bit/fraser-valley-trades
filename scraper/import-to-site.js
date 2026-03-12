#!/usr/bin/env node
/**
 * Reads contractors.json and generates contractors-data.js for the main site.
 * Usage: node import-to-site.js
 */

const fs = require("fs");
const path = require("path");

const INPUT_FILE = path.join(__dirname, "contractors.json");
const OUTPUT_FILE = path.join(__dirname, "..", "contractors-data.js");

const TRADE_META = {
  roofing: { label: "Roofing", slug: "roofing" },
  plumbing: { label: "Plumbing", slug: "plumbing" },
  electrical: { label: "Electrical", slug: "electrical" },
  hvac: { label: "HVAC", slug: "hvac" },
  "deck building": { label: "Deck Building", slug: "deck-building" },
  concrete: { label: "Concrete", slug: "concrete" },
  painting: { label: "Painting", slug: "painting" },
  landscaping: { label: "Landscaping", slug: "landscaping" },
  renovation: { label: "Renovation", slug: "renovation" },
  flooring: { label: "Flooring", slug: "flooring" },
};

function normalizeContractor(raw) {
  const trades = (raw.trade_categories || []).map((t) => {
    const key = t.toLowerCase();
    return TRADE_META[key] || { label: t, slug: key.replace(/\s+/g, "-") };
  });
  const primaryTrade = trades[0] || { label: "General", slug: "general" };
  return {
    id: raw.place_id || "",
    name: raw.business_name || "Unknown",
    phone: raw.phone || "",
    rating: raw.rating || null,
    reviewCount: raw.review_count || 0,
    address: raw.address || "",
    website: raw.website || "",
    googleMapsUrl: raw.google_maps_url || "",
    primaryTrade: primaryTrade.slug,
    primaryTradeLabel: primaryTrade.label,
    allTrades: trades.map((t) => t.slug),
    allTradeLabels: trades.map((t) => t.label),
    city: raw.city || "",
    citiesFoundIn: raw.cities_found_in || [],
  };
}

function main() {
  console.log("=== Import to Site ===\n");
  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`ERROR: ${INPUT_FILE} not found. Run the scraper first.`);
    process.exit(1);
  }

  const rawData = JSON.parse(fs.readFileSync(INPUT_FILE, "utf-8"));
  console.log(`Read ${rawData.length} contractors`);
  const contractors = rawData.map(normalizeContractor);

  const tradeIndex = {};
  for (const c of contractors) {
    for (const slug of c.allTrades) {
      if (!tradeIndex[slug]) tradeIndex[slug] = { slug, label: c.allTradeLabels[c.allTrades.indexOf(slug)], count: 0 };
      tradeIndex[slug].count++;
    }
  }

  const cityIndex = {};
  for (const c of contractors) {
    if (!cityIndex[c.city]) cityIndex[c.city] = { name: c.city, count: 0 };
    cityIndex[c.city].count++;
  }

  const output = `// Fraser Valley Trades - Contractor Data
// Generated ${new Date().toISOString()} | ${contractors.length} contractors
(function() {
  window.FVTrades = {
    meta: { generatedAt: "${new Date().toISOString()}", total: ${contractors.length} },
    trades: ${JSON.stringify(Object.values(tradeIndex), null, 2)},
    cities: ${JSON.stringify(Object.values(cityIndex), null, 2)},
    contractors: ${JSON.stringify(contractors, null, 2)}
  };
})();
`;

  fs.writeFileSync(OUTPUT_FILE, output, "utf-8");
  console.log(`Wrote ${OUTPUT_FILE}`);
  console.log(`\nTrades:`);
  for (const t of Object.values(tradeIndex)) console.log(`  ${t.label.padEnd(20)} ${t.count}`);
  console.log(`\nCities:`);
  for (const c of Object.values(cityIndex)) console.log(`  ${c.name.padEnd(20)} ${c.count}`);
  console.log("\nDone! Add <script src=\"contractors-data.js\"></script> to your HTML.");
}

main();
