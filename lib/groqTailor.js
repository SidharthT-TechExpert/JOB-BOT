/**
 * lib/groqTailor.js
 * Domain-aware tailoring engine using live Groq API (auto-discovered active chat models)
 * with deterministic domain fallback.
 * Generates:
 *  - resumeSummary (crisp <=235-char 2-line purpose-first summary for 1-page ATS PDFs)
 *  - coldPitch (JD-specific recruiter/founder outreach with verified project links)
 *  - whyUs (2-sentence screening answer)
 *  - hardestBug (3-sentence technical challenge answer)
 *  - interviewQuestions (2 role-specific technical questions + talking points)
 */

const { detectJobDomain } = require('./atsOptimizer');
const { generateColdPitch } = require('./coverLetterBuilder');

const PREFERRED_CHAT_MODELS = [
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant'
];

function extractJsonObject(rawText) {
  const stripped = String(rawText || '').replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object found in Groq response');
  }
  return JSON.parse(stripped.slice(start, end + 1));
}

let cachedModelCandidates = null;
let cachedForKeyFingerprint = '';

function sanitizeJdSnippet(rawDesc) {
  return String(rawDesc || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700);
}

async function resolveGroqModels(apiKey) {
  const override = (process.env.GROQ_MODEL || '').trim();
  const keyFingerprint = `${apiKey.slice(0, 6)}:${apiKey.length}:${override}`;
  if (cachedModelCandidates && cachedForKeyFingerprint === keyFingerprint) {
    return cachedModelCandidates;
  }

  let availableIds = [];
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000)
    });
    if (res.ok) {
      const payload = await res.json();
      if (Array.isArray(payload.data)) {
        availableIds = payload.data
          .filter(m => m && m.active !== false && typeof m.id === 'string')
          .map(m => m.id);
      }
    }
  } catch (_) {
    // Fall back to ordered candidate list below
  }

  const ordered = [];
  if (override) ordered.push(override);

  if (availableIds.length > 0) {
    for (const m of PREFERRED_CHAT_MODELS) {
      if (availableIds.includes(m) && !ordered.includes(m)) ordered.push(m);
    }
    // Include any non-TTS/non-Whisper/non-guard general chat model if none of the preferred matched
    if (ordered.length === 0) {
      for (const id of availableIds) {
        if (!/whisper|orpheus|guard|safeguard|tts|stt/i.test(id)) {
          ordered.push(id);
        }
      }
    }
  } else {
    for (const m of PREFERRED_CHAT_MODELS) {
      if (!ordered.includes(m)) ordered.push(m);
    }
  }

  cachedModelCandidates = ordered.slice(0, 4);
  cachedForKeyFingerprint = keyFingerprint;
  return cachedModelCandidates;
}

async function callGroqLLM(prompt, apiKey, fallback) {
  const models = await resolveGroqModels(apiKey);
  let lastError = '';

  for (const model of models) {
    let useJsonFormat = true;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const bodyPayload = {
          model,
          messages: [
            {
              role: 'system',
              content: 'Output ONLY one valid JSON object. Be concise and strictly truthful; NEVER invent degrees, jobs, or skills not listed.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 1400
        };
        if (/^openai\/gpt-oss-/i.test(model)) {
          bodyPayload.reasoning_effort = 'low';
        }
        if (useJsonFormat) {
          bodyPayload.response_format = { type: 'json_object' };
        }

        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(bodyPayload),
          signal: AbortSignal.timeout(15000)
        });

        if (res.status === 429 && attempt < 3) {
          const retrySec = Number(res.headers.get('retry-after')) || 2.5;
          const waitMs = Math.min(6000, Math.max(1200, retrySec * 1000));
          await new Promise(r => setTimeout(r, waitMs));
          continue;
        }
        if (res.status === 400 && useJsonFormat && attempt < 3) {
          useJsonFormat = false;
          continue;
        }
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          lastError = `${model} HTTP ${res.status}: ${errText.slice(0, 140)}`;
          break; // Try next fallback model
        }

        const data = await res.json();
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          try {
            const parsed = extractJsonObject(content);
            const normalized = normalizeTailoredJson(parsed, fallback);
            if (normalized) {
              return { tailored: normalized, model };
            }
            lastError = `${model} schema validation failed`;
          } catch (parseErr) {
            lastError = `${model} JSON parse failed: ${parseErr.message}`;
          }
          break; // Try next fallback model cleanly
        }
        lastError = `${model} returned empty content`;
        break;
      } catch (err) {
        lastError = `${model} error: ${err.message}`;
        if (attempt < 2) continue;
      }
    }
  }

  return { tailored: null, model: null, error: lastError };
}

