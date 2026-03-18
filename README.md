# MedAssist — Healthcare Chatbot

A full-stack, HIPAA-aligned healthcare scheduling chatbot. 100% aligned with the client email spec.

## Features (Email Spec Coverage)

### 1. Automated Scheduling & Patient Intake
- ✅ 24/7 availability badge
- ✅ EHR sync badge (Epic FHIR R4 mock, bidirectional read + write)
- ✅ Logic-based routing: New Patient (60 min) vs Follow-up (30 min) vs Telehealth (30 min)
- ✅ Provider-specific rules: buffer times, blocked slots — configured in Provider Rules panel, read by chatbot
- ✅ Automated reminders: 48-hr email + 24-hr SMS via Twilio (queued, shown in chat)
- ✅ Pre-visit form: emailed on booking, "Complete Now" CTA, reminder schedule shown
- ✅ OCR upload: Government ID + Insurance Card — calls `/api/ocr`, confirm + save step
- ✅ Digital consent: HIPAA Notice, Financial Responsibility, Telehealth Consent — drawable e-signature pads, saved via `/api/consent`
- ✅ Outstanding bill payment: card form with validation, calls `/api/payment` (PCI-DSS mock)
- ✅ Human handoff: 2-stage (connecting → agent joined), emergency auto-escalation, calls `/api/handoff`
- ✅ Multi-channel: Website live, WhatsApp/SMS/Email shown as ready-to-activate

### 2. Insurance & Billing
- ✅ 6 payers: UHC, Aetna, BCBS, Cigna, Medicare, Medicaid — all selectable in chat
- ✅ Real-time eligibility: deductible, co-pay, OOP, PA requirement — calls `/api/eligibility`
- ✅ Upfront cost estimate: calculated per payer and visit type
- ✅ PCI-DSS compliant payment form (mock), calls `/api/payment`

### 3. Compliance & Security
- ✅ HIPAA: AES-256 at rest, TLS 1.3 in transit shown in header pill + footer
- ✅ Audit logging: every API action logged in-memory (DB in production)
- ✅ BAA: signed Business Associate Agreement panel with 5 clauses + dual signatures
- ✅ MFA: live TOTP countdown (30-sec rotation), 5-step walkthrough
- ✅ HIPAA safeguards grid: Access Control, Audit Log, Encryption, MFA, Session Timeout, Minimum Necessary

## Project Structure

```
medassist/
├── server.js           # Pure Node.js local dev server (zero dependencies)
├── vercel.json         # Vercel routing + security headers
├── package.json        # express/cors listed for Vercel serverless
├── .env.example        # All environment variables documented
├── .gitignore
├── api/
│   ├── chat.js         # POST /api/chat        — intent routing engine
│   ├── schedule.js     # POST /api/schedule    — EHR read + write mock
│   ├── eligibility.js  # POST /api/eligibility — 6-payer RTE mock
│   ├── payment.js      # POST /api/payment     — PCI-DSS mock
│   ├── consent.js      # POST /api/consent     — e-signature storage
│   ├── ocr.js          # POST /api/ocr         — ID + insurance card OCR mock
│   ├── providers.js    # GET  /api/providers   — provider rules
│   └── handoff.js      # POST /api/handoff     — care team escalation
└── public/
    └── index.html      # Full SPA — all features, calls all API endpoints
```

## Local Development

No build step. No bundler. Pure Node.js.

```bash
# Run locally (zero npm installs needed)
node server.js

# Custom port
PORT=8080 node server.js
```

Open `http://localhost:3000`

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy (one command)
vercel

# Or connect GitHub repo in Vercel dashboard — auto-deploys on push
```

Vercel reads `vercel.json` and automatically:
- Serves `public/index.html` as the SPA
- Deploys each `api/*.js` as an independent serverless function
- Applies security headers (X-Frame-Options, HSTS, nosniff)

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/providers` | Provider rules, buffer times, blocked slots |
| POST | `/api/chat` | Intent detection + structured bot response |
| POST | `/api/schedule` | Book appointment, write to EHR (mock Epic FHIR R4) |
| POST | `/api/eligibility` | Real-time eligibility for UHC/Aetna/BCBS/Cigna/Medicare/Medicaid |
| POST | `/api/payment` | PCI-DSS payment processing (mock) |
| POST | `/api/consent` | Save signed consent forms (AES-256 encrypted) |
| POST | `/api/ocr` | Extract fields from ID / insurance card (AWS Textract mock) |
| POST | `/api/handoff` | Escalate to live care coordinator |

## Environment Variables

See `.env.example` for all variables. Key ones:

| Variable | Description |
|----------|-------------|
| `EPIC_FHIR_BASE_URL` | Epic FHIR R4 endpoint |
| `TWILIO_AUTH_TOKEN` | Enables SMS reminders |
| `SENDGRID_API_KEY` | Enables email notifications |
| `STRIPE_SECRET_KEY` | Enables real payment processing |
| `JWT_SECRET` | Staff dashboard authentication |
| `ENCRYPTION_KEY` | AES-256 PHI encryption |

## Production Checklist

- [ ] Replace all mock responses with real API integrations
- [ ] Connect to real EHR (Epic/Cerner/AthenaHealth FHIR R4)
- [ ] Set `TWILIO_*` vars to enable SMS reminders
- [ ] Set `SENDGRID_API_KEY` for email notifications
- [ ] Set `STRIPE_*` vars for real payment processing
- [ ] Set strong `JWT_SECRET` and `ENCRYPTION_KEY`
- [ ] Enable a real database for consent records (10-year retention)
- [ ] Set up audit log SIEM integration
- [ ] Execute signed BAA with all subprocessors
