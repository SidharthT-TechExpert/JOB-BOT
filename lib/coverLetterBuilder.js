/**
 * lib/coverLetterBuilder.js
 * Generates tailored high-converting pitches for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 */

function generateColdPitch(profile, job) {
  const company = job.company || 'Hiring Team';
  const title = job.title || 'Full Stack / Node.js Developer';
  const keySkills = (job.matchedKeywords || []).slice(0, 3).join(', ') || 'JavaScript, Node.js, React, and PostgreSQL/MongoDB';

  return `Hi ${company} Hiring Team,

I came across your opening for the ${title} role at ${company} and noticed your focus on ${keySkills} — this aligns directly with my full-stack engineering background.

Here is a snapshot of production systems I have built and deployed:
• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered backend API integrations, WhatsApp automation, real-time WebSocket rooms, Groq AI moderation/feedback, JWT rotation with reuse detection, and Cloudflare R2 presigned uploads (Node.js, React, MongoDB, Redis).
• HireD TMS / BuildMatrix (GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Architected a NestJS + PostgreSQL (Neon) modular monolith powering 3 client portals (React Admin, B2B Portal, Expo Driver App) with Argon2id, dual-mode JWT rotation, and 3-tier RBAC.
• QuickBite (WIP: https://qickbite.com): Building a multi-role NestJS + PostgreSQL/Prisma restaurant & KDS platform with default-deny tenant guards and Redis caching.
• Electro & Attendance Tracker (https://electro.sidhartht.online | https://attendance-trackers.vercel.app): Shipped 15-min Redis stock reservation + Razorpay idempotent payments on GCP, and Firebase RBAC attendance tracking.

I would love to bring this production-first engineering mindset to ${company}. You can review my portfolio and repositories here:
• Portfolio: ${profile.portfolio}
• GitHub: ${profile.github}
• LinkedIn: ${profile.linkedin}

Looking forward to connecting!

Best regards,
${profile.name}
${profile.email}`;
}

module.exports = { generateColdPitch };