function buildDomainFallback(profile, job, company, role, matchedStack, domain) {
  const coldPitch = generateColdPitch(profile || {}, job || {});
  if (domain === 'ecommerce') {
    return {
      source: 'fallback',
      model: null,
      resumeSummary: null,
      coldPitch,
      whyUs: `I am excited about ${company}'s e-commerce and backend engineering mission. Having built Electro (with 15-minute Redis stock reservations, Razorpay signature verification, proportional coupon refund math, and return lifecycle management) alongside NestJS/PostgreSQL architectures, I can contribute immediately to ${company}'s ${role} workflows.`,
      hardestBug: `In Electro, concurrent checkout requests risked overselling limited multi-variant inventory and miscalculating refunds on discounted orders. I solved this by implementing a 15-minute Redis TTL stock reservation lock, verifying Razorpay cryptographic payment signatures, and building proportional coupon refund math tied to the return lifecycle.`,
      interviewQuestions: [
        {
          question: `How do you prevent concurrent inventory overselling and handle payment/refund consistency?`,
          tip: `Walk through Electro's 15-min Redis TTL stock reservation, Razorpay signature verification + idempotency, proportional refund math, and MongoDB/PostgreSQL transaction consistency.`
        },
        {
          question: `Explain your backend engineering experience clearly without formal employment titles.`,
          tip: `Present your independent ownership in Electro & Speak & Shine plus your Team Lead & backend engineering role in the 5-member HireD TMS build.`
        }
      ]
    };
  }

  if (domain === 'logistics') {
    return {
      source: 'fallback',
      model: null,
      resumeSummary: null,
      coldPitch,
      whyUs: `I am excited about ${company}'s engineering challenges and see a direct match with my work building multi-portal B2B backend modules in ${matchedStack}. Having served as Team Lead for a 5-member team on HireD TMS (NestJS + PostgreSQL + 3 client portals), I am eager to contribute to ${company}'s ${role} systems.`,
      hardestBug: `As Team Lead on our 5-member HireD TMS build, coordinating B2B order intake, driver KYC uploads, and settlement payouts across 3 client apps risked state drift. I architected immutable JSONB audit snapshots, Cloudflare R2 presigned uploads, and dual-mode JWT rotation with 3-tier RBAC guards.`,
      interviewQuestions: [
        {
          question: `How do you structure multi-tenant RBAC and transaction boundaries in NestJS + PostgreSQL?`,
          tip: `Walk through HireD TMS and QuickBite: default-deny NestJS guards, tenant-scoped queries, ACID transactions, and Argon2id + JWT rotation.`
        },
        {
          question: `How did you lead your 5-member team and deliver backend modules on HireD TMS?`,
          tip: `Explain how you coordinated the 5-member team across Admin, B2B, and Expo apps alongside the NestJS APIs, KYC upload flows, and wallet/payroll logic you built.`
        }
      ]
    };
  }

  if (domain === 'ai') {
    return {
      source: 'fallback',
      model: null,
      resumeSummary: null,
      coldPitch,
      whyUs: `I am excited about ${company}'s AI and engineering roadmap and see a strong fit with my work on Speak & Shine (Express 5 API, Groq Whisper/Llama Vision, LiveKit, Baileys WhatsApp, MCP/OpenAPI tooling, and 189 passing Vitest tests) plus multi-agent AI coding pipelines. I can contribute immediately to ${company}'s ${role} workflows in ${matchedStack}.`,
      hardestBug: `In Speak & Shine, uploading full student videos through the API caused server memory pressure and spoofed-media risks. I implemented client-side 12-frame Canvas extraction with perceptual hashing and SHA-256 content verification (cutting server RAM by 93%), enforced Cloudflare R2 8 KiB range magic-byte checks and SSRF allowlists, and verified scoring and JWT grace logic across 189 passing Vitest tests.`,
      interviewQuestions: [
        {
          question: `How do you design reliable AI agent/LLM workflows, schema validation, and third-party API failovers?`,
          tip: `Walk through Speak & Shine's Groq AI scoring + Redis 7-day cache & Baileys scheduling, plus multi-agent JSON schema enforcement and deterministic fallback architecture.`
        },
        {
          question: `How do you secure media uploads, real-time sockets, and auth in Node.js production backends?`,
          tip: `Reference Speak & Shine's R2 range magic-byte check, SSRF confirm-URL allowlist, 60s JWT refresh-grace with reuse revocation, and LiveKit/Socket.io integration.`
        }
      ]
    };
  }

  return {
    source: 'fallback',
    model: null,
    resumeSummary: null,
    coldPitch,
    whyUs: `I am excited about ${company}'s engineering work and see a strong match with my hands-on experience shipping production systems in ${matchedStack}. Across QuickBite (Next.js 15 + NestJS 11 + 57 passing Jest tests), HireD TMS (Team Lead, 558 passing Jest backend tests), and Speak & Shine (189 passing Vitest tests), I focus on building reliable, well-tested applications.`,
    hardestBug: `In Speak & Shine, uploading full video streams caused server memory spikes under concurrent cohorts. I engineered client-side 12-frame Canvas extraction with perceptual hashing and SHA-256 content verification (cutting server RAM usage by 93%), R2 range magic-byte validation, SSRF allowlists, and 60s JWT refresh-grace revocation.`,
    interviewQuestions: [
      {
        question: `How do you design multi-tenant RBAC, concurrency locks, and ACID transactions in NestJS + PostgreSQL?`,
        tip: `Walk through QuickBite (36 Prisma models, advisory locks, 57 passing Jest tests) and HireD TMS (FOR UPDATE trip settlement, dual-admin approval, 558 passing Jest backend tests).`
      },
      {
        question: `How do you integrate AI/LLM tooling, caching, and production security controls?`,
        tip: `Reference Speak & Shine (Groq AI, MCP/OpenAPI, Baileys, 189 passing Vitest tests) and Electro (15-min atomic stock holds and Razorpay HMAC verification).`
      }
    ]
  };
}

