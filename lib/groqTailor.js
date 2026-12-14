/**
 * lib/groqTailor.js
 * Domain-aware tailoring engine using Groq API (Llama 3.3 70B) or smart deterministic fallback.
 * Generates tailored screening answers and domain-specific technical interview cheat sheets.
 */

const { detectJobDomain } = require('./atsOptimizer');

async function callGroqLLM(prompt, apiKey) {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5,
        max_tokens: 800
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim();
  } catch (err) {
    return null;
  }
}

function buildDomainFallback(company, role, matchedStack, domain) {
  if (domain === 'ecommerce') {
    return {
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

  return {
    whyUs: `I am excited about ${company}'s engineering work and see a strong match with my hands-on experience shipping production systems in ${matchedStack}. I want to contribute directly to ${company}'s ${role} roadmap by building reliable APIs, clean React interfaces, and well-tested database workflows.`,
    hardestBug: `In Speak & Shine, uploading full video streams caused server memory exhaustion under concurrent users. I moved 16-frame extraction to the browser (reducing server RAM usage by 93%), enforced magic-byte and SSRF validation, and paired it with Redis rate limiting/caching and WhatsApp automation workflows.`,
    interviewQuestions: [
      {
        question: `How do you design full-stack authentication, RBAC, and database integrity in Node.js/NestJS?`,
        tip: `Walk through Speak & Shine, HireD TMS, and QuickBite: Argon2id hashing, dual-mode JWT rotation with reuse detection, default-deny NestJS guards, and ACID transactions.`
      },
      {
        question: `How do you handle third-party API integrations, caching, and production reliability?`,
        tip: `Reference Speak & Shine's WhatsApp/Groq API retries & Redis 7-day scan cache, or Electro's 15-min Redis stock locks and Razorpay signature verification.`
      }
    ]
  };
}

async function generateDeepTailoring(profile, job, apiKey = process.env.GROQ_API_KEY) {
  const company = job.company || 'the company';
  const role = job.title || 'Full Stack Developer';
  const domain = detectJobDomain(job);
  const matchedStack = (job.matchedKeywords || []).slice(0, 4).join(', ') || 'JavaScript, Node.js, React, NestJS, MongoDB, and SQL';

  if (apiKey) {
    const prompt = `You are a technical career advisor for Sidharth T, a project-driven Full Stack & Backend Developer (Higher Secondary Certificate (Plus Two) – Computer Science (CS); zero formal employment; strong deployed portfolio: Electro e-commerce, Speak & Shine AI/WhatsApp, HireD TMS [Team Lead, 5-member team], QuickBite WIP, Doka streaming).
Company: ${company}
Job Title: ${role}
Detected Domain: ${domain}
Matched Tech Stack: ${matchedStack}

Generate a concise JSON response (never present projects as formal employment):
1. "whyUs": 2-sentence genuine answer for why Sidharth fits ${company}'s ${role} position.
2. "hardestBug": 3-sentence technical answer detailing a real challenge solved in Electro (e-commerce/Redis/Razorpay), Speak & Shine (93% RAM reduction/WhatsApp), or HireD TMS (5-member NestJS/PostgreSQL).
3. "interviewQuestions": array of 2 likely technical questions ${company} will ask for ${role}, plus 1-sentence recommended talking points.

Return ONLY valid raw JSON with keys: "whyUs", "hardestBug", "interviewQuestions".`;

    const llmOutput = await callGroqLLM(prompt, apiKey);
    if (llmOutput) {
      try {
        const parsed = JSON.parse(llmOutput.replace(/^```json\s*/i, '').replace(/```\s*$/i, ''));
        if (parsed && typeof parsed.whyUs === 'string' && typeof parsed.hardestBug === 'string' && Array.isArray(parsed.interviewQuestions)) {
          return parsed;
        }
      } catch (_) {
        // Fall back to deterministic generator
      }
    }
  }

  return buildDomainFallback(company, role, matchedStack, domain);
}

module.exports = { generateDeepTailoring };
