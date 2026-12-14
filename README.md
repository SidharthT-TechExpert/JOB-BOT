# 🚀 AI Job Co-Pilot & Application CRM (`job-copilot-matcher`)

Autonomous job discovery, ATS resume tailoring, PDF compilation, and application tracking CRM tailored for **Sidharth T** (**₹7–10 LPA** target, **5 quality applications/day** workflow).

---

## 🎯 Target Roles & Portfolio Strategy

- **Target Titles:**
  - `Full Stack Developer`
  - `Node.js Developer`
  - `Backend Developer`
  - `React Developer`
  - `Software Engineer – Full Stack`
- **Featured Portfolio Order (Problem → Implementation → Impact):**
  1. **Speak & Shine** — Backend integrations, WhatsApp automation, API handling, real-world problem-solving (Node.js, React, MongoDB, Redis, Groq AI).
  2. **HIRED** — Full-stack architecture, frontend/backend integration, Argon2id + dual-mode JWT RBAC authentication, practical feature delivery (NestJS, PostgreSQL, React).
  3. **QuickBite** — NestJS architecture, multi-role authorization, database design, scalable restaurant & KDS operations (NestJS, PostgreSQL/Prisma, Redis, WebSockets).

---

## ⚡ Key Capabilities

1. **Live Multi-Platform Discovery (`lib/fetcher.js` & `lib/recruiterFinder.js`):**
   - Aggregates **Y Combinator**, **HN Who is Hiring**, **Infopark Kerala**, **Hasjob India**, **RemoteOK**, and **Remotive** with request timeouts and disclosed salary extraction.
   - Provides 1-click filtered search launchers for **LinkedIn Jobs**, **Naukri**, **Wellfound**, **Indeed India**, **YC Jobs**, **Infopark**, and direct **Company Career Pages**.
2. **ATS Scoring & Tailored A4 PDFs (`lib/matcher.js`, `lib/resumeBuilder.js`, `lib/pdfCompiler.js`):**
   - Filters out senior/non-dev listings and renders XSS-escaped, single-column A4 HTML + PDF resumes via a single shared headless Chrome/Edge browser instance.
3. **Full Application CRM & Daily 5-App Goal (`lib/dashboardCrm.js`, `index.js`):**
   - Tracks **Company, Position, Location, Disclosed Salary, Application Date, Link, Status, and Follow-Up Date/Notes** in `localStorage`, plus a quick-add form for direct career-page and referral applications.
4. **AI Screening Q&A & Local Chrome Autofill (`lib/groqTailor.js`, `lib/autofill.js`, `server.js`):**
   - Uses Llama 3.3 70B via Groq (with deterministic offline fallback) and a hardened local HTTP server (`127.0.0.1:3000`, canonical path containment, `POST /api/autofill`).

---

## 💻 Commands

```bash
# 1. Fetch fresh jobs, compile A4 PDFs, and update dashboard
npm start

# 2. Start local server (enables 1-click Chrome Auto-Filler from dashboard)
npm run serve

# 3. Open the dashboard directly as a static HTML file
npm run dashboard

# 4. Launch Chrome Auto-Filler from CLI for Job #0 (or any index)
npm run autofill 0
```

---

## ⚙️ Configuration (`.env`)

Copy `.env.example` to `.env` to enable optional Groq LLM tailoring and daily Telegram alerts:

```env
GROQ_API_KEY=your_groq_api_key_here
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_bot_id
```
