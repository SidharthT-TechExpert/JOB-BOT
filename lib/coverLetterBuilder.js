/**
 * lib/coverLetterBuilder.js
 * Generates domain-aware recruiter pitches and pre-application remote-eligibility inquiries.
 */

const { detectJobDomain } = require('./atsOptimizer');

function buildDomainHighlight(domain) {
  if (domain === 'ecommerce') {
    return [
      '• Electro (Live: https://electro.sidhartht.online): Solo-built Express 5 / MongoDB / Redis e-commerce storefront with atomic 15-minute inventory reservation holds, automated expiry release, Razorpay HMAC-SHA256 verification, proportional partial-return coupon refunds, referral wallet credits, and PDF/Excel admin reports on GCP.',
      '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Lead Full-Stack Architect for Express 5 APIs, Baileys WhatsApp prompts, LiveKit rooms, Groq AI speech scoring, Razorpay HMAC webhooks, MCP/OpenAPI 3.1 tooling, and 189 passing Vitest tests.',
      '• HireD TMS / BuildMatrix (Team Lead · 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led 5-member team building a 15-module NestJS API (174 endpoints, 37 migrations), PostgreSQL FOR UPDATE settlements, and 558 passing Jest backend tests.'
    ].join('\n');
  }
  if (domain === 'logistics') {
    return [
      '• HireD TMS / BuildMatrix (Team Lead · 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led 5-member team across 3 client portals (Admin, B2B, Expo Driver) and a 15-module NestJS + PostgreSQL (37 migrations) API with FOR UPDATE trip settlements, dual-admin invoicing, R2 KYC uploads, Argon2id/JWT rotation, and 558 passing Jest backend tests.',
      '• QuickBite (WIP: https://qickbite.com): Independently built Turborepo / Next.js 15 / NestJS 11 platform with 36 Prisma models, PostgreSQL transaction-level advisory booking locks, layered tenant guards, Redis token revocation, and 57 passing Jest tests.',
      '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered Express 5 + Baileys WhatsApp automation, Groq AI, LiveKit, Socket.io, and 189 passing Vitest tests.'
    ].join('\n');
  }
  return [
    '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Lead Full-Stack Architect building Express 5 async video queues, Baileys WhatsApp cron prompts, Groq Whisper/Llama Vision scoring, LiveKit trainer rooms, MCP/OpenAPI 3.1 tooling, 93% server RAM reduction via 12-frame Canvas sampling, and 189 passing Vitest tests.',
    '• HireD TMS / BuildMatrix (Team Lead · 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led 5-member team across 4 apps (15-module NestJS API, 174 endpoints, React 19 portals, Expo Driver App) with Argon2id/JWT rotation and 558 passing Jest backend tests.',
    '• QuickBite & Electro (WIP: https://qickbite.com | Live: https://electro.sidhartht.online): Independently built Next.js 15 + NestJS 11 multi-tenant dining (36 Prisma models, 57 Jest tests) alongside solo-built Electro (15-min Redis/MongoDB stock holds, Razorpay HMAC refunds) and Doka NestJS HTTP 206 streaming.'
  ].join('\n');
}

function generateColdPitch(profile, job) {
  const company = job.company || 'Hiring Team';
  const title = job.title || 'Full Stack / Backend Developer';
  const keySkills = (job.matchedKeywords || []).slice(0, 4).join(', ') || 'JavaScript, TypeScript, Node.js, React, and PostgreSQL/MongoDB';
  const domain = detectJobDomain(job);

  return `Hi ${company} Hiring Team,

I came across your opening for the ${title} role at ${company} and noticed your focus on ${keySkills} — this aligns directly with my project-driven full-stack and backend engineering experience.

Here is a snapshot of production systems I have built and deployed:
${buildDomainHighlight(domain)}

I would be glad to share a walkthrough of my architecture and codebases:
• Portfolio: ${profile.portfolio}
• GitHub: ${profile.github}
• LinkedIn: ${profile.linkedin}

Best regards,
${profile.name}
${profile.email}`;
}

/**
 * Generates a concise pre-application screening message when remote eligibility from India is unconfirmed.
 */
function generateRemoteEligibilityInquiry(profile, job) {
  const company = job.company || 'Hiring Team';
  const title = job.title || 'Backend / Full Stack Engineer';
  const location = job.location || 'your listed office';
  const domain = detectJobDomain(job);

  const leadSnippet = domain === 'ecommerce'
    ? 'One of my key projects is Electro, a solo-built, deployed e-commerce platform where I implemented atomic 15-minute inventory reservation holds, automated expiry release, Razorpay HMAC-SHA256 verification, proportional coupon refund calculations, and return lifecycle management.'
    : 'I have built and deployed Node.js, NestJS, Next.js 15, React, MongoDB, PostgreSQL, and AI/agentic systems including Speak & Shine (189 passing Vitest tests), HireD TMS (Team Lead, 558 passing Jest backend tests), QuickBite (36-model schema, 57 passing Jest tests), and Electro.';

  return `Hello ${company} Hiring Team,

I'm interested in your ${title} opportunity. I'm a Node.js / NestJS and React developer based in Kerala, India. ${leadSnippet}

I noticed that the role lists ${location}. I am based in Kerala, India and am looking for a remote-eligible opportunity. Would ${company} consider hiring this position remotely from India (via direct employment, EOR, or an international contractor arrangement)?

I'd be happy to share my tailored resume and project demos.

Thank you,
${profile.name}
${profile.email}`;
}

module.exports = { generateColdPitch, generateRemoteEligibilityInquiry };
