#!/usr/bin/env node
/**
 * Fraser Valley Trades - Google Places API Scraper
 * Requires a Google Places API key in .env
 * Usage: cp .env.example .env && npm install && node scrape-contractors.js
 */

const { Client } = require("@googlemaps/google-maps-services-js");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
if (!API_KEY || API_KEY === "your_api_key_here") {
  console.error("ERROR: Set GOOGLE_PLACES_API_KEY in scraper/.env");
  process.exit(1);
}

const TRADES = ["roofing", "plumbing", "electrical", "HVAC", "deck building", "concrete", "painting", "landscaping", "renovation", "flooring"];
const CITIES = ["Langley BC", "Abbotsford BC", "Chilliwack BC", "Mission BC", "Maple Ridge BC", "Surrey BC", "White Rock BC", "Delta BC"];
const OUTPUT_FILE = path.join(__dirname, "contractors.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const client = new Client({});

async function textSearch(query) {
  const results = [];
  try {
    let response = await client.textSearch({ params: { query, key: API_KEY }, timeout: 10000 });
    if (response.data.results) results.push(...response.data.results);
    let pages = 0;
    while (response.data.next_page_token && pages < 2) {
      await sleep(2500);
      response = await client.textSearch({ params: { query, key: API_KEY, pagetoken: response.data.next_page_token }, timeout: 10000 });
      if (response.data.results) results.push(...response.data.results);
      pages++;
    }
  } catch (err) {
    console.error(`  [ERROR] textSearch "${query}": ${err.message}`);
  }
  return results;
}

async function getPlaceDetails(placeId) {
  try {
    const response = await client.placeDetails({
      params: { place_id: placeId, fields: ["formatted_phone_number", "website", "url"], key: API_KEY },
      timeout: 10000,
    });
    return response.data.result || {};
  } catch (err) {
    return {};
  }
}

function detectCity(formattedAddress, searchCity) {
  if (!formattedAddress) return searchCity.replace(" BC", "");
  const lowerAddr = formattedAddress.toLowerCase();
  for (const city of CITIES) {
    const name = city.replace(" BC", "").toLowerCase();
    if (lowerAddr.includes(name)) return city.replace(" BC", "");
  }
  return searchCity.replace(" BC", "");
}

function deduplicateContractors(contractors) {
  const map = new Map();
  for (const c of contractors) {
    if (map.has(c.place_id)) {
      const existing = map.get(c.place_id);
      if (!existing.trade_categories.includes(c.trade_categories[0])) existing.trade_categories.push(c.trade_categories[0]);
      if (!existing.cities_found_in.includes(c.cities_found_in[0])) existing.cities_found_in.push(c.cities_found_in[0]);
    } else {
      map.set(c.place_id, { ...c });
    }
  }
  return Array.from(map.values());
}

async function main() {
  console.log("=== Fraser Valley Trades - Google Places Scraper ===\n");
  const allContractors = [];
  let searchCount = 0;
  const totalSearches = TRADES.length * CITIES.length;

  for (const trade of TRADES) {
    for (const city of CITIES) {
      searchCount++;
      const query = `${trade} contractor in ${city}`;
      console.log(`[${searchCount}/${totalSearches}] Searching: "${query}"`);
      const results = await textSearch(query);
      console.log(`  Found ${results.length} results`);

      for (const place of results) {
        await sleep(200);
        const details = await getPlaceDetails(place.place_id);
        allContractors.push({
          business_name: place.name || "",
          phone: details.formatted_phone_number || "",
          rating: place.rating || null,
          review_count: place.user_ratings_total || 0,
          address: place.formatted_address || "",
          website: details.website || "",
          google_maps_url: details.url || "",
          trade_categories: [trade],
          city: detectCity(place.formatted_address, city),
          cities_found_in: [city.replace(" BC", "")],
          place_id: place.place_id,
        });
      }
      await sleep(1000);
    }
  }

  console.log(`\nTotal raw results: ${allContractors.length}`);
  const unique = deduplicateContractors(allContractors);
  console.log(`After deduplication: ${unique.length}\n`);
  unique.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.review_count || 0) - (a.review_count || 0));
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(unique, null, 2), "utf-8");
  console.log(`Wrote ${unique.length} contractors to ${OUTPUT_FILE}\n`);

  // Summary
  console.log("=== SUMMARY ===\n");
  const byTrade = {};
  for (const t of TRADES) byTrade[t] = 0;
  for (const c of unique) for (const t of c.trade_categories) byTrade[t] = (byTrade[t] || 0) + 1;
  console.log("Per trade:");
  for (const [t, n] of Object.entries(byTrade)) console.log(`  ${t.padEnd(20)} ${n}`);
  const byCity = {};
  for (const city of CITIES) byCity[city.replace(" BC", "")] = 0;
  for (const c of unique) byCity[c.city] = (byCity[c.city] || 0) + 1;
  console.log("\nPer city:");
  for (const [c, n] of Object.entries(byCity)) console.log(`  ${c.padEnd(20)} ${n}`);
  console.log(`\nTotal: ${unique.length} unique contractors`);
}

main().catch((err) => { console.error("Fatal:", err); process.exit(1); });