function normalizeTailoredJson(parsed, fallback) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (typeof parsed.whyUs !== 'string' || typeof parsed.hardestBug !== 'string' || !Array.isArray(parsed.interviewQuestions)) {
    return null;
  }

  const normalizedQuestions = parsed.interviewQuestions
    .slice(0, 3)
    .map(item => {
      if (item && typeof item === 'object') {
        const q = String(item.question || item.q || '').trim();
        const t = String(item.tip || item.talkingPoint || item.answer || '').trim();
        if (q) return { question: q, tip: t || 'Highlight concrete architecture and verified metrics from your builds.' };
      }
      return null;
    })
    .filter(Boolean);

  if (normalizedQuestions.length === 0) return null;

  let resumeSummary = null;
  if (typeof parsed.resumeSummary === 'string') {
    const cleaned = parsed.resumeSummary
      .replace(/\s+/g, ' ')
      .replace(/\bSenior[-\s]?adjacent\s+Developer\b/gi, 'Full-Stack Developer')
      .replace(/\bSenior[-\s]?adjacent\s+Engineer\b/gi, 'Full-Stack Engineer')
      .replace(/\bSenior[-\s]?adjacent\b/gi, 'Full-Stack')
      .trim();
    if (cleaned.length >= 100 && cleaned.length <= 335 && !/\bcommits?\b/i.test(cleaned)) {
      resumeSummary = cleaned;
    }
  }

  let coldPitch = fallback.coldPitch;
  if (typeof parsed.coldPitch === 'string' && parsed.coldPitch.trim().length >= 120) {
    coldPitch = parsed.coldPitch.trim();
  }

  return {
    resumeSummary,
    coldPitch,
    whyUs: parsed.whyUs.trim(),
    hardestBug: parsed.hardestBug.trim(),
    interviewQuestions: normalizedQuestions
  };
}

