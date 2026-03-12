# Fraser Valley Trades — AI Lead Gen Platform

A full lead-generation and automation platform for Fraser Valley trades businesses. Includes an AI voice receptionist (VAPI), n8n automation workflows, Stripe billing, and an SEO-optimized contractor directory. Live client deployment.

![Stack](https://img.shields.io/badge/Stack-Node.js%20%7C%20n8n%20%7C%20VAPI-blue)
![AI](https://img.shields.io/badge/AI-VAPI%20Voice%20%2B%20Claude-orange)

---

## What It Does

- 📞 **AI Voice Receptionist** — "Sarah" qualifies inbound leads 24/7 via VAPI
- 🔄 **n8n Automation** — Webhook-driven workflows for lead routing and follow-up
- 💳 **Stripe Integration** — Contractor subscription and payment handling
- 🔍 **SEO Directory** — Programmatically generated pages for Fraser Valley trades
- 📋 **Outreach Automation** — Contractor acquisition pipeline with CSV lead tracking

---

## Tech Stack

- **Voice AI:** VAPI (voice receptionist assistant)
- **Automation:** n8n (webhook workflows, lead routing)
- **Payments:** Stripe
- **Backend:** Node.js, Express
- **Frontend:** Vanilla HTML/JS, SEO-optimized static pages

---

## Key Files

| File | Purpose |
|---|---|
| `vapi-config.json` | VAPI assistant configuration (Sarah) |
| `n8n-workflow.json` | n8n automation workflow |
| `backend/server.js` | Lead capture + Stripe backend |
| `backend/stripe-handler.js` | Stripe webhook handler |
| `generate-seo-pages.js` | Programmatic SEO page generator |
| `vapi-widget.js` | Embeddable VAPI widget script |

---

## Getting Started

```bash
git clone https://github.com/dannyc1198-bit/fraser-valley-trades.git
cd fraser-valley-trades

# Backend setup
cd backend
npm install
cp .env.example .env  # Add your VAPI key, Stripe keys
node server.js
```

### Environment Variables

```env
VAPI_API_KEY=your_vapi_key
STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_WEBHOOK_SECRET=your_webhook_secret
PORT=3002
```

---

## Architecture

```
Inbound call → VAPI (Sarah AI receptionist)
                    ↓
             Lead data webhook
                    ↓
             n8n workflow → Notify owner + CRM update
                    ↓
             Backend API → Stripe billing
```

---

## License

MIT — Built by [Daniel Ciampelletti](https://github.com/dannyc1198-bit) @ Wavelength AI
