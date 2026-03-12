#!/usr/bin/env node
/**
 * Fraser Valley Trades - FREE Google Maps Scraper (No API Key)
 * Uses Playwright to scrape Google Maps directly.
 * Usage: npm install && npx playwright install chromium && node scrape-free.js
 * NOTE: Web scraping may violate Google TOS. Use responsibly.
 */

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const TRADES = ["roofing", "plumbing", "electrical", "HVAC", "deck building", "concrete", "painting", "landscaping", "renovation", "flooring"];
const CITIES = ["Langley BC", "Abbotsford BC", "Chilliwack BC", "Mission BC", "Maple Ridge BC", "Surrey BC", "White Rock BC", "Delta BC"];
const OUTPUT_FILE = path.join(__dirname, "contractors.json");
const MIN_DELAY = 3000, MAX_DELAY = 7000, SCROLL_DELAY = 2000, MAX_SCROLLS = 8;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randomDelay = (min = MIN_DELAY, max = MAX_DELAY) => sleep(min + Math.random() * (max - min));

function detectCity(address, searchCity) {
  if (!address) return searchCity.replace(" BC", "");
  const lower = address.toLowerCase();
  for (const city of CITIES) {
    const name = city.replace(" BC", "").toLowerCase();
    if (lower.includes(name)) return city.replace(" BC", "");
  }
  return searchCity.replace(" BC", "");
}

function makePseudoId(name, address) {
  const raw = `${name}|${address}`.toLowerCase().replace(/\s+/g, "_");
  let hash = 0;
  for (let i = 0; i < raw.length; i++) { hash = (hash << 5) - hash + raw.charCodeAt(i); hash |= 0; }
  return `pseudo_${Math.abs(hash).toString(36)}`;
}

async function scrollResults(page) {
  const feedSelector = 'div[role="feed"]';
  for (let i = 0; i < MAX_SCROLLS; i++) {
    await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) el.scrollTop = el.scrollHeight; }, feedSelector);
    await sleep(SCROLL_DELAY);
    const endOfList = await page.$('span.HlvSq');
    if (endOfList) break;
  }
}

async function extractListings(page) {
  return page.evaluate(() => {
    const items = [];
    const cards = document.querySelectorAll('div[role="feed"] > div > div > a');
    for (const card of cards) {
      try {
        const name = (card.getAttribute("aria-label") || "").trim();
        if (!name) continue;
        const href = card.getAttribute("href") || "";
        const container = card.closest('div[role="feed"] > div');
        if (!container) continue;
        const allText = container.innerText || "";
        let rating = null, reviewCount = 0;
        const ratingMatch = allText.match(/(\d+\.?\d*)\s*\((\d[\d,]*)\)/);
        if (ratingMatch) { rating = parseFloat(ratingMatch[1]); reviewCount = parseInt(ratingMatch[2].replace(/,/g, ""), 10); }
        let address = "", phone = "";
        const lines = allText.split("\n").map(l => l.trim()).filter(Boolean);
        for (const line of lines) {
          if (/\d/.test(line) && (/st\b|ave\b|rd\b|dr\b|blvd\b|hwy\b|way\b/i.test(line) || /[A-Z]\d[A-Z]\s?\d[A-Z]\d/i.test(line))) { address = line; break; }
        }
        const phoneMatch = allText.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
        if (phoneMatch) phone = phoneMatch[0];
        let placeId = "";
        const cidMatch = href.match(/0x[\da-f]+:0x[\da-f]+/i);
        if (cidMatch) placeId = cidMatch[0];
        items.push({ business_name: name, phone, rating, review_count: reviewCount, address, website: "", google_maps_url: href, place_id: placeId });
      } catch (e) {}
    }
    return items;
  });
}

function deduplicateContractors(contractors) {
  const map = new Map();
  for (const c of contractors) {
    const key = c.place_id || makePseudoId(c.business_name, c.address);
    if (map.has(key)) {
      const existing = map.get(key);
      for (const t of c.trade_categories) if (!existing.trade_categories.includes(t)) existing.trade_categories.push(t);
      for (const city of c.cities_found_in) if (!existing.cities_found_in.includes(city)) existing.cities_found_in.push(city);
      if (!existing.phone && c.phone) existing.phone = c.phone;
      if (!existing.website && c.website) existing.website = c.website;
    } else {
      map.set(key, { ...c });
    }
  }
  return Array.from(map.values());
}

async function main() {
  console.log("=== Fraser Valley Trades - Free Google Maps Scraper ===\n");
  const allContractors = [];
  let searchCount = 0;
  const totalSearches = TRADES.length * CITIES.length;

  console.log("Launching browser...\n");
  const browser = await chromium.launch({ headless: true, args: ["--disable-blink-features=AutomationControlled", "--no-sandbox"] });
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 900 }, locale: "en-CA",
    geolocation: { latitude: 49.1044, longitude: -122.8011 }, permissions: ["geolocation"],
  });
  const page = await context.newPage();

  for (const trade of TRADES) {
    for (const city of CITIES) {
      searchCount++;
      const query = `${trade} contractor in ${city}`;
      console.log(`[${searchCount}/${totalSearches}] Searching: "${query}"`);
      try {
        await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(query)}`, { waitUntil: "domcontentloaded", timeout: 30000 });
        await sleep(3000);
        const consentBtn = await page.$('button[aria-label="Accept all"]');
        if (consentBtn) { await consentBtn.click(); await sleep(2000); }
        try { await page.waitForSelector('div[role="feed"]', { timeout: 10000 }); } catch { console.log("  No results, skipping..."); await randomDelay(); continue; }
        await scrollResults(page);
        const listings = await extractListings(page);
        console.log(`  Extracted ${listings.length} listings`);
        for (const listing of listings) {
          listing.trade_categories = [trade];
          listing.city = detectCity(listing.address, city);
          listing.cities_found_in = [city.replace(" BC", "")];
          if (!listing.place_id) listing.place_id = makePseudoId(listing.business_name, listing.address);
        }
        allContractors.push(...listings);
      } catch (err) { console.error(`  [ERROR] ${err.message}`); }
      await randomDelay();
    }
    console.log("  Pausing between trade categories...\n");
    await randomDelay(5000, 10000);
  }

  await browser.close();
  console.log(`\nTotal raw: ${allContractors.length}`);
  const unique = deduplicateContractors(allContractors);
  console.log(`After dedup: ${unique.length}\n`);
  unique.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.review_count || 0) - (a.review_count || 0));
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(unique, null, 2), "utf-8");
  console.log(`Wrote ${unique.length} contractors to ${OUTPUT_FILE}\n`);
}

main().catch((err) => { console.error("Fatal:", err); process.exit(1); });