async function generateDeepTailoring(profile, job, apiKey = process.env.GROQ_API_KEY) {
  const company = job.company || 'the company';
  const role = job.title || 'Full Stack Developer';
  const domain = detectJobDomain(job);
  const matchedStack = (job.matchedKeywords || []).slice(0, 5).join(', ') || 'JavaScript, TypeScript, Node.js, React, NestJS, MongoDB, PostgreSQL, Redis';
  const jdSnippet = sanitizeJdSnippet(job.description);
  const fallback = buildDomainFallback(profile, job, company, role, matchedStack, domain);
  const cleanKey = String(apiKey || '').trim();

  if (cleanKey) {
    const prompt = `Tailor application text for Sidharth T -> ${company} ("${role}", domain: ${domain}).

FACTS (DO NOT INVENT ANYTHING ELSE; NO Go/Python/.NET/Java/Ruby/Kubernetes unless listed):
- Education: Higher Secondary Certificate (Plus Two) – Computer Science (CS), 2023 (project-driven, no formal full-time jobs).
- Strict Wording Rules:
  * NEVER use seniority labels like "Senior", "Senior-adjacent", "Staff", or "Principal" — use "Full-Stack Developer", "Backend Developer", "React & Next.js Developer", or "Software Engineer".
  * NEVER mention raw git commit counts (no "commits") or imaginary ATS match percentages.
  * NEVER combine "perceptual" and "SHA-256" in one phrase (state SHA-256 content verification or perceptual hashing separately).
  * ALWAYS attribute automated test counts to their exact owning project (558 Jest backend tests belong to HireD TMS; 57 Jest security tests belong to QuickBite; 189 Vitest tests belong to Speak & Shine).
- Verified Skills: JavaScript (ES6+), TypeScript, SQL, Node.js, NestJS, Express.js, REST APIs, Socket.io, WebSockets, Swagger / OpenAPI, React, Next.js, React Native (Expo), Tailwind CSS, PostgreSQL, MongoDB, Redis, MySQL, Firebase, Prisma ORM, JWT, Argon2id, RBAC, Helmet CSP/HSTS, SSRF protection, Razorpay, WhatsApp API, Twilio, LiveKit, Groq AI, Nodemailer, AWS, GCP, Docker, Cloudflare R2, Railway, Vercel, Nginx, Git, Jest, Vitest, Postman, Infisical.
- Links: Portfolio ${profile?.portfolio || 'https://www.sidhartht.online'} | GitHub ${profile?.github || 'https://github.com/SidharthT-TechExpert'} | LinkedIn ${profile?.linkedin || 'https://www.linkedin.com/in/imsidharth-t'}
- Projects:
  1. QuickBite (In Development · Private Repo): Turborepo monorepo, Next.js portals (Admin, Owner, Outlet), modular NestJS API, 36-model PostgreSQL/Prisma schema, layered auth/tenant isolation, Redis token revocation, PostgreSQL advisory booking locks, 57 passing Jest tests across 9 suites.
  2. Speak & Shine (Live): Lead full-stack architecture across 6 contributors — Express.js, WhatsApp API automation, async video workflows, LiveKit trainer rooms, Socket.io, Groq AI fluency feedback, client-side frame extraction, 93% server RAM reduction, SHA-256 verification, SSRF protection, R2 presigned uploads, 189 passing Vitest tests.
  3. HireD TMS (Team Lead · 5-Member Team): 15-module NestJS API (174 endpoints, 37 PostgreSQL migrations), Admin/B2B/Expo Driver apps, OTP-verified trip closure, payroll & driver-wallet PostgreSQL transactions, dual-admin GST invoice approval, R2 KYC uploads, 558 passing Jest backend tests.
  4. Electro (Independent · Live GCP): Node.js, Express.js, MongoDB, Redis 15-min checkout stock reservations, automated expiry handling, Socket.io stock sync, Razorpay HMAC-SHA256 verification & auto-refunds, proportional partial refunds, referral wallet, PDF/Excel reports.

JOB: Keywords=${matchedStack} | JD="${jdSnippet || 'Full-Stack Developer with TypeScript, React, Next.js, Node.js, NestJS, PostgreSQL, Redis, testing.'}"

Return strictly ONE JSON object with keys:
1. "resumeSummary": 220-315 chars (2-3 crisp lines). Match this tone cleanly without buzzword overload: "Full-Stack Developer specializing in TypeScript, React, Next.js, and Node.js, with hands-on experience building <relevant domain/API workflows from JD>. Experienced in NestJS architecture, PostgreSQL, Redis, authentication, and automated testing across independent and collaborative cloud-deployed projects."
2. "coldPitch": 100-135 word outreach to ${company} Hiring Team tying JD needs to 2 matching builds (with URLs, zero commit counts) + Portfolio/GitHub/LinkedIn links.
3. "whyUs": 2 sentences answering "Why join ${company}?" grounded in JD.
4. "hardestBug": 3 sentences detailing a solved engineering challenge from QuickBite, Speak & Shine, HireD TMS, or Electro.
5. "interviewQuestions": Array of 2 {"question":"...","tip":"..."} objects tailored to this JD.`;

    const { tailored, model, error } = await callGroqLLM(prompt, cleanKey, fallback);
    if (tailored) {
      return { ...tailored, source: 'groq', model };
    }
    return { ...fallback, groqError: error || 'Groq call failed' };
  }

  return fallback;
}

module.exports = { generateDeepTailoring, resolveGroqModels };
