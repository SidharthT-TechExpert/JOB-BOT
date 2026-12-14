/**
 * lib/coverLetterBuilder.js
 * Generates domain-aware recruiter pitches and pre-application remote-eligibility inquiries.
 */

const { detectJobDomain } = require('./atsOptimizer');

function buildDomainHighlight(domain) {
  if (domain === 'ecommerce') {
    return [
      '• Electro (Live: https://electro.sidhartht.online): Built e-commerce backend workflows for multi-variant catalog, cart/checkout, 15-minute Redis-backed stock reservation to prevent overselling, Razorpay signature verification, proportional coupon refund calculations, referral wallet, and return lifecycle management on GCP.',
      '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered WhatsApp automation, Groq AI moderation, real-time Socket.io rooms, Redis caching/rate limiting, and JWT rotation with reuse detection.',
      '• HireD TMS / BuildMatrix (Team Lead, 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led a 5-member team and built core NestJS + PostgreSQL (Neon) backend modules for B2B dispatch, revenue-split wallets, and 3-tier RBAC.'
    ].join('\n');
  }
  if (domain === 'logistics') {
    return [
      '• HireD TMS / BuildMatrix (Team Lead, 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led a 5-member team and built core NestJS + PostgreSQL (Neon) backend modules powering 3 client apps with B2B dispatch, 5-step KYC via Cloudflare R2, revenue-split wallets, and Argon2id + 3-tier RBAC.',
      '• QuickBite (WIP: https://qickbite.com): Designing a multi-role NestJS + PostgreSQL/Prisma platform with default-deny tenant guards and Redis caching.',
      '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered WhatsApp automation, Groq AI, WebSockets, and Redis rate limiting.'
    ].join('\n');
  }
  return [
    '• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered WhatsApp automation workflows, Groq AI moderation/feedback, real-time Socket.io rooms, Redis caching/rate limiting, JWT rotation with reuse detection, and Cloudflare R2 presigned uploads (Node.js, React, MongoDB, Redis).',
    '• HireD TMS / BuildMatrix (Team Lead, 5-Member Team | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Led a 5-member team and built core NestJS + PostgreSQL (Neon) backend modules powering 3 client apps (React Admin, B2B Portal, Expo Driver App) with Argon2id, dual-mode JWT rotation, and 3-tier RBAC.',
    '• Electro & QuickBite (https://electro.sidhartht.online | WIP: https://qickbite.com): Shipped 15-min Redis stock reservation + Razorpay proportional refunds/returns on GCP, plus multi-role NestJS/Prisma restaurant architecture and Doka NestJS HTTP 206 streaming.'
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
    ? 'One of my key projects is Electro, a deployed e-commerce platform where I implemented Redis-backed inventory reservations, Razorpay payment verification, proportional coupon refund calculations, and return lifecycle management.'
    : 'I have built and deployed Node.js, NestJS, React, MongoDB, and PostgreSQL applications including Speak & Shine, HireD TMS (Team Lead on a 5-member NestJS team), and Electro.';

  return `Hello ${company} Hiring Team,

I'm interested in your ${title} opportunity. I'm a Node.js / NestJS and React developer based in Kerala, India. ${leadSnippet}

I noticed that the role lists ${location}. I am based in Kerala, India and am looking for a remote-eligible opportunity. Would ${company} consider hiring this position remotely from India (via direct employment, EOR, or an international contractor arrangement)?

I'd be happy to share my tailored resume and project demos.

Thank you,
${profile.name}
${profile.email}`;
}

module.exports = { generateColdPitch, generateRemoteEligibilityInquiry };
